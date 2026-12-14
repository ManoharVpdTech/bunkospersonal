from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from database import supabase


def _calculate_stock_status(level_pct: float, operating_status: str = "Open") -> str:
    if operating_status != "Open":
        return "Unavailable"
    if level_pct <= 15:
        return "Critical"
    if level_pct <= 30:
        return "Low"
    return "Normal"


def ensure_station_inventory_initialized_rows(station_id: Optional[str] = None) -> List[Dict[str, Any]]:
    """Ensure every tank in scope has an inventory row and return current fuel_inventory rows."""
    tanks_q = supabase.table("tanks").select("*")
    if station_id and station_id != "ALL":
        tanks_q = tanks_q.eq("station_id", station_id)
    tanks = tanks_q.execute().data or []

    inv_q = supabase.table("fuel_inventory").select("*")
    if station_id and station_id != "ALL":
        inv_q = inv_q.eq("station_id", station_id)
    existing = inv_q.execute().data or []
    existing_ids = {r["tank_id"] for r in existing}

    now_iso = datetime.now(timezone.utc).isoformat()
    for tank in tanks:
        if tank["id"] in existing_ids:
            continue
        cap = float(tank.get("capacity") or 0)
        opening = round(cap * 0.6, 2) if cap > 0 else 0.0
        pct = round((opening / cap) * 100, 2) if cap > 0 else 0.0
        row = {
            "id": f"inv-{tank['id']}",
            "station_id": tank["station_id"],
            "tank_id": tank["id"],
            "fuel_type": tank["fuel_type"],
            "opening_stock": opening,
            "fuel_received": 0,
            "fuel_dispensed": 0,
            "adjustments": 0,
            "closing_stock": opening,
            "tank_capacity": cap,
            "available_capacity": max(0.0, cap - opening),
            "stock_level_percentage": pct,
            "stock_status": _calculate_stock_status(pct, tank.get("operating_status", "Open")),
            "last_updated_at": now_iso,
            "created_at": now_iso,
            "updated_at": now_iso,
        }
        inserted = supabase.table("fuel_inventory").insert(row).execute().data or []
        if inserted:
            existing.append(inserted[0])
    return existing


def _recompute_inventory_row(inv: Dict[str, Any], now_iso: str, tank_op_status: str = "Open") -> Dict[str, Any]:
    opening = float(inv.get("opening_stock") or 0)
    received = float(inv.get("fuel_received") or 0)
    dispensed = float(inv.get("fuel_dispensed") or 0)
    adjustments = float(inv.get("adjustments") or 0)
    cap = float(inv.get("tank_capacity") or 0)

    closing = round(max(0.0, opening + received - dispensed + adjustments), 2)
    available = round(max(0.0, cap - closing), 2)
    pct = round((closing / cap) * 100, 2) if cap > 0 else 0.0

    updates = {
        "fuel_received": round(received, 2),
        "fuel_dispensed": round(dispensed, 2),
        "closing_stock": closing,
        "available_capacity": available,
        "stock_level_percentage": pct,
        "stock_status": _calculate_stock_status(pct, tank_op_status),
        "last_updated_at": now_iso,
        "updated_at": now_iso,
    }
    res = supabase.table("fuel_inventory").update(updates).eq("id", inv["id"]).execute().data or []
    return res[0] if res else {**inv, **updates}


def _fuel_code(ft: Optional[Dict[str, Any]]) -> str:
    if not ft:
        return ""
    return str(ft.get("code") or ft.get("id") or "").strip().upper()


def _resolve_tank_for_nozzle(
    nozzle: Dict[str, Any],
    tanks: List[Dict[str, Any]],
) -> Optional[Dict[str, Any]]:
    explicit_tank_id = nozzle.get("tank_id")
    if explicit_tank_id:
        for t in tanks:
            if t["id"] == explicit_tank_id:
                return t

    nft = nozzle.get("fuel_type") or {}
    nid_ft = str(nft.get("id") or "").strip()
    ncode = _fuel_code(nft)

    candidates = [
        t for t in tanks
        if (nid_ft and str((t.get("fuel_type") or {}).get("id") or "").strip() == nid_ft)
        or (ncode and _fuel_code(t.get("fuel_type")) == ncode)
    ]
    if not candidates:
        return None
    active_open = [
        t for t in candidates
        if t.get("status") == "Active" and t.get("operating_status") == "Open"
    ]
    pool = active_open or candidates
    pool.sort(key=lambda t: str(t.get("tank_number") or t["id"]))
    return pool[0]


