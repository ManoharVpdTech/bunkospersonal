from fastapi import APIRouter, Depends, HTTPException
from typing import Optional, Dict, Any
from datetime import datetime
from auth_utils import get_current_user
from database import supabase

router = APIRouter(
    prefix="/reconciliations",
    tags=["reconciliations"],
    dependencies=[Depends(get_current_user)],
)


def _first_or_404(result, detail: str = "Reconciliation record not found.") -> Dict[str, Any]:
    """Return first row from a query result or raise 404."""
    rows = result.data or []
    if not rows:
        raise HTTPException(status_code=404, detail=detail)
    return rows[0]


def compute_shift_expected_breakdown(shift_id: str, station_id: Optional[str] = None) -> Dict[str, Any]:
    """Compute real expected collection for a shift: Fuel Meter Sales + Lubricant Sales."""
    resolved_station_id = station_id
    if not resolved_station_id:
        sh_rows = supabase.table("shifts").select("station_id").eq("id", shift_id).limit(1).execute().data or []
        if sh_rows:
            resolved_station_id = sh_rows[0].get("station_id")

    meters = supabase.table("meter_readings").select("nozzle_id, reading_type, reading_value, pump_testing_litres").eq("shift_id", shift_id).execute().data or []
    by_nozzle: Dict[str, Dict[str, float]] = {}
    for m in meters:
        nid = m.get("nozzle_id")
        if not nid:
            continue
        bucket = by_nozzle.setdefault(nid, {})
        rtype = str(m.get("reading_type") or "").upper()
        if rtype == "OPENING":
            bucket["OPENING"] = float(m.get("reading_value") or 0)
        elif rtype == "CLOSING":
            bucket["CLOSING"] = float(m.get("reading_value") or 0)
            bucket["TESTING"] = max(0.0, float(m.get("pump_testing_litres") or 0))

    nozzle_ft_by_id: Dict[str, Dict[str, Any]] = {}
    price_by_ft_id: Dict[str, float] = {}
    price_by_ft_code: Dict[str, float] = {}
    if resolved_station_id:
        nz_rows = supabase.table("nozzles").select("id, fuel_type").eq("station_id", resolved_station_id).execute().data or []
        for nz in nz_rows:
            nozzle_ft_by_id[nz["id"]] = nz.get("fuel_type") or {}
        pr_rows = supabase.table("fuel_prices").select("fuel_type, current_price").eq("station_id", resolved_station_id).execute().data or []
        for pr in pr_rows:
            ft = pr.get("fuel_type") or {}
            price_val = float(pr.get("current_price") or 0)
            if ft.get("id"):
                price_by_ft_id[ft["id"]] = price_val
            if ft.get("code"):
                price_by_ft_code[str(ft["code"]).upper()] = price_val

    fuel_expected = 0.0
    nozzles_calculated = 0
    total_meter_dispensed = 0.0
    total_pump_testing = 0.0
    for nid, vals in by_nozzle.items():
        if "OPENING" in vals and "CLOSING" in vals and vals["CLOSING"] >= vals["OPENING"]:
            raw_qty = vals["CLOSING"] - vals["OPENING"]
            testing = min(raw_qty, max(0.0, vals.get("TESTING", 0.0)))
            qty = max(0.0, raw_qty - testing)
            total_meter_dispensed += raw_qty
            total_pump_testing += testing
            ft = nozzle_ft_by_id.get(nid) or {}
            rate = price_by_ft_id.get(ft.get("id") or "", 0.0)
            if rate <= 0 and ft.get("code"):
                rate = price_by_ft_code.get(str(ft["code"]).upper(), 0.0)
            fuel_expected += qty * rate
            nozzles_calculated += 1

    # Fallback to fuel_dispensing_records only if no closing meter readings exist yet
    if nozzles_calculated == 0:
        disps = supabase.table("fuel_dispensing_records").select("gross_amount").eq("shift_id", shift_id).execute().data or []
        if disps:
            fuel_expected = sum(float(d.get("gross_amount") or 0) for d in disps)

    lub_query = supabase.table("lubricant_sales").select("id, total_amount").eq("shift_id", shift_id)
    if resolved_station_id:
        lub_query = lub_query.eq("station_id", resolved_station_id)
    lub_rows = lub_query.execute().data or []
    lubricants_expected = round(sum(float(r.get("total_amount") or 0) for r in lub_rows), 2)
    fuel_expected = round(fuel_expected, 2)

    return {
        "shiftId": shift_id,
        "stationId": resolved_station_id,
        "fuelExpected": fuel_expected,
        "lubricantsExpected": lubricants_expected,
        "totalExpected": round(fuel_expected + lubricants_expected, 2),
        "lubricantsCount": len(lub_rows),
        "nozzlesCalculated": nozzles_calculated,
        "meterDispensedLitres": round(total_meter_dispensed, 2),
        "pumpTestingLitres": round(total_pump_testing, 2),
    }


