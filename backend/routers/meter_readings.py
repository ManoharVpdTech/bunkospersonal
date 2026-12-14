from fastapi import APIRouter, Depends, HTTPException
from typing import Optional
from datetime import datetime
from auth_utils import get_current_user
from database import supabase
from routers.reconciliations import refresh_draft_reconciliation_expected

router = APIRouter(
    prefix="/meter-readings",
    tags=["meter-readings"],
    dependencies=[Depends(get_current_user)],
)


@router.get("")
def get_readings(
    stationId: Optional[str] = None,
    shiftId: Optional[str] = None,
    readingType: Optional[str] = None,
    status: Optional[str] = None,
    dispenserId: Optional[str] = None,
):
    query = supabase.table("meter_readings").select("*")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    if shiftId and shiftId != "ALL":
        query = query.eq("shift_id", shiftId)
    if readingType and readingType != "ALL":
        query = query.eq("reading_type", readingType)
    if status and status != "ALL":
        query = query.eq("status", status)
    if dispenserId and dispenserId != "ALL":
        query = query.eq("dispenser_id", dispenserId)
    result = query.order("recorded_at", desc=True).execute()
    return result.data or []


@router.get("/summary")
def get_summary(stationId: Optional[str] = None):
    query = supabase.table("meter_readings").select("status, reading_type")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    data = query.execute().data or []
    return {
        "totalReadings": len(data),
        "pendingVerification": sum(1 for r in data if r["status"] in ["Submitted", "Under Verification"]),
        "verified": sum(1 for r in data if r["status"] == "Verified"),
        "returned": sum(1 for r in data if r["status"] == "Returned"),
        "openingReadings": sum(1 for r in data if r["reading_type"] == "OPENING"),
        "closingReadings": sum(1 for r in data if r["reading_type"] == "CLOSING"),
    }


@router.get("/shift/{shift_id}")
def get_shift_readings(shift_id: str, readingType: Optional[str] = None):
    query = supabase.table("meter_readings").select("*").eq("shift_id", shift_id)
    if readingType:
        query = query.eq("reading_type", readingType)
    return query.execute().data or []


@router.get("/{reading_id}")
def get_reading_by_id(reading_id: str):
    """Fetch a single meter reading by ID or return 404."""
    rows = supabase.table("meter_readings").select("*").eq("id", reading_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Meter reading not found")
    return rows[0]


@router.post("/save")
def save_shift_readings(body: dict):
    now = datetime.utcnow().isoformat()
    results = []
    for entry in body["entries"]:
        existing = supabase.table("meter_readings").select("*") \
            .eq("shift_id", body["shiftId"]) \
            .eq("nozzle_id", entry["nozzleId"]) \
            .eq("reading_type", body["readingType"]).execute().data
        if existing:
            row = existing[0]
            updated = supabase.table("meter_readings").update({
                "reading_value": entry["readingValue"],
                "status": body["status"],
                "recorded_by": body["recordedBy"],
                "recorded_at": now,
                "notes": entry.get("notes", row.get("notes")),
                "return_reason": None if body["status"] == "Submitted" else row.get("return_reason"),
                "updated_at": now,
            }).eq("id", row["id"]).execute()
            if not updated.data:
                raise HTTPException(status_code=500, detail="Failed to update meter reading")
            results.append(updated.data[0])
        else:
            new_row = {
                "id": f"mr-{int(datetime.utcnow().timestamp() * 1000)}-{entry['nozzleId']}",
                "station_id": body["stationId"],
                "shift_id": body["shiftId"],
                "dispenser_id": entry["dispenserId"],
                "nozzle_id": entry["nozzleId"],
                "reading_type": body["readingType"],
                "reading_value": entry["readingValue"],
                "recorded_at": now,
                "recorded_by": body["recordedBy"],
                "status": body["status"],
                "notes": entry.get("notes"),
                "created_at": now,
                "updated_at": now,
            }
            inserted = supabase.table("meter_readings").insert(new_row).execute()
            if not inserted.data:
                raise HTTPException(status_code=500, detail="Failed to create meter reading")
            results.append(inserted.data[0])
    if body.get("shiftId"):
        refresh_draft_reconciliation_expected(body["shiftId"], body.get("stationId"))
    return results


@router.patch("/shift/{shift_id}/submit")
def submit_readings(shift_id: str, body: dict):
    now = datetime.utcnow().isoformat()
    result = supabase.table("meter_readings").update({
        "status": "Submitted", "return_reason": None, "updated_at": now
    }).eq("shift_id", shift_id).eq("reading_type", body["readingType"]).execute()
    return result.data or []


@router.patch("/shift/{shift_id}/begin-verification")
def begin_verification(shift_id: str, body: dict):
    now = datetime.utcnow().isoformat()
    result = supabase.table("meter_readings").update({
        "status": "Under Verification", "updated_at": now
    }).eq("shift_id", shift_id).eq("reading_type", body["readingType"]).eq("status", "Submitted").execute()
    return result.data or []


@router.patch("/shift/{shift_id}/verify")
def verify_readings(shift_id: str, body: dict):
    now = datetime.utcnow().isoformat()
    update = {"status": "Verified", "verified_by": body["verifiedBy"], "verified_at": now, "updated_at": now}
    if body.get("notes"):
        update["notes"] = body["notes"]
    result = supabase.table("meter_readings").update(update).eq("shift_id", shift_id).eq("reading_type", body["readingType"]).execute()
    return result.data or []


@router.patch("/shift/{shift_id}/return")
def return_readings(shift_id: str, body: dict):
    now = datetime.utcnow().isoformat()
    result = supabase.table("meter_readings").update({
        "status": "Returned", "return_reason": body["reason"], "updated_at": now
    }).eq("shift_id", shift_id).eq("reading_type", body["readingType"]).execute()
    return result.data or []
