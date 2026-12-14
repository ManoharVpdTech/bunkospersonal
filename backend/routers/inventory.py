from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from auth_utils import get_current_user, require_roles
from database import supabase
from stock_sync import sync_daily_fuel_register, sync_daily_fuel_register_month

router = APIRouter(prefix="/inventory", tags=["inventory"])


def _calculate_stock_status(level_pct: float, operating_status: str = "Open") -> str:
    if operating_status != "Open":
        return "Unavailable"
    if level_pct <= 15:
        return "Critical"
    if level_pct <= 30:
        return "Low"
    return "Normal"


def _serialize_inventory(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "stationId": row["station_id"],
        "tankId": row["tank_id"],
        "fuelType": row["fuel_type"],
        "openingStock": float(row.get("opening_stock") or 0),
        "fuelReceived": float(row.get("fuel_received") or 0),
        "fuelDispensed": float(row.get("fuel_dispensed") or 0),
        "adjustments": float(row.get("adjustments") or 0),
        "closingStock": float(row.get("closing_stock") or 0),
        "tankCapacity": float(row.get("tank_capacity") or 0),
        "availableCapacity": float(row.get("available_capacity") or 0),
        "stockLevelPercentage": float(row.get("stock_level_percentage") or 0),
        "stockStatus": row.get("stock_status") or "Normal",
        "lastUpdatedAt": row.get("last_updated_at"),
        "createdAt": row.get("created_at"),
        "updatedAt": row.get("updated_at"),
    }


def _serialize_movement(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "stationId": row["station_id"],
        "tankId": row["tank_id"],
        "fuelType": row["fuel_type"],
        "movementType": row["movement_type"],
        "quantity": float(row.get("quantity") or 0),
        "unit": row.get("unit") or "Litres",
        "referenceType": row.get("reference_type"),
        "referenceId": row.get("reference_id"),
        "reason": row.get("reason"),
        "notes": row.get("notes"),
        "recordedBy": row["recorded_by"],
        "recordedAt": row.get("recorded_at"),
        "status": row.get("status") or "Completed",
        "createdAt": row.get("created_at"),
    }


def _serialize_adjustment(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "stationId": row["station_id"],
        "tankId": row["tank_id"],
        "fuelType": row["fuel_type"],
        "adjustmentQuantity": float(row.get("adjustment_quantity") or 0),
        "reason": row["reason"],
        "notes": row.get("notes") or "",
        "status": row.get("status") or "Pending",
        "requestedBy": row["requested_by"],
        "requestedAt": row.get("requested_at"),
        "reviewedBy": row.get("reviewed_by"),
        "reviewedAt": row.get("reviewed_at"),
        "reviewNotes": row.get("review_notes"),
        "createdAt": row.get("created_at"),
    }


def ensure_station_inventory_initialized(station_id: Optional[str] = None) -> None:
    tanks_query = supabase.table("tanks").select("*")
    if station_id and station_id != "ALL":
        tanks_query = tanks_query.eq("station_id", station_id)
    tanks = tanks_query.execute().data or []
    if not tanks:
        return

    inv_query = supabase.table("fuel_inventory").select("tank_id")
    if station_id and station_id != "ALL":
        inv_query = inv_query.eq("station_id", station_id)
    existing_tank_ids = {r["tank_id"] for r in (inv_query.execute().data or [])}

    now_iso = datetime.now(timezone.utc).isoformat()
    for tank in tanks:
        if tank["id"] in existing_tank_ids:
            continue
        cap = float(tank.get("capacity") or 0)
        opening = round(cap * 0.6, 2) if cap > 0 else 0.0
        available = max(0.0, cap - opening)
        pct = round((opening / cap) * 100, 2) if cap > 0 else 0.0
        status_val = _calculate_stock_status(pct, tank.get("operating_status", "Open"))
        supabase.table("fuel_inventory").insert(
            {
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
                "available_capacity": available,
                "stock_level_percentage": pct,
                "stock_status": status_val,
                "last_updated_at": now_iso,
                "created_at": now_iso,
                "updated_at": now_iso,
            }
        ).execute()