def refresh_draft_reconciliation_expected(shift_id: str, station_id: Optional[str] = None) -> None:
    """Keep Draft/Returned payment reconciliation expected_amount & variance synced when readings or lubricants change."""
    existing = supabase.table("payment_reconciliations").select("*").eq("shift_id", shift_id).execute().data or []
    if not existing:
        return
    breakdown = compute_shift_expected_breakdown(shift_id, station_id or existing[0].get("station_id"))
    for row in existing:
        if row.get("status") not in {"Draft", "Returned"}:
            continue
        is_lub = str(row.get("id") or "").startswith("pr-lub-") or "LUBRICANTS" in (row.get("sales_record_ids") or [])
        is_fuel = "FUEL" in (row.get("sales_record_ids") or [])
        expected = breakdown["lubricantsExpected"] if is_lub else (breakdown["fuelExpected"] if is_fuel else breakdown["totalExpected"])
        recorded = float(row.get("recorded_amount") or 0)
        variance = round(recorded - expected, 2) if expected > 0 else 0.0
        supabase.table("payment_reconciliations").update({
            "expected_amount": expected,
            "variance": variance,
            "updated_at": datetime.utcnow().isoformat(),
        }).eq("id", row["id"]).execute()


@router.get("")
def get_reconciliations(
    stationId: Optional[str] = None,
    shiftId: Optional[str] = None,
    status: Optional[str] = None,
):
    query = supabase.table("payment_reconciliations").select("*")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    if shiftId and shiftId != "ALL":
        query = query.eq("shift_id", shiftId)
    if status and status != "ALL":
        query = query.eq("status", status)
    result = query.order("updated_at", desc=True).execute()
    return result.data or []


@router.get("/summary")
def get_summary(stationId: Optional[str] = None):
    query = supabase.table("payment_reconciliations").select("status, expected_amount, recorded_amount, variance")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    data = query.execute().data or []
    return {
        "totalSalesAmount": sum(float(r["expected_amount"]) for r in data),
        "totalCollectedAmount": sum(float(r["recorded_amount"]) for r in data),
        "totalVariance": sum(float(r["variance"]) for r in data),
        "pendingReconciliation": sum(1 for r in data if r["status"] in ["Submitted", "Under Reconciliation"]),
        "reconciled": sum(1 for r in data if r["status"] == "Reconciled"),
        "returned": sum(1 for r in data if r["status"] == "Returned"),
        "varianceCases": sum(1 for r in data if abs(float(r["variance"])) > 0.01),
    }


@router.get("/shift/{shift_id}/expected")
def get_shift_expected(shift_id: str, stationId: Optional[str] = None):
    return compute_shift_expected_breakdown(shift_id, stationId)


def _is_lubricants_row(row: Dict[str, Any]) -> bool:
    return str(row.get("id") or "").startswith("pr-lub-") or "LUBRICANTS" in (row.get("sales_record_ids") or [])


@router.get("/shift/{shift_id}")
def get_by_shift(shift_id: str, scope: Optional[str] = None):
    rows = supabase.table("payment_reconciliations").select("*").eq("shift_id", shift_id).execute().data or []
    if scope == "lubricants":
        match = [r for r in rows if _is_lubricants_row(r)]
        return match[0] if match else None
    primary = [r for r in rows if not _is_lubricants_row(r)]
    return primary[0] if primary else (rows[0] if (rows and scope != "fuel") else None)


