from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Optional
from datetime import datetime
from auth_utils import get_current_user
from database import supabase

router = APIRouter(
    prefix="/shifts",
    tags=["shifts"],
    dependencies=[Depends(get_current_user)],
)


def _get_shift_or_404(shift_id: str, columns: str = "*") -> dict:
    """Fetch a shift row by ID or raise 404 when absent."""
    rows = supabase.table("shifts").select(columns).eq("id", shift_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Shift not found")
    return rows[0]


def _first_or_404(result, detail: str = "Shift not found") -> dict:
    """Return the first mutated shift row or raise 404."""
    rows = result.data or []
    if not rows:
        raise HTTPException(status_code=404, detail=detail)
    return rows[0]


@router.get("")
def get_shifts(
    stationId: Optional[str] = None,
    status: Optional[str] = None,
    date: Optional[str] = None,
    managerId: Optional[str] = None,
    attendantId: Optional[str] = None,
    search: Optional[str] = None,
):
    query = supabase.table("shifts").select("*")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    if status and status != "ALL":
        query = query.eq("status", status)
    if date:
        query = query.eq("shift_date", date)
    if managerId:
        query = query.eq("manager_id", managerId)
    result = query.order("created_at", desc=True).execute()
    shifts = result.data or []
    if attendantId:
        def matches_attendant(s):
            ids = s.get("attendant_ids") or []
            if attendantId in ids:
                return True
            # Handle mock ID mismatch: usr-attendant-01 <-> usr-op-01
            if "attendant" in attendantId and any("op-01" in i for i in ids):
                return True
            return False
        shifts = [s for s in shifts if matches_attendant(s)]
    if search:
        q = search.lower()
        shifts = [s for s in shifts if q in s["name"].lower() or q in s["shift_code"].lower()]
    return shifts


@router.get("/summary")
def get_shift_summary(stationId: Optional[str] = None):
    query = supabase.table("shifts").select("status")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    result = query.execute()
    data = result.data or []
    return {
        "totalShifts": len(data),
        "openShifts": sum(1 for s in data if s["status"] == "Open"),
        "pendingVerification": sum(1 for s in data if s["status"] in ["Submitted", "Under Verification"]),
        "closedShifts": sum(1 for s in data if s["status"] == "Closed"),
        "scheduledShifts": sum(1 for s in data if s["status"] == "Scheduled"),
    }


@router.get("/{shift_id}")
def get_shift(shift_id: str):
    return _get_shift_or_404(shift_id)


@router.post("")
def create_shift(body: dict):
    now = datetime.utcnow().isoformat()
    # Friendly shift code: e.g. "Morn · 30 Sep" or "Eve · 30 Sep"
    shift_name: str = body.get("name", "").strip()
    start_time: str = body.get("startTime", "00:00")
    shift_date: str = body.get("shiftDate", "")
    try:
        dt = datetime.strptime(shift_date, "%Y-%m-%d")
        date_label = dt.strftime("%d %b")  # e.g. "30 Sep"
    except Exception:
        date_label = shift_date
    hour = int(start_time.split(":")[0]) if ":" in start_time else 0
    if hour < 12:
        period = "Morn"
    elif hour < 17:
        period = "Aftn"
    elif hour < 21:
        period = "Eve"
    else:
        period = "Night"
    code = f"{period} · {date_label}"
    row = {
        "id": f"sh-{int(datetime.utcnow().timestamp() * 1000)}",
        "station_id": body["stationId"],
        "shift_code": code,
        "name": body["name"].strip(),
        "shift_date": body["shiftDate"],
        "start_time": body["startTime"],
        "end_time": body["endTime"],
        "status": "Scheduled",
        "manager_id": body["managerId"],
        "attendant_ids": list(set(body.get("attendantIds", []))),
        "notes": body.get("notes"),
        "created_at": now,
        "updated_at": now,
    }
    result = supabase.table("shifts").insert(row).execute()
    if not result.data:
        raise HTTPException(status_code=500, detail="Failed to create shift")
    return result.data[0]


@router.put("/{shift_id}")
def update_shift(shift_id: str, body: dict):
    now = datetime.utcnow().isoformat()
    row = {
        "station_id": body["stationId"],
        "name": body["name"].strip(),
        "shift_date": body["shiftDate"],
        "start_time": body["startTime"],
        "end_time": body["endTime"],
        "manager_id": body["managerId"],
        "attendant_ids": list(set(body.get("attendantIds", []))),
        "notes": body.get("notes"),
        "updated_at": now,
    }
    result = supabase.table("shifts").update(row).eq("id", shift_id).execute()
    return _first_or_404(result)


@router.patch("/{shift_id}/start")
def start_shift(shift_id: str):
    now = datetime.utcnow().isoformat()
    result = supabase.table("shifts").update({"status": "Open", "started_at": now, "updated_at": now}).eq("id", shift_id).execute()
    return _first_or_404(result)


def _deduct_shift_inventory(shift_id: str, station_id: str, now_iso: str) -> None:
    """Deduct dispensed fuel (closing - opening meter readings) from fuel_inventory on shift submit."""
    from routers.inventory import ensure_station_inventory_initialized, _calculate_stock_status

    readings = (
        supabase.table("meter_readings")
        .select("nozzle_id, reading_type, reading_value, fuel_type")
        .eq("shift_id", shift_id)
        .execute()
        .data
        or []
    )
    if not readings:
        return

    by_nozzle: dict[str, dict] = {}
    for r in readings:
        nid = r.get("nozzle_id")
        if not nid:
            continue
        entry = by_nozzle.setdefault(nid, {"fuel_type": r.get("fuel_type")})
        rtype = (r.get("reading_type") or "").upper()
        if rtype == "OPENING":
            entry["opening"] = float(r.get("reading_value") or 0)
        elif rtype == "CLOSING":
            entry["closing"] = float(r.get("reading_value") or 0)

    dispensed_by_fuel: dict[str, tuple[float, object]] = {}
    for entry in by_nozzle.values():
        if "opening" in entry and "closing" in entry:
            qty = max(0.0, entry["closing"] - entry["opening"])
            if qty > 0:
                ft = entry.get("fuel_type")
                ft_key = ft.get("id") if isinstance(ft, dict) else str(ft or "")
                if ft_key:
                    prev_qty, _ = dispensed_by_fuel.get(ft_key, (0.0, ft))
                    dispensed_by_fuel[ft_key] = (prev_qty + qty, ft)

    if not dispensed_by_fuel:
        return

    ensure_station_inventory_initialized(station_id)
    inv_rows = (
        supabase.table("fuel_inventory")
        .select("*")
        .eq("station_id", station_id)
        .execute()
        .data
        or []
    )

    for ft_key, (qty, ft_obj) in dispensed_by_fuel.items():
        matching = [
            inv for inv in inv_rows
            if (inv.get("fuel_type").get("id") if isinstance(inv.get("fuel_type"), dict) else str(inv.get("fuel_type") or "")) == ft_key
        ]
        if not matching:
            continue
        inv = matching[0]
        new_dispensed = float(inv.get("fuel_dispensed") or 0) + qty
        new_closing = max(
            0.0,
            float(inv.get("opening_stock") or 0)
            + float(inv.get("fuel_received") or 0)
            - new_dispensed
            + float(inv.get("adjustments") or 0),
        )
        cap = float(inv.get("tank_capacity") or 0)
        new_avail = max(0.0, cap - new_closing)
        new_pct = round((new_closing / cap) * 100, 2) if cap > 0 else 0.0
        supabase.table("fuel_inventory").update(
            {
                "fuel_dispensed": new_dispensed,
                "closing_stock": new_closing,
                "available_capacity": new_avail,
                "stock_level_percentage": new_pct,
                "stock_status": _calculate_stock_status(new_pct),
                "last_updated_at": now_iso,
                "updated_at": now_iso,
            }
        ).eq("id", inv["id"]).execute()

        ts = int(datetime.utcnow().timestamp() * 1000)
        supabase.table("inventory_movements").insert(
            {
                "id": f"mov-sh-{ts}-{ft_key}",
                "station_id": station_id,
                "tank_id": inv["tank_id"],
                "fuel_type": ft_obj,
                "movement_type": "DISPENSE",
                "quantity": qty,
                "unit": "Litres",
                "reference_type": "SHIFT",
                "reference_id": shift_id,
                "reason": f"Shift {shift_id} fuel dispensed",
                "created_at": now_iso,
            }
        ).execute()


@router.patch("/{shift_id}/submit")
def submit_shift(shift_id: str, body: dict = {}):
    now = datetime.utcnow().isoformat()
    existing = _get_shift_or_404(shift_id, "notes, status, station_id")
    was_already_submitted = existing.get("status") in ("Submitted", "Under Verification", "Verified", "Closed")
    notes = body.get("notes")
    updated_notes = f"{existing['notes']} | Note: {notes}" if notes and existing.get("notes") else notes or existing.get("notes")
    result = supabase.table("shifts").update({"status": "Submitted", "submitted_at": now, "updated_at": now, "notes": updated_notes}).eq("id", shift_id).execute()
    if not was_already_submitted and existing.get("station_id"):
        try:
            _deduct_shift_inventory(shift_id, existing["station_id"], now)
        except Exception:
            pass
    return _first_or_404(result)


@router.patch("/{shift_id}/begin-verification")
def begin_verification(shift_id: str):
    now = datetime.utcnow().isoformat()
    result = supabase.table("shifts").update({"status": "Under Verification", "updated_at": now}).eq("id", shift_id).execute()
    return _first_or_404(result)


@router.patch("/{shift_id}/verify")
def verify_shift(shift_id: str, body: dict = {}):
    now = datetime.utcnow().isoformat()
    existing = _get_shift_or_404(shift_id, "notes")
    notes = body.get("notes")
    updated_notes = f"{existing['notes']} | Verification: {notes}" if notes and existing.get("notes") else notes or existing.get("notes")
    result = supabase.table("shifts").update({"status": "Verified", "verified_at": now, "updated_at": now, "notes": updated_notes}).eq("id", shift_id).execute()
    return _first_or_404(result)


@router.patch("/{shift_id}/return")
def return_shift(shift_id: str, body: dict):
    now = datetime.utcnow().isoformat()
    existing = _get_shift_or_404(shift_id, "notes")
    notes = body.get("notes", "")
    updated_notes = f"{existing['notes']} | Revision requested: {notes}" if existing.get("notes") else f"Revision requested: {notes}"
    result = supabase.table("shifts").update({"status": "Open", "updated_at": now, "notes": updated_notes}).eq("id", shift_id).execute()
    return _first_or_404(result)


@router.patch("/{shift_id}/close")
def close_shift(shift_id: str):
    now = datetime.utcnow().isoformat()
    result = supabase.table("shifts").update({"status": "Closed", "closed_at": now, "updated_at": now}).eq("id", shift_id).execute()
    return _first_or_404(result)


@router.patch("/{shift_id}/cancel")
def cancel_shift(shift_id: str, body: dict = {}):
    now = datetime.utcnow().isoformat()
    existing = _get_shift_or_404(shift_id, "notes")
    reason = body.get("reason")
    updated_notes = f"{existing['notes']} | Cancelled: {reason}" if reason and existing.get("notes") else reason or existing.get("notes")
    result = supabase.table("shifts").update({"status": "Cancelled", "cancelled_at": now, "updated_at": now, "notes": updated_notes}).eq("id", shift_id).execute()
    return _first_or_404(result)
