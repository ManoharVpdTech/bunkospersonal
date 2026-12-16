from collections import Counter
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from auth_utils import get_authorized_station_ids, get_current_user, require_roles, require_station_access, resolve_dealer_id
from database import supabase

router = APIRouter(prefix="/stations", tags=["stations"])


def _compute_equipment_counts() -> Dict[str, Dict[str, int]]:
    tanks_res = supabase.table("tanks").select("station_id").execute()
    dispensers_res = supabase.table("dispensers").select("station_id").execute()
    nozzles_res = supabase.table("nozzles").select("station_id").execute()

    tank_counts = Counter(row["station_id"] for row in (tanks_res.data or []) if row.get("station_id"))
    dispenser_counts = Counter(row["station_id"] for row in (dispensers_res.data or []) if row.get("station_id"))
    nozzle_counts = Counter(row["station_id"] for row in (nozzles_res.data or []) if row.get("station_id"))

    return {
        "tanks": dict(tank_counts),
        "dispensers": dict(dispenser_counts),
        "nozzles": dict(nozzle_counts),
    }


def _serialize_station(row: Dict[str, Any], counts: Optional[Dict[str, Dict[str, int]]] = None) -> Dict[str, Any]:
    station_id = row["id"]
    dispenser_count = row.get("dispenser_count", 0)
    nozzle_count = row.get("nozzle_count", 0)
    tank_count = row.get("tank_count", 0)

    if counts is not None:
        dispenser_count = counts["dispensers"].get(station_id, dispenser_count)
        nozzle_count = counts["nozzles"].get(station_id, nozzle_count)
        tank_count = counts["tanks"].get(station_id, tank_count)

    return {
        "id": station_id,
        "name": row["name"],
        "code": row["code"],
        "dealerId": row.get("dealer_id") or "dealer-01",
        "dealerName": row.get("dealer_name") or "Vikramaditya Rao",
        "status": row.get("status") or "Active",
        "operatingStatus": row.get("operating_status") or "Open",
        "address": row.get("address") or "",
        "city": row.get("city") or "",
        "state": row.get("state") or "",
        "postalCode": row.get("postal_code") or "",
        "phone": row.get("phone") or "",
        "email": row.get("email"),
        "timezone": row.get("timezone") or "Asia/Kolkata",
        "dispenserCount": dispenser_count,
        "nozzleCount": nozzle_count,
        "tankCount": tank_count,
        "createdAt": row.get("created_at"),
        "updatedAt": row.get("updated_at"),
    }


