from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from auth_utils import get_current_user, require_roles
from database import supabase
from stock_sync import sync_daily_fuel_register

router = APIRouter(prefix="/dip-readings", tags=["dip-readings"])


def _calculate_variance_status(variance_litres: float, book_stock: float) -> str:
    if book_stock <= 0:
        return "Normal" if abs(variance_litres) <= 100 else "Warning"
    pct = abs((variance_litres / book_stock) * 100)
    if pct > 2.0 or abs(variance_litres) > 500:
        return "Critical"
    if pct > 0.75 or abs(variance_litres) > 150:
        return "Warning"
    return "Normal"


def _serialize_dip_reading(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "stationId": row["station_id"],
        "tankId": row["tank_id"],
        "tankNumber": row["tank_number"],
        "tankName": row["tank_name"],
        "fuelType": row["fuel_type"],
        "readingDate": row["reading_date"],
        "readingType": row["reading_type"],
        "dipLevelCm": float(row.get("dip_level_cm") or 0),
        "waterLevelMm": float(row.get("water_level_mm") or 0),
        "temperatureC": float(row["temperature_c"]) if row.get("temperature_c") is not None else None,
        "densityObserved": float(row["density_observed"]) if row.get("density_observed") is not None else None,
        "measuredVolumeLitres": float(row.get("measured_volume_litres") or 0),
        "bookStockLitres": float(row.get("book_stock_litres") or 0),
        "varianceLitres": float(row.get("variance_litres") or 0),
        "variancePercent": float(row.get("variance_percent") or 0),
        "varianceStatus": row.get("variance_status") or "Normal",
        "recordedBy": row["recorded_by"],
        "recordedByName": row.get("recorded_by_name"),
        "recordedAt": row.get("recorded_at"),
        "notes": row.get("notes"),
        "createdAt": row.get("created_at"),
        "updatedAt": row.get("updated_at"),
    }