def apply_receipt_to_inventory(receipt: Dict[str, Any], actor_id: str) -> None:
    """Idempotently credit/update tank fuel_inventory & movements from a tanker receipt."""
    station_id = receipt["station_id"]
    tank_id = receipt["receiving_tank_id"]
    inv_rows = ensure_station_inventory_initialized_rows(station_id)
    inv = next((r for r in inv_rows if r["tank_id"] == tank_id), None)
    if not inv:
        return

    mov_id = f"mov-fr-{receipt['id']}"
    existing_movs = (
        supabase.table("inventory_movements")
        .select("*")
        .eq("reference_type", "FUEL_RECEIPT")
        .eq("reference_id", receipt["id"])
        .execute()
        .data
        or []
    )
    prev_qty = sum(float(m.get("quantity") or 0) for m in existing_movs)

    inactive_statuses = {"Draft", "Returned", "Cancelled"}
    target_qty = 0.0 if receipt.get("status") in inactive_statuses else max(0.0, float(receipt.get("received_quantity") or 0))
    delta = round(target_qty - prev_qty, 2)

    now_iso = datetime.now(timezone.utc).isoformat()
    if abs(delta) > 0.001:
        inv["fuel_received"] = round(float(inv.get("fuel_received") or 0) + delta, 2)
        _recompute_inventory_row(inv, now_iso)

        if existing_movs:
            supabase.table("inventory_movements").update(
                {
                    "tank_id": tank_id,
                    "quantity": target_qty,
                    "reason": f'Tanker delivery {receipt.get("delivery_number") or receipt["id"]} ({receipt.get("status")})',
                    "notes": f'Tanker {receipt.get("tanker_number") or ""} — Supplier {receipt.get("supplier_name") or ""}'.strip(),
                    "status": "Reversed" if target_qty == 0 else "Completed",
                }
            ).eq("id", existing_movs[0]["id"]).execute()
        elif target_qty > 0:
            supabase.table("inventory_movements").insert(
                {
                    "id": mov_id,
                    "station_id": station_id,
                    "tank_id": tank_id,
                    "fuel_type": receipt["fuel_type"],
                    "movement_type": "RECEIPT",
                    "quantity": target_qty,
                    "unit": receipt.get("unit") or "Litres",
                    "reference_type": "FUEL_RECEIPT",
                    "reference_id": receipt["id"],
                    "reason": f'Tanker delivery {receipt.get("delivery_number") or receipt["id"]} ({receipt.get("status")})',
                    "notes": f'Tanker {receipt.get("tanker_number") or ""} — Supplier {receipt.get("supplier_name") or ""}'.strip(),
                    "recorded_by": actor_id,
                    "recorded_at": now_iso,
                    "status": "Completed",
                    "created_at": now_iso,
                }
            ).execute()

    reg_date = str(receipt.get("delivery_date") or now_iso)[:10]
    sync_daily_fuel_register(station_id, reg_date, _fuel_code(receipt.get("fuel_type")))


def _compute_nozzle_net_sales(
    op_val: float,
    cl_val: float,
    pump_testing_litres: float = 0.0,
) -> tuple[float, float, float]:
    """Return (meter_sales, clamped_testing, net_actual_sales) for one nozzle."""
    if cl_val < op_val:
        return 0.0, 0.0, 0.0
    meter_sales = round(cl_val - op_val, 2)
    testing = round(min(meter_sales, max(0.0, pump_testing_litres)), 2)
    actual = round(max(0.0, meter_sales - testing), 2)
    return meter_sales, testing, actual