@router.get("")
def get_stations(
    search: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    city: Optional[str] = Query(default=None),
    dealerId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("stations").select("*")
    allowed_station_ids = get_authorized_station_ids(_user)
    if dealerId:
        query = query.eq("dealer_id", resolve_dealer_id(dealerId, _user))
    elif _user.get("role") != "SUPER_ADMIN":
        query = query.eq("dealer_id", resolve_dealer_id(None, _user))
    if allowed_station_ids is not None:
        if not allowed_station_ids:
            return []
        query = query.in_("id", sorted(allowed_station_ids))
    if status_filter and status_filter != "ALL":
        query = query.eq("status", status_filter)

    rows = (query.order("created_at", desc=True).execute().data) or []

    if city and city != "ALL":
        rows = [r for r in rows if r.get("city") == city]

    if search and search.strip():
        q = search.strip().lower()
        rows = [
            r
            for r in rows
            if q in (r.get("name") or "").lower()
            or q in (r.get("code") or "").lower()
            or q in (r.get("city") or "").lower()
        ]

    counts = _compute_equipment_counts()
    return [_serialize_station(r, counts) for r in rows]


@router.get("/summary")
def get_station_summary(
    dealerId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("stations").select("id, status, dispenser_count, tank_count")
    if dealerId:
        query = query.eq("dealer_id", resolve_dealer_id(dealerId, _user))
    elif _user.get("role") != "SUPER_ADMIN":
        query = query.eq("dealer_id", resolve_dealer_id(None, _user))
    allowed_station_ids = get_authorized_station_ids(_user)
    if allowed_station_ids is not None:
        if not allowed_station_ids:
            rows = []
        else:
            query = query.in_("id", sorted(allowed_station_ids))
            rows = query.execute().data or []
    else:
        rows = query.execute().data or []
    counts = _compute_equipment_counts()

    total_dispensers = sum(counts["dispensers"].get(r["id"], r.get("dispenser_count", 0)) for r in rows)
    total_tanks = sum(counts["tanks"].get(r["id"], r.get("tank_count", 0)) for r in rows)

    return {
        "totalStations": len(rows),
        "activeStations": sum(1 for r in rows if r.get("status") == "Active"),
        "inactiveStations": sum(1 for r in rows if r.get("status") == "Inactive"),
        "totalDispensers": total_dispensers,
        "totalTanks": total_tanks,
    }


@router.get("/{station_id}")
def get_station_by_id(
    station_id: str,
    _user: Dict[str, Any] = Depends(get_current_user),
):
    require_station_access(station_id, _user)
    res = supabase.table("stations").select("*").eq("id", station_id).limit(1).execute()
    rows = res.data or []
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Station not found")
    counts = _compute_equipment_counts()
    return _serialize_station(rows[0], counts)


@router.post("", status_code=status.HTTP_201_CREATED)
def create_station(
    body: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "SUPER_ADMIN")),
):
    name = str(body.get("name") or "").strip()
    code = str(body.get("code") or "").strip().upper()
    if not name or not code:
        raise HTTPException(status_code=400, detail="Station name and code are required.")

    existing = supabase.table("stations").select("id").ilike("code", code).execute().data or []
    if existing:
        raise HTTPException(status_code=409, detail=f'Station code "{code}" is already in use.')

    now = datetime.now(timezone.utc).isoformat()
    all_stations = supabase.table("stations").select("id").execute().data or []
    new_id = f"stn-{str(len(all_stations) + 1).zfill(2)}-{int(datetime.now(timezone.utc).timestamp()) % 1000}"

    row = {
        "id": new_id,
        "name": name,
        "code": code,
        "dealer_id": body.get("dealerId") or current_user.get("dealer_id") or "dealer-01",
        "dealer_name": body.get("dealerName") or current_user.get("full_name") or "Vikramaditya Rao",
        "status": body.get("status") or "Active",
        "operating_status": body.get("operatingStatus") or "Open",
        "address": str(body.get("address") or "").strip(),
        "city": str(body.get("city") or "").strip(),
        "state": str(body.get("state") or "").strip(),
        "postal_code": str(body.get("postalCode") or "").strip(),
        "phone": str(body.get("phone") or "").strip(),
        "email": str(body.get("email") or "").strip() or None,
        "timezone": body.get("timezone") or "Asia/Kolkata",
        "dispenser_count": 0,
        "nozzle_count": 0,
        "tank_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    inserted = supabase.table("stations").insert(row).execute().data
    return _serialize_station(inserted[0])


@router.put("/{station_id}")
def update_station(
    station_id: str,
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "SUPER_ADMIN")),
):
    existing_rows = supabase.table("stations").select("*").eq("id", station_id).limit(1).execute().data or []
    if not existing_rows:
        raise HTTPException(status_code=404, detail=f'Station with ID "{station_id}" not found.')
    current = existing_rows[0]

    code = str(body.get("code") or current["code"]).strip().upper()
    conflict = (
        supabase.table("stations")
        .select("id")
        .ilike("code", code)
        .neq("id", station_id)
        .execute()
        .data
        or []
    )
    if conflict:
        raise HTTPException(status_code=409, detail=f'Station code "{code}" is already used by another station.')

    now = datetime.now(timezone.utc).isoformat()
    updates = {
        "name": str(body.get("name") or current["name"]).strip(),
        "code": code,
        "address": str(body.get("address") or current["address"]).strip(),
        "city": str(body.get("city") or current["city"]).strip(),
        "state": str(body.get("state") or current["state"]).strip(),
        "postal_code": str(body.get("postalCode") or current["postal_code"]).strip(),
        "phone": str(body.get("phone") or current["phone"]).strip(),
        "email": str(body.get("email") or "").strip() or None,
        "operating_status": body.get("operatingStatus") or current.get("operating_status", "Open"),
        "status": body.get("status") or current.get("status", "Active"),
        "updated_at": now,
    }
    updated = supabase.table("stations").update(updates).eq("id", station_id).execute().data
    counts = _compute_equipment_counts()
    return _serialize_station(updated[0], counts)


@router.patch("/{station_id}/status")
def update_station_status(
    station_id: str,
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "SUPER_ADMIN")),
):
    existing_rows = supabase.table("stations").select("*").eq("id", station_id).limit(1).execute().data or []
    if not existing_rows:
        raise HTTPException(status_code=404, detail=f'Station with ID "{station_id}" not found.')

    new_status = str(body.get("status") or "Active")
    now = datetime.now(timezone.utc).isoformat()
    updates = {
        "status": new_status,
        "operating_status": "Closed" if new_status == "Inactive" else "Open",
        "updated_at": now,
    }
    updated = supabase.table("stations").update(updates).eq("id", station_id).execute().data
    counts = _compute_equipment_counts()
    return _serialize_station(updated[0], counts)