@router.post("/save")
def save_payment(body: dict):
    now = datetime.utcnow().isoformat()
    scope = str(body.get("scope") or "").lower()
    recorded_total = round(
        float(body["cashAmount"]) + float(body["upiAmount"]) + float(body["cardAmount"]) + float(body.get("otherAmount", 0) or 0),
        2,
    )
    breakdown = [
        {"method": "CASH", "amount": float(body["cashAmount"])},
        {"method": "UPI", "amount": float(body["upiAmount"])},
        {"method": "CARD", "amount": float(body["cardAmount"])},
    ]
    if body.get("otherAmount"):
        breakdown.append({"method": "OTHER", "amount": float(body["otherAmount"])})

    expected_info = compute_shift_expected_breakdown(body["shiftId"], body.get("stationId"))
    if scope == "lubricants":
        computed_expected = expected_info["lubricantsExpected"]
    elif scope == "fuel":
        computed_expected = expected_info["fuelExpected"]
    else:
        computed_expected = expected_info["totalExpected"]

    if computed_expected > 0:
        expected_amount = computed_expected
    elif body.get("expectedAmount") is not None and float(body["expectedAmount"]) > 0:
        expected_amount = round(float(body["expectedAmount"]), 2)
    else:
        expected_amount = 0.0

    variance = round(recorded_total - expected_amount, 2) if expected_amount > 0 else 0.0

    all_existing = supabase.table("payment_reconciliations").select("*").eq("shift_id", body["shiftId"]).execute().data or []
    if scope == "lubricants":
        existing = [r for r in all_existing if _is_lubricants_row(r)]
    else:
        existing = [r for r in all_existing if not _is_lubricants_row(r)]

    if existing:
        row = existing[0]
        updated = supabase.table("payment_reconciliations").update({
            "expected_amount": expected_amount,
            "recorded_amount": recorded_total,
            "variance": variance,
            "payment_breakdown": breakdown,
            "status": body["status"],
            "recorded_by": body["recordedBy"],
            "notes": body.get("notes", row.get("notes")),
            "return_reason": None if body["status"] == "Submitted" else row.get("return_reason"),
            "updated_at": now,
        }).eq("id", row["id"]).execute()
        return _first_or_404(updated, "Failed to update reconciliation record.")
    else:
        row_id = f"pr-lub-{body['shiftId']}" if scope == "lubricants" else f"pr-{int(datetime.utcnow().timestamp() * 1000)}"
        sales_tags = ["LUBRICANTS"] if scope == "lubricants" else (["FUEL"] if scope == "fuel" else [])
        new_row = {
            "id": row_id,
            "station_id": body["stationId"],
            "shift_id": body["shiftId"],
            "expected_amount": expected_amount,
            "recorded_amount": recorded_total,
            "variance": variance,
            "payment_breakdown": breakdown,
            "sales_record_ids": sales_tags,
            "status": body["status"],
            "recorded_by": body["recordedBy"],
            "notes": body.get("notes"),
            "created_at": now,
            "updated_at": now,
        }
        result = supabase.table("payment_reconciliations").insert(new_row).execute()
        if not result.data:
            raise HTTPException(status_code=500, detail="Failed to create reconciliation record.")
        return result.data[0]


@router.patch("/shift/{shift_id}/submit")
def submit_reconciliation(shift_id: str, scope: Optional[str] = None):
    now = datetime.utcnow().isoformat()
    all_existing = supabase.table("payment_reconciliations").select("*").eq("shift_id", shift_id).execute().data or []
    if scope == "lubricants":
        existing = [r for r in all_existing if _is_lubricants_row(r)]
    else:
        existing = [r for r in all_existing if not _is_lubricants_row(r)]

    if not existing:
        raise HTTPException(status_code=404, detail="Reconciliation record not found for shift.")
    row = existing[0]
    updates: Dict[str, Any] = {
        "status": "Submitted", "return_reason": None, "updated_at": now
    }
    breakdown = compute_shift_expected_breakdown(shift_id, row.get("station_id"))
    exp_val = breakdown["lubricantsExpected"] if _is_lubricants_row(row) else (breakdown["fuelExpected"] if "FUEL" in (row.get("sales_record_ids") or []) else breakdown["totalExpected"])
    if exp_val > 0:
        recorded = float(row.get("recorded_amount") or 0)
        updates["expected_amount"] = exp_val
        updates["variance"] = round(recorded - exp_val, 2)
    result = supabase.table("payment_reconciliations").update(updates).eq("id", row["id"]).execute()
    return _first_or_404(result)


@router.patch("/shift/{shift_id}/begin")
def begin_reconciliation(shift_id: str, reconciliationId: Optional[str] = None):
    now = datetime.utcnow().isoformat()
    q = supabase.table("payment_reconciliations").update({
        "status": "Under Reconciliation", "updated_at": now
    })
    if reconciliationId:
        q = q.eq("id", reconciliationId)
    else:
        q = q.eq("shift_id", shift_id)
    result = q.execute()
    return _first_or_404(result)


@router.patch("/shift/{shift_id}/reconcile")
def reconcile(shift_id: str, body: dict):
    now = datetime.utcnow().isoformat()
    rec_id = body.get("reconciliationId")
    sel = supabase.table("payment_reconciliations").select("notes")
    sel = sel.eq("id", rec_id) if rec_id else sel.eq("shift_id", shift_id)
    existing = sel.execute().data
    existing_notes = existing[0].get("notes") if existing else None
    notes = body.get("notes")
    updated_notes = f"{existing_notes} | {notes}" if notes and existing_notes else notes or existing_notes
    upd = supabase.table("payment_reconciliations").update({
        "status": "Reconciled", "reconciled_by": body["reconciledBy"],
        "reconciled_at": now, "updated_at": now, "notes": updated_notes
    })
    upd = upd.eq("id", rec_id) if rec_id else upd.eq("shift_id", shift_id)
    result = upd.execute()
    return _first_or_404(result)


@router.patch("/shift/{shift_id}/return")
def return_reconciliation(shift_id: str, body: dict):
    now = datetime.utcnow().isoformat()
    rec_id = body.get("reconciliationId")
    upd = supabase.table("payment_reconciliations").update({
        "status": "Returned", "return_reason": body["reason"], "updated_at": now
    })
    upd = upd.eq("id", rec_id) if rec_id else upd.eq("shift_id", shift_id)
    result = upd.execute()
    return _first_or_404(result)