def validate_shift_tank_stock(
    station_id: Optional[str],
    shift_id: str,
    override_closing_entries: Optional[List[Dict[str, Any]]] = None,
) -> None:
    """Raise ValueError if net shift sales per connected tank exceed available tank stock."""
    if not shift_id:
        return

    resolved_station_id = station_id
    if not resolved_station_id or resolved_station_id == "ALL":
        shifts = supabase.table("shifts").select("station_id").eq("id", shift_id).limit(1).execute().data or []
        if not shifts:
            return
        resolved_station_id = shifts[0].get("station_id")
    if not resolved_station_id or resolved_station_id == "ALL":
        return

    inv_rows = ensure_station_inventory_initialized_rows(resolved_station_id)
    inv_by_tank = {r["tank_id"]: r for r in inv_rows}
    tanks = supabase.table("tanks").select("*").eq("station_id", resolved_station_id).execute().data or []
    nozzles = supabase.table("nozzles").select("*").eq("station_id", resolved_station_id).execute().data or []
    nozzle_map = {n["id"]: n for n in nozzles}

    meters = supabase.table("meter_readings").select("*").eq("shift_id", shift_id).execute().data or []
    by_nozzle: Dict[str, Dict[str, Dict[str, Any]]] = {}
    for m in meters:
        nid = m.get("nozzle_id")
        if nid:
            by_nozzle.setdefault(nid, {})[str(m.get("reading_type") or "").upper()] = m

    if override_closing_entries:
        for entry in override_closing_entries:
            nid = entry.get("nozzleId")
            val = entry.get("readingValue")
            if not nid or val is None:
                continue
            by_nozzle.setdefault(nid, {})["CLOSING"] = {
                "reading_value": float(val),
                "pump_testing_litres": max(0.0, float(entry.get("pumpTestingLitres") or 0)),
            }

    target_by_tank: Dict[str, Dict[str, Any]] = {}
    ref_ids: List[str] = []
    ref_to_tank: Dict[str, str] = {}

    for nid, pair in by_nozzle.items():
        nozzle = nozzle_map.get(nid)
        if not nozzle:
            continue
        tank = _resolve_tank_for_nozzle(nozzle, tanks)
        if not tank or tank["id"] not in inv_by_tank:
            continue

        ref_id = f"{shift_id}:{nid}"
        ref_ids.append(ref_id)
        ref_to_tank[ref_id] = tank["id"]

        op = pair.get("OPENING")
        cl = pair.get("CLOSING")
        if op is None or cl is None:
            continue

        _, _, actual = _compute_nozzle_net_sales(
            float(op.get("reading_value") or 0),
            float(cl.get("reading_value") or 0),
            float(cl.get("pump_testing_litres") or 0),
        )
        bucket = target_by_tank.setdefault(tank["id"], {"tank": tank, "target_actual": 0.0})
        bucket["target_actual"] = round(bucket["target_actual"] + actual, 2)

    positive_tanks = {tid: info for tid, info in target_by_tank.items() if info["target_actual"] > 0}
    if not positive_tanks:
        return

    prev_by_tank: Dict[str, float] = {}
    if ref_ids:
        existing_movs = (
            supabase.table("inventory_movements")
            .select("*")
            .eq("reference_type", "SHIFT_METER_VERIFY")
            .in_("reference_id", ref_ids)
            .execute()
            .data
            or []
        )
        for m in existing_movs:
            if m.get("status") == "Reversed":
                continue
            tid = m.get("tank_id") or ref_to_tank.get(str(m.get("reference_id") or ""))
            if tid:
                prev_by_tank[tid] = prev_by_tank.get(tid, 0.0) + abs(float(m.get("quantity") or 0))

    for tid, info in sorted(positive_tanks.items(), key=lambda kv: str(kv[1]["tank"].get("tank_number") or kv[0])):
        shift_net = round(info["target_actual"], 2)
        inv = inv_by_tank[tid]
        opening = float(inv.get("opening_stock") or 0)
        received = float(inv.get("fuel_received") or 0)
        dispensed = float(inv.get("fuel_dispensed") or 0)
        adjustments = float(inv.get("adjustments") or 0)
        prev_for_shift = round(prev_by_tank.get(tid, 0.0), 2)
        other_dispensed = max(0.0, dispensed - prev_for_shift)
        available_for_shift = round(max(0.0, opening + received - other_dispensed + adjustments), 2)

        if shift_net > available_for_shift + 0.01:
            t = info["tank"]
            tank_num = str(t.get("tank_number") or tid)
            ft_code = _fuel_code(t.get("fuel_type"))
            tank_label = f"{tank_num} ({ft_code})" if ft_code else tank_num
            raise ValueError(
                f"Insufficient fuel in {tank_label}: shift net sales ({shift_net:,.2f} L) exceed "
                f"available tank stock ({available_for_shift:,.2f} L). "
                f"Check closing reading or record tanker delivery first."
            )