@router.get("")
def get_inventory(
    stationId: Optional[str] = Query(default=None),
    tankId: Optional[str] = Query(default=None),
    fuelTypeId: Optional[str] = Query(default=None),
    stockStatus: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    ensure_station_inventory_initialized(stationId)

    query = supabase.table("fuel_inventory").select("*")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    if tankId and tankId != "ALL":
        query = query.eq("tank_id", tankId)
    if stockStatus and stockStatus != "ALL":
        query = query.eq("stock_status", stockStatus)

    rows = query.order("tank_id").execute().data or []
    items = [_serialize_inventory(r) for r in rows]

    if fuelTypeId and fuelTypeId != "ALL":
        items = [i for i in items if (i.get("fuelType") or {}).get("id") == fuelTypeId]

    if search and search.strip():
        tanks = supabase.table("tanks").select("id, tank_number, name").execute().data or []
        tank_map = {t["id"]: t for t in tanks}
        q = search.strip().lower()
        items = [
            i
            for i in items
            if q in ((i.get("fuelType") or {}).get("name") or "").lower()
            or q in ((i.get("fuelType") or {}).get("code") or "").lower()
            or q in (tank_map.get(i["tankId"], {}).get("tank_number") or "").lower()
            or q in (tank_map.get(i["tankId"], {}).get("name") or "").lower()
        ]
    return items


@router.get("/summary")
def get_inventory_summary(
    stationId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    ensure_station_inventory_initialized(stationId)

    inv_query = supabase.table("fuel_inventory").select("*")
    adj_query = supabase.table("inventory_adjustments").select("status")
    if stationId and stationId != "ALL":
        inv_query = inv_query.eq("station_id", stationId)
        adj_query = adj_query.eq("station_id", stationId)

    rows = inv_query.execute().data or []
    adjs = adj_query.execute().data or []

    return {
        "totalFuelStock": sum(float(r.get("closing_stock") or 0) for r in rows),
        "totalCapacity": sum(float(r.get("tank_capacity") or 0) for r in rows),
        "totalFuelReceived": sum(float(r.get("fuel_received") or 0) for r in rows),
        "totalFuelDispensed": sum(float(r.get("fuel_dispensed") or 0) for r in rows),
        "lowStockTanksCount": sum(1 for r in rows if r.get("stock_status") == "Low"),
        "criticalStockTanksCount": sum(1 for r in rows if r.get("stock_status") == "Critical"),
        "pendingAdjustmentsCount": sum(1 for a in adjs if a.get("status") == "Pending"),
    }


@router.get("/movements")
def get_movements(
    stationId: Optional[str] = Query(default=None),
    tankId: Optional[str] = Query(default=None),
    fuelTypeId: Optional[str] = Query(default=None),
    movementType: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("inventory_movements").select("*")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    if tankId and tankId != "ALL":
        query = query.eq("tank_id", tankId)
    if movementType and movementType != "ALL":
        query = query.eq("movement_type", movementType)

    rows = query.order("recorded_at", desc=True).execute().data or []
    items = [_serialize_movement(r) for r in rows]

    if fuelTypeId and fuelTypeId != "ALL":
        items = [m for m in items if (m.get("fuelType") or {}).get("id") == fuelTypeId]

    if search and search.strip():
        tanks = supabase.table("tanks").select("id, tank_number").execute().data or []
        tank_map = {t["id"]: t for t in tanks}
        q = search.strip().lower()
        items = [
            m
            for m in items
            if q in ((m.get("fuelType") or {}).get("name") or "").lower()
            or q in ((m.get("fuelType") or {}).get("code") or "").lower()
            or q in (m.get("referenceId") or "").lower()
            or q in (m.get("reason") or "").lower()
            or q in (tank_map.get(m["tankId"], {}).get("tank_number") or "").lower()
        ]
    return items


@router.get("/adjustments")
def get_adjustment_requests(
    stationId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("inventory_adjustments").select("*")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    rows = query.order("requested_at", desc=True).execute().data or []
    return [_serialize_adjustment(r) for r in rows]


def _serialize_daily_register(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "stationId": row["station_id"],
        "fuelType": row["fuel_type"],
        "fuelTypeCode": row["fuel_type_code"],
        "registerDate": row["register_date"],
        "openingStock": float(row.get("opening_stock") or 0),
        "receiptsLitres": float(row.get("receipts_litres") or 0),
        "totalAvailable": float(row.get("total_available") or 0),
        "meterSalesLitres": float(row.get("meter_sales_litres") or 0),
        "pumpTestingLitres": float(row.get("pump_testing_litres") or 0),
        "actualSalesLitres": float(row.get("actual_sales_litres") or 0),
        "closingStock": float(row.get("closing_stock") or 0),
        "totalDipStock": float(row.get("total_dip_stock") or 0),
        "variationLitres": float(row.get("variation_litres") or 0),
        "waterDipMm": float(row.get("water_dip_mm") or 0),
        "tankDips": row.get("tank_dips") or [],
        "pumpReadings": row.get("pump_readings") or [],
        "remarks": row.get("remarks"),
        "createdAt": row.get("created_at"),
        "updatedAt": row.get("updated_at"),
    }


@router.get("/daily-register")
def get_daily_fuel_register(
    stationId: str = Query(...),
    month: Optional[str] = Query(default=None, description="YYYY-MM"),
    fuelTypeCode: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    target_month = (month or datetime.now(timezone.utc).strftime("%Y-%m")).strip()
    target_code = fuelTypeCode.strip().upper() if fuelTypeCode and fuelTypeCode != "ALL" else None

    try:
        rows = sync_daily_fuel_register_month(stationId, target_month, target_code)
        return [
            _serialize_daily_register(r)
            for r in rows
            if str(r.get("register_date") or "").startswith(target_month)
        ]
    except Exception:
        return []


@router.post("/daily-register/sync")
def trigger_daily_register_sync(
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    station_id = body.get("stationId")
    reg_date = body.get("registerDate") or datetime.now(timezone.utc).strftime("%Y-%m-%d")
    ft_code = body.get("fuelTypeCode")
    if not station_id:
        raise HTTPException(status_code=400, detail="stationId is required.")
    rows = sync_daily_fuel_register(station_id, reg_date, ft_code)
    return [_serialize_daily_register(r) for r in rows]


@router.get("/tank/{tank_id}")
def get_inventory_by_tank(
    tank_id: str,
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("fuel_inventory").select("*").eq("tank_id", tank_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Tank inventory record not found")
    return _serialize_inventory(rows[0])


@router.get("/{inv_id}")
def get_inventory_by_id(
    inv_id: str,
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("fuel_inventory").select("*").eq("id", inv_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Inventory record not found")
    return _serialize_inventory(rows[0])


@router.post("/adjustments", status_code=status.HTTP_201_CREATED)
def submit_adjustment(
    body: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    station_id = body.get("stationId")
    tank_id = body.get("tankId")
    adj_qty = float(body.get("adjustmentQuantity") or 0)
    notes = str(body.get("notes") or "").strip()

    if not station_id or not tank_id:
        raise HTTPException(status_code=400, detail="Station and Tank are mandatory for adjustment.")
    if adj_qty == 0:
        raise HTTPException(status_code=400, detail="Adjustment quantity cannot be 0.")
    if not notes:
        raise HTTPException(status_code=400, detail="Reason notes are required for physical stock adjustment.")

    tank_rows = supabase.table("tanks").select("*").eq("id", tank_id).limit(1).execute().data or []
    if not tank_rows:
        raise HTTPException(status_code=404, detail=f"Tank {tank_id} not found.")
    tank = tank_rows[0]

    now_iso = datetime.now(timezone.utc).isoformat()
    ts = int(datetime.now(timezone.utc).timestamp() * 1000)
    row = {
        "id": f"adj-req-{ts}",
        "station_id": station_id,
        "tank_id": tank_id,
        "fuel_type": tank["fuel_type"],
        "adjustment_quantity": adj_qty,
        "reason": body.get("reason") or "OTHER",
        "notes": notes,
        "status": "Pending",
        "requested_by": body.get("requestedBy") or current_user["id"],
        "requested_at": now_iso,
        "created_at": now_iso,
    }
    inserted = supabase.table("inventory_adjustments").insert(row).execute().data
    return _serialize_adjustment(inserted[0])


@router.patch("/adjustments/{adjustment_id}/approve")
def approve_adjustment(
    adjustment_id: str,
    body: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    rows = supabase.table("inventory_adjustments").select("*").eq("id", adjustment_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Adjustment request not found.")
    req = rows[0]
    if req.get("status") != "Pending":
        raise HTTPException(status_code=400, detail=f'Cannot approve adjustment with status "{req.get("status")}".')

    now_iso = datetime.now(timezone.utc).isoformat()
    reviewed_by = body.get("reviewedBy") or current_user["id"]
    review_notes = (body.get("reviewNotes") or "").strip() or None

    updated = (
        supabase.table("inventory_adjustments")
        .update(
            {
                "status": "Approved",
                "reviewed_by": reviewed_by,
                "reviewed_at": now_iso,
                "review_notes": review_notes,
            }
        )
        .eq("id", adjustment_id)
        .execute()
        .data[0]
    )

    ensure_station_inventory_initialized(req["station_id"])
    inv_rows = supabase.table("fuel_inventory").select("*").eq("tank_id", req["tank_id"]).limit(1).execute().data or []
    if inv_rows:
        inv = inv_rows[0]
        new_adj = float(inv.get("adjustments") or 0) + float(req["adjustment_quantity"])
        new_closing = (
            float(inv.get("opening_stock") or 0)
            + float(inv.get("fuel_received") or 0)
            - float(inv.get("fuel_dispensed") or 0)
            + new_adj
        )
        cap = float(inv.get("tank_capacity") or 0)
        new_avail = max(0.0, cap - new_closing)
        new_pct = round((new_closing / cap) * 100, 2) if cap > 0 else 0.0
        tank_rows = supabase.table("tanks").select("operating_status").eq("id", req["tank_id"]).limit(1).execute().data or []
        op_status = tank_rows[0].get("operating_status", "Open") if tank_rows else "Open"

        supabase.table("fuel_inventory").update(
            {
                "adjustments": new_adj,
                "closing_stock": new_closing,
                "available_capacity": new_avail,
                "stock_level_percentage": new_pct,
                "stock_status": _calculate_stock_status(new_pct, op_status),
                "last_updated_at": now_iso,
                "updated_at": now_iso,
            }
        ).eq("id", inv["id"]).execute()

    ts = int(datetime.now(timezone.utc).timestamp() * 1000)
    supabase.table("inventory_movements").insert(
        {
            "id": f"mov-{ts}",
            "station_id": req["station_id"],
            "tank_id": req["tank_id"],
            "fuel_type": req["fuel_type"],
            "movement_type": "ADJUSTMENT",
            "quantity": float(req["adjustment_quantity"]),
            "unit": "Litres",
            "reference_type": "MANUAL_ADJUSTMENT",
            "reference_id": req["id"],
            "reason": f'{req["reason"]}: {req["notes"]}',
            "notes": review_notes or "Approved physical stock adjustment",
            "recorded_by": reviewed_by,
            "recorded_at": now_iso,
            "status": "Approved",
            "created_at": now_iso,
        }
    ).execute()

    return _serialize_adjustment(updated)


@router.patch("/adjustments/{adjustment_id}/reject")
def reject_adjustment(
    adjustment_id: str,
    body: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    rows = supabase.table("inventory_adjustments").select("*").eq("id", adjustment_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Adjustment request not found.")
    req = rows[0]
    if req.get("status") != "Pending":
        raise HTTPException(status_code=400, detail=f'Cannot reject adjustment with status "{req.get("status")}".')

    now_iso = datetime.now(timezone.utc).isoformat()
    updated = (
        supabase.table("inventory_adjustments")
        .update(
            {
                "status": "Rejected",
                "reviewed_by": body.get("reviewedBy") or current_user["id"],
                "reviewed_at": now_iso,
                "review_notes": (body.get("reviewNotes") or "").strip() or "Rejected by reviewer",
            }
        )
        .eq("id", adjustment_id)
        .execute()
        .data[0]
    )
    return _serialize_adjustment(updated)