@router.get("")
def get_dip_readings(
    stationId: Optional[str] = Query(default=None),
    tankId: Optional[str] = Query(default=None),
    readingType: Optional[str] = Query(default=None),
    varianceStatus: Optional[str] = Query(default=None),
    date: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("dip_readings").select("*")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    if tankId and tankId != "ALL":
        query = query.eq("tank_id", tankId)
    if readingType and readingType != "ALL":
        query = query.eq("reading_type", readingType)
    if varianceStatus and varianceStatus != "ALL":
        query = query.eq("variance_status", varianceStatus)
    if date and date.strip():
        query = query.eq("reading_date", date.strip())

    rows = query.order("recorded_at", desc=True).execute().data or []
    items = [_serialize_dip_reading(r) for r in rows]

    if search and search.strip():
        q = search.strip().lower()
        items = [
            r
            for r in items
            if q in r["tankNumber"].lower()
            or q in r["tankName"].lower()
            or q in ((r.get("fuelType") or {}).get("name") or "").lower()
            or q in ((r.get("fuelType") or {}).get("code") or "").lower()
            or q in (r.get("recordedByName") or "").lower()
            or q in (r.get("notes") or "").lower()
        ]
    return items


@router.get("/summary")
def get_dip_summary(
    stationId: str = Query(...),
    date: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    target_date = date or datetime.now(timezone.utc).strftime("%Y-%m-%d")
    tanks = (
        supabase.table("tanks")
        .select("id")
        .eq("station_id", stationId)
        .eq("status", "Active")
        .execute()
        .data
        or []
    )
    readings = (
        supabase.table("dip_readings")
        .select("*")
        .eq("station_id", stationId)
        .order("recorded_at", desc=True)
        .execute()
        .data
        or []
    )

    date_readings = [r for r in readings if r.get("reading_date") == target_date]
    logged_tank_ids = {r["tank_id"] for r in date_readings}

    latest_by_tank: Dict[str, Dict[str, Any]] = {}
    for r in readings:
        if r["tank_id"] not in latest_by_tank:
            latest_by_tank[r["tank_id"]] = r

    total_measured = sum(float(r.get("measured_volume_litres") or 0) for r in latest_by_tank.values())
    net_variance = sum(float(r.get("variance_litres") or 0) for r in latest_by_tank.values())
    water_alerts = sum(1 for r in latest_by_tank.values() if float(r.get("water_level_mm") or 0) > 0)

    return {
        "todayLoggedCount": len(logged_tank_ids),
        "totalTanksCount": len(tanks),
        "totalMeasuredVolume": round(total_measured),
        "netVarianceLitres": round(net_variance, 2),
        "waterAlertCount": water_alerts,
    }


@router.post("/batch")
def submit_batch_dip_readings(
    body: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    station_id = body.get("stationId")
    reading_date = body.get("readingDate")
    reading_type = body.get("readingType")
    entries = body.get("entries") or []

    if not station_id or not reading_date or not reading_type:
        raise HTTPException(status_code=400, detail="stationId, readingDate, and readingType are required.")

    tanks = supabase.table("tanks").select("*").eq("station_id", station_id).execute().data or []
    tank_map = {t["id"]: t for t in tanks}

    inv_rows = supabase.table("fuel_inventory").select("*").eq("station_id", station_id).execute().data or []
    inv_by_tank = {inv["tank_id"]: inv for inv in inv_rows}

    now_iso = datetime.now(timezone.utc).isoformat()
    recorded_by = body.get("recordedBy") or current_user["id"]
    recorded_by_name = body.get("recordedByName") or current_user.get("full_name")

    saved: List[Dict[str, Any]] = []
    for entry in entries:
        tank = tank_map.get(entry.get("tankId"))
        if not tank:
            continue

        inv = inv_by_tank.get(tank["id"])
        book_stock = float(inv.get("closing_stock") or 0) if inv else 0.0
        measured = float(entry.get("measuredVolumeLitres") or 0)
        variance_litres = round(measured - book_stock, 2)
        variance_percent = round((variance_litres / book_stock) * 100, 2) if book_stock > 0 else 0.0
        variance_status = _calculate_variance_status(variance_litres, book_stock)

        existing = (
            supabase.table("dip_readings")
            .select("*")
            .eq("station_id", station_id)
            .eq("tank_id", tank["id"])
            .eq("reading_date", reading_date)
            .eq("reading_type", reading_type)
            .limit(1)
            .execute()
            .data
            or []
        )

        payload = {
            "station_id": station_id,
            "tank_id": tank["id"],
            "tank_number": tank["tank_number"],
            "tank_name": tank["name"],
            "fuel_type": tank["fuel_type"],
            "reading_date": reading_date,
            "reading_type": reading_type,
            "dip_level_cm": float(entry.get("dipLevelCm") or 0),
            "water_level_mm": float(entry.get("waterLevelMm") or 0),
            "temperature_c": entry.get("temperatureC"),
            "density_observed": entry.get("densityObserved"),
            "measured_volume_litres": measured,
            "book_stock_litres": book_stock,
            "variance_litres": variance_litres,
            "variance_percent": variance_percent,
            "variance_status": variance_status,
            "recorded_by": recorded_by,
            "recorded_by_name": recorded_by_name,
            "recorded_at": now_iso,
            "notes": (entry.get("notes") or "").strip() or None,
            "updated_at": now_iso,
        }

        if existing:
            updated = supabase.table("dip_readings").update(payload).eq("id", existing[0]["id"]).execute().data
            saved.append(_serialize_dip_reading(updated[0]))
        else:
            ts = int(datetime.now(timezone.utc).timestamp() * 1000)
            payload["id"] = f"dip-{ts}-{len(saved)}"
            payload["created_at"] = now_iso
            inserted = supabase.table("dip_readings").insert(payload).execute().data
            saved.append(_serialize_dip_reading(inserted[0]))

    sync_daily_fuel_register(station_id, reading_date)
    return saved