def sync_shift_sales_to_tank_inventory(shift_id: str, actor_id: str) -> None:
    """Idempotently deduct verified nozzle actual sales (Closing - Opening - Pump Testing) from tank stock."""
    shifts = supabase.table("shifts").select("*").eq("id", shift_id).limit(1).execute().data or []
    if not shifts:
        return
    shift = shifts[0]
    station_id = shift["station_id"]

    inv_rows = ensure_station_inventory_initialized_rows(station_id)
    inv_by_tank = {r["tank_id"]: r for r in inv_rows}
    tanks = supabase.table("tanks").select("*").eq("station_id", station_id).execute().data or []
    nozzles = supabase.table("nozzles").select("*").eq("station_id", station_id).execute().data or []
    nozzle_map = {n["id"]: n for n in nozzles}

    meters = supabase.table("meter_readings").select("*").eq("shift_id", shift_id).execute().data or []
    by_nozzle: Dict[str, Dict[str, Dict[str, Any]]] = {}
    for m in meters:
        nid = m.get("nozzle_id")
        if nid:
            by_nozzle.setdefault(nid, {})[str(m.get("reading_type") or "").upper()] = m

    now_iso = datetime.now(timezone.utc).isoformat()
    affected_codes = set()

    for nid, pair in by_nozzle.items():
        nozzle = nozzle_map.get(nid)
        if not nozzle:
            continue
        tank = _resolve_tank_for_nozzle(nozzle, tanks)
        if not tank or tank["id"] not in inv_by_tank:
            continue

        affected_codes.add(_fuel_code(nozzle.get("fuel_type")))
        op = pair.get("OPENING")
        cl = pair.get("CLOSING")

        both_verified = (
            op is not None
            and cl is not None
            and op.get("status") in {"Submitted", "Under Verification", "Verified"}
            and cl.get("status") == "Verified"
        )
        meter_sales = 0.0
        testing = 0.0
        target_actual = 0.0
        if both_verified:
            meter_sales, testing, target_actual = _compute_nozzle_net_sales(
                float(op.get("reading_value") or 0),
                float(cl.get("reading_value") or 0),
                float(cl.get("pump_testing_litres") or 0),
            )

        ref_id = f"{shift_id}:{nid}"
        existing_movs = (
            supabase.table("inventory_movements")
            .select("*")
            .eq("reference_type", "SHIFT_METER_VERIFY")
            .eq("reference_id", ref_id)
            .execute()
            .data
            or []
        )
        prev_deducted = sum(abs(float(m.get("quantity") or 0)) for m in existing_movs if m.get("status") != "Reversed")
        delta = round(target_actual - prev_deducted, 2)

        if abs(delta) > 0.001:
            inv = inv_by_tank[tank["id"]]
            inv["fuel_dispensed"] = round(max(0.0, float(inv.get("fuel_dispensed") or 0) + delta), 2)
            _recompute_inventory_row(inv, now_iso, tank.get("operating_status", "Open"))

            reason = (
                f'Verified shift {shift.get("shift_code") or shift_id} nozzle {nozzle.get("nozzle_number") or nid} '
                f'(Meter: {meter_sales:.2f}L, Testing: {testing:.2f}L, Net: {target_actual:.2f}L)'
            )
            if existing_movs:
                supabase.table("inventory_movements").update(
                    {
                        "tank_id": tank["id"],
                        "quantity": -target_actual if target_actual > 0 else 0.0,
                        "reason": reason,
                        "status": "Reversed" if target_actual <= 0 else "Completed",
                    }
                ).eq("id", existing_movs[0]["id"]).execute()
            elif target_actual > 0:
                supabase.table("inventory_movements").insert(
                    {
                        "id": f"mov-mr-{shift_id}-{nid}",
                        "station_id": station_id,
                        "tank_id": tank["id"],
                        "fuel_type": nozzle["fuel_type"],
                        "movement_type": "SALE",
                        "quantity": -target_actual,
                        "unit": "Litres",
                        "reference_type": "SHIFT_METER_VERIFY",
                        "reference_id": ref_id,
                        "reason": reason,
                        "recorded_by": actor_id,
                        "recorded_at": now_iso,
                        "status": "Completed",
                        "created_at": now_iso,
                    }
                ).execute()

    shift_date = str(shift.get("shift_date") or now_iso)[:10]
    for code in affected_codes:
        sync_daily_fuel_register(station_id, shift_date, code)


