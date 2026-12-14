from fastapi import APIRouter, Depends, HTTPException
from typing import Optional
from datetime import datetime
from auth_utils import get_current_user
from cache import cache_get, cache_set, cache_delete_prefix
from database import supabase

router = APIRouter(
    prefix="/fuel-prices",
    tags=["fuel-prices"],
    dependencies=[Depends(get_current_user)],
)


def _get_fuel_price_or_404(price_id: str) -> dict:
    """Fetch a fuel price row by ID or raise 404 when absent."""
    rows = supabase.table("fuel_prices").select("*").eq("id", price_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Fuel price not found")
    return rows[0]


@router.get("")
def get_fuel_prices(stationId: Optional[str] = None):
    key = f"fuel_prices:{stationId or 'ALL'}"
    cached = cache_get(key)
    if cached is not None:
        return cached
    query = supabase.table("fuel_prices").select("*")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    data = query.execute().data or []
    cache_set(key, data, ttl_seconds=300)
    return data


@router.get("/revisions")
def get_revisions(stationId: Optional[str] = None):
    query = supabase.table("fuel_price_revisions").select("*")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    return query.order("created_at", desc=True).execute().data or []


@router.put("/{price_id}")
def update_fuel_price(price_id: str, body: dict):
    now = datetime.utcnow().isoformat()
    existing = _get_fuel_price_or_404(price_id)

    old_price = float(existing["current_price"])
    new_price = float(body["newPrice"])
    change = new_price - old_price

    supabase.table("fuel_prices").update({
        "previous_price": old_price,
        "current_price": new_price,
        "price_change": change,
        "effective_from": body.get("effectiveFrom", now),
        "updated_by": body["updatedBy"],
        "updated_by_name": body["updatedByName"],
        "reference_note": body.get("referenceNote"),
        "updated_at": now,
    }).eq("id", price_id).execute()

    revision = {
        "id": f"fpr-{int(datetime.utcnow().timestamp() * 1000)}",
        "station_id": existing["station_id"],
        "fuel_type": existing["fuel_type"],
        "unit": existing["unit"],
        "old_price": old_price,
        "new_price": new_price,
        "change_amount": change,
        "change_percent": round((change / old_price) * 100, 2) if old_price else 0,
        "effective_from": body.get("effectiveFrom", now),
        "updated_by": body["updatedBy"],
        "updated_by_name": body["updatedByName"],
        "reason": body.get("reason", "Price update"),
        "created_at": now,
    }
    supabase.table("fuel_price_revisions").insert(revision).execute()
    cache_delete_prefix("fuel_prices:")

    return _get_fuel_price_or_404(price_id)