def sync_daily_fuel_register(
    station_id: str,
    register_date: str,
    fuel_type_code: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """Recompute and upsert daily_fuel_register (BPCL DSR row) for a station, date, and fuel product."""
    if not register_date:
        return []
    return sync_daily_fuel_register_dates(station_id, [register_date], fuel_type_code)


def sync_daily_fuel_register_month(
    station_id: str,
    target_month: str,
    fuel_type_code: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """Fast single-pass sync + fetch of all active dates in YYYY-MM for a station & optional fuel product."""
    return sync_daily_fuel_register_dates(
        station_id,
        register_dates=None,
        fuel_type_code=fuel_type_code,
        target_month=target_month,
    )


def sync_daily_fuel_register_dates(
    station_id: str,
    register_dates: Optional[List[str]] = None,
    fuel_type_code: Optional[str] = None,
    target_month: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """Compute and upsert changed daily_fuel_register rows in bulk with minimal DB round-trips."""
    if not station_id or station_id == "ALL":
        return []

    tanks = supabase.table("tanks").select("*").eq("station_id", station_id).execute().data or []
    if not tanks:
        return []

    inv_rows = ensure_station_inventory_initialized_rows(station_id)
    inv_by_tank = {r["tank_id"]: r for r in inv_rows}

    tanks_by_code: Dict[str, List[Dict[str, Any]]] = {}
    ft_by_code: Dict[str, Dict[str, Any]] = {}
    req_code = fuel_type_code.strip().upper() if fuel_type_code and fuel_type_code != "ALL" else None
    for t in tanks:
        code = _fuel_code(t.get("fuel_type"))
        if not code:
            continue
        if req_code and code != req_code:
            continue
        tanks_by_code.setdefault(code, []).append(t)
        ft_by_code[code] = t.get("fuel_type") or {}

    if not tanks_by_code:
        return []

    nozzles = supabase.table("nozzles").select("*").eq("station_id", station_id).execute().data or []
    dispensers = supabase.table("dispensers").select("*").eq("station_id", station_id).execute().data or []
    disp_map = {d["id"]: d for d in dispensers}

    all_shifts = supabase.table("shifts").select("*").eq("station_id", station_id).execute().data or []
    all_receipts = supabase.table("fuel_receipts").select("*").eq("station_id", station_id).execute().data or []
    all_dips = supabase.table("dip_readings").select("*").eq("station_id", station_id).execute().data or []

    dates_set: set[str] = set()
    if register_dates:
        for d in register_dates:
            if d:
                dates_set.add(str(d)[:10])
    elif target_month:
        for s in all_shifts:
            d = str(s.get("shift_date") or "")[:10]
            if d.startswith(target_month):
                dates_set.add(d)
        for dp in all_dips:
            d = str(dp.get("reading_date") or "")[:10]
            if d.startswith(target_month):
                dates_set.add(d)
        for rc in all_receipts:
            d = str(rc.get("delivery_date") or "")[:10]
            if d.startswith(target_month):
                dates_set.add(d)

    try:
        dfr_q = supabase.table("daily_fuel_register").select("*").eq("station_id", station_id)
        if req_code:
            dfr_q = dfr_q.eq("fuel_type_code", req_code)
        existing_dfr = dfr_q.order("register_date", desc=False).execute().data or []
    except Exception:
        return []

    existing_by_key: Dict[tuple[str, str], Dict[str, Any]] = {
        (str(r.get("fuel_type_code") or "").upper(), str(r.get("register_date") or "")[:10]): r
        for r in existing_dfr
    }

    sorted_dates = sorted(dates_set)
    if not sorted_dates:
        if target_month:
            return [r for r in existing_dfr if str(r.get("register_date") or "").startswith(target_month)]
        return []

    shifts_by_date: Dict[str, List[Dict[str, Any]]] = {}
    target_shift_ids: List[str] = []
    for s in all_shifts:
        sd = str(s.get("shift_date") or "")[:10]
        if sd in dates_set:
            shifts_by_date.setdefault(sd, []).append(s)
            target_shift_ids.append(s["id"])

    all_meters: List[Dict[str, Any]] = []
    if target_shift_ids:
        all_meters = (
            supabase.table("meter_readings")
            .select("*")
            .eq("station_id", station_id)
            .in_("shift_id", target_shift_ids)
            .execute()
            .data
            or []
        )

    meters_by_shift: Dict[str, List[Dict[str, Any]]] = {}
    for m in all_meters:
        if m.get("status") == "Returned":
            continue
        meters_by_shift.setdefault(m["shift_id"], []).append(m)

    dips_by_date: Dict[str, List[Dict[str, Any]]] = {}
    for dp in all_dips:
        dd = str(dp.get("reading_date") or "")[:10]
        if dd in dates_set:
            dips_by_date.setdefault(dd, []).append(dp)

    nozzles_by_code: Dict[str, List[Dict[str, Any]]] = {}
    for code in tanks_by_code:
        nozzles_by_code[code] = sorted(
            [n for n in nozzles if _fuel_code(n.get("fuel_type")) == code],
            key=lambda n: (
                disp_map.get(n["dispenser_id"], {}).get("dispenser_number") or "",
                n.get("nozzle_number") or "",
            ),
        )

    now_iso = datetime.now(timezone.utc).isoformat()
    saved_rows: List[Dict[str, Any]] = []

    compare_fields = (
        "opening_stock",
        "receipts_litres",
        "total_available",
        "meter_sales_litres",
        "pump_testing_litres",
        "actual_sales_litres",
        "closing_stock",
        "total_dip_stock",
        "variation_litres",
        "water_dip_mm",
        "tank_dips",
        "pump_readings",
        "remarks",
    )

    for code, ft_tanks in tanks_by_code.items():
        ft_obj = ft_by_code[code]
        ft_nozzles = nozzles_by_code[code]
        ft_tanks_sorted = sorted(ft_tanks, key=lambda t: str(t.get("tank_number") or t["id"]))

        first_date = sorted_dates[0]
        prior_rows = [
            r for r in existing_dfr
            if str(r.get("fuel_type_code") or "").upper() == code
            and str(r.get("register_date") or "")[:10] < first_date
        ]
        if prior_rows:
            prev = prior_rows[-1]
            dip_val = float(prev.get("total_dip_stock") or 0)
            running_opening = dip_val if dip_val > 0 else float(prev.get("closing_stock") or 0)
        else:
            running_opening = sum(
                float((inv_by_tank.get(t["id"]) or {}).get("opening_stock") or 0)
                for t in ft_tanks
            )

        for reg_date in sorted_dates:
            opening_stock = round(running_opening, 2)

            day_receipts = [
                r for r in all_receipts
                if _fuel_code(r.get("fuel_type")) == code
                and str(r.get("delivery_date") or "")[:10] == reg_date
                and r.get("status") not in {"Draft", "Returned", "Cancelled"}
            ]
            receipts_litres = round(sum(float(r.get("received_quantity") or 0) for r in day_receipts), 2)
            total_available = round(opening_stock + receipts_litres, 2)

            day_shifts = shifts_by_date.get(reg_date, [])
            day_meters: List[Dict[str, Any]] = []
            for s in day_shifts:
                day_meters.extend(meters_by_shift.get(s["id"], []))

            pump_readings: List[Dict[str, Any]] = []
            total_meter_sales = 0.0
            total_pump_testing = 0.0

            for nz in ft_nozzles:
                nid = nz["id"]
                nz_meters = [m for m in day_meters if m.get("nozzle_id") == nid]
                openings = [m for m in nz_meters if str(m.get("reading_type") or "").upper() == "OPENING"]
                closings = [m for m in nz_meters if str(m.get("reading_type") or "").upper() == "CLOSING"]

                by_sh: Dict[str, Dict[str, Dict[str, Any]]] = {}
                for m in nz_meters:
                    by_sh.setdefault(m["shift_id"], {})[str(m.get("reading_type") or "").upper()] = m

                nz_sales = 0.0
                nz_testing = 0.0
                for pair in by_sh.values():
                    op = pair.get("OPENING")
                    cl = pair.get("CLOSING")
                    if op and cl:
                        ms, pt, _ = _compute_nozzle_net_sales(
                            float(op.get("reading_value") or 0),
                            float(cl.get("reading_value") or 0),
                            float(cl.get("pump_testing_litres") or 0),
                        )
                        nz_sales += ms
                        nz_testing += pt

                nz_open_val = min((float(o.get("reading_value") or 0) for o in openings), default=0.0)
                nz_close_val = max((float(c.get("reading_value") or 0) for c in closings), default=nz_open_val)
                nz_actual = round(max(0.0, nz_sales - nz_testing), 2)

                disp = disp_map.get(nz["dispenser_id"]) or {}
                pump_readings.append(
                    {
                        "dispenserId": nz["dispenser_id"],
                        "dispenserNumber": disp.get("dispenser_number") or "",
                        "dispenserName": disp.get("name") or nz["dispenser_id"],
                        "nozzleId": nid,
                        "nozzleNumber": nz.get("nozzle_number") or nid,
                        "openingReading": round(nz_open_val, 2),
                        "closingReading": round(nz_close_val, 2),
                        "meterSales": round(nz_sales, 2),
                        "pumpTesting": round(nz_testing, 2),
                        "actualSales": nz_actual,
                    }
                )
                total_meter_sales += nz_sales
                total_pump_testing += nz_testing

            total_meter_sales = round(total_meter_sales, 2)
            total_pump_testing = round(total_pump_testing, 2)
            actual_sales_litres = round(max(0.0, total_meter_sales - total_pump_testing), 2)
            closing_stock = round(total_available - actual_sales_litres, 2)

            day_dips = dips_by_date.get(reg_date, [])
            tank_dips: List[Dict[str, Any]] = []
            notes_list: List[str] = []
            water_max = 0.0
            total_dip_stock = 0.0

            for t in ft_tanks_sorted:
                tdips = sorted(
                    [d for d in day_dips if d.get("tank_id") == t["id"]],
                    key=lambda d: str(d.get("recorded_at") or ""),
                    reverse=True,
                )
                latest = tdips[0] if tdips else None
                dip_cm = float(latest.get("dip_level_cm") or 0) if latest else 0.0
                vol_l = float(latest.get("measured_volume_litres") or 0) if latest else 0.0
                water_mm = float(latest.get("water_level_mm") or 0) if latest else 0.0
                if latest and latest.get("notes"):
                    notes_list.append(str(latest["notes"]))
                total_dip_stock += vol_l
                water_max = max(water_max, water_mm)
                tank_dips.append(
                    {
                        "tankId": t["id"],
                        "tankNumber": t.get("tank_number") or t["id"],
                        "tankName": t.get("name") or t["id"],
                        "dipLevelCm": round(dip_cm, 2),
                        "measuredVolumeLitres": round(vol_l, 2),
                        "waterLevelMm": round(water_mm, 2),
                    }
                )

            total_dip_stock = round(total_dip_stock, 2)
            variation_litres = round(total_dip_stock - closing_stock, 2) if total_dip_stock > 0 else 0.0
            remarks = "; ".join(dict.fromkeys(notes_list)) if notes_list else None

            reg_id = f"dfr-{station_id}-{code.lower()}-{reg_date}"
            payload = {
                "id": reg_id,
                "station_id": station_id,
                "fuel_type": ft_obj,
                "fuel_type_code": code,
                "register_date": reg_date,
                "opening_stock": opening_stock,
                "receipts_litres": receipts_litres,
                "total_available": total_available,
                "meter_sales_litres": total_meter_sales,
                "pump_testing_litres": total_pump_testing,
                "actual_sales_litres": actual_sales_litres,
                "closing_stock": closing_stock,
                "total_dip_stock": total_dip_stock,
                "variation_litres": variation_litres,
                "water_dip_mm": round(water_max, 2),
                "tank_dips": tank_dips,
                "pump_readings": pump_readings,
                "remarks": remarks,
                "updated_at": now_iso,
            }

            existing_row = existing_by_key.get((code, reg_date))
            if existing_row:
                changed = any(existing_row.get(k) != payload[k] for k in compare_fields)
                if changed:
                    res = (
                        supabase.table("daily_fuel_register")
                        .update(payload)
                        .eq("id", existing_row["id"])
                        .execute()
                        .data
                        or []
                    )
                    row_out = res[0] if res else {**existing_row, **payload}
                else:
                    row_out = existing_row
            else:
                payload["created_at"] = now_iso
                res = supabase.table("daily_fuel_register").insert(payload).execute().data or []
                row_out = res[0] if res else payload

            saved_rows.append(row_out)
            running_opening = total_dip_stock if total_dip_stock > 0 else closing_stock

    saved_rows.sort(key=lambda r: (str(r.get("register_date") or ""), str(r.get("fuel_type_code") or "")))
    return saved_rows
