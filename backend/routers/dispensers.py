from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from auth_utils import get_current_user, require_roles
from database import supabase

router = APIRouter(prefix="/dispensers", tags=["dispensers"])


def _serialize_fuel_type(ft: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": ft["id"],
        "name": ft["name"],
        "code": ft["code"],
        "badgeVariant": ft.get("badgeVariant") or ft.get("badge_variant") or "petrol",
    }


def _serialize_nozzle(row: Dict[str, Any]) -> Dict[str, Any]:
    ft = row.get("fuel_type") or {}
    return {
        "id": row["id"],
        "stationId": row["station_id"],
        "dispenserId": row["dispenser_id"],
        "tankId": row.get("tank_id"),
        "nozzleNumber": row["nozzle_number"],
        "fuelType": _serialize_fuel_type(ft) if ft else None,
        "status": row.get("status") or "Active",
        "createdAt": row.get("created_at"),
        "updatedAt": row.get("updated_at"),
    }


def _validate_tank_for_nozzle(
    station_id: str,
    tank_id: Optional[str],
    fuel_type: Dict[str, Any],
) -> Optional[str]:
    clean = str(tank_id or "").strip()
    if not clean:
        return None
    rows = (
        supabase.table("tanks")
        .select("*")
        .eq("id", clean)
        .eq("station_id", station_id)
        .limit(1)
        .execute()
        .data
        or []
    )
    if not rows:
        raise HTTPException(status_code=404, detail=f'Tank "{clean}" not found at this station.')
    tank_ft = rows[0].get("fuel_type") or {}
    tank_code = str(tank_ft.get("code") or tank_ft.get("id") or "").upper()
    nz_code = str(fuel_type.get("code") or fuel_type.get("id") or "").upper()
    if tank_code and nz_code and tank_code != nz_code:
        raise HTTPException(
            status_code=400,
            detail=f'Fuel mismatch: Nozzle ({nz_code}) cannot connect to Tank {rows[0].get("tank_number")} ({tank_code}).',
        )
    return clean


def _serialize_dispenser(row: Dict[str, Any], nozzles: List[Dict[str, Any]]) -> Dict[str, Any]:
    serialized_nozzles = [_serialize_nozzle(n) for n in nozzles]
    return {
        "id": row["id"],
        "stationId": row["station_id"],
        "dispenserNumber": row["dispenser_number"],
        "name": row["name"],
        "makeModel": row.get("make_model"),
        "operatingStatus": row.get("operating_status") or "Open",
        "status": row.get("status") or "Active",
        "nozzleCount": len(serialized_nozzles),
        "nozzles": serialized_nozzles,
        "createdAt": row.get("created_at"),
        "updatedAt": row.get("updated_at"),
    }


def _resolve_fuel_type(fuel_type_id: str) -> Dict[str, Any]:
    rows = supabase.table("fuel_types").select("*").eq("id", fuel_type_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail=f'Fuel type with ID "{fuel_type_id}" not found.')
    return _serialize_fuel_type(rows[0])


def _sync_station_dispenser_counts(station_id: str) -> None:
    dispensers = supabase.table("dispensers").select("id").eq("station_id", station_id).execute().data or []
    nozzles = supabase.table("nozzles").select("id").eq("station_id", station_id).execute().data or []
    supabase.table("stations").update(
        {
            "dispenser_count": len(dispensers),
            "nozzle_count": len(nozzles),
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
    ).eq("id", station_id).execute()


def _load_nozzles_by_dispenser(station_id: Optional[str] = None) -> Dict[str, List[Dict[str, Any]]]:
    query = supabase.table("nozzles").select("*")
    if station_id and station_id != "ALL":
        query = query.eq("station_id", station_id)
    rows = query.order("nozzle_number").execute().data or []
    grouped: Dict[str, List[Dict[str, Any]]] = {}
    for row in rows:
        grouped.setdefault(row["dispenser_id"], []).append(row)
    return grouped


@router.get("/fuel-types")
def get_available_fuel_types(_user: Dict[str, Any] = Depends(get_current_user)):
    rows = supabase.table("fuel_types").select("*").order("id").execute().data or []
    return [_serialize_fuel_type(r) for r in rows]


@router.get("")
def get_dispensers(
    stationId: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    fuelTypeId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("dispensers").select("*")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    if status_filter and status_filter != "ALL":
        query = query.eq("status", status_filter)

    rows = query.order("dispenser_number").execute().data or []
    nozzles_map = _load_nozzles_by_dispenser(stationId)
    items = [_serialize_dispenser(r, nozzles_map.get(r["id"], [])) for r in rows]

    if fuelTypeId and fuelTypeId != "ALL":
        items = [
            d
            for d in items
            if any((nz.get("fuelType") or {}).get("id") == fuelTypeId for nz in d["nozzles"])
        ]

    if search and search.strip():
        q = search.strip().lower()
        items = [
            d
            for d in items
            if q in d["dispenserNumber"].lower()
            or q in d["name"].lower()
            or any(q in nz["nozzleNumber"].lower() for nz in d["nozzles"])
        ]

    return items


@router.get("/summary")
def get_dispenser_summary(
    stationId: str = Query(...),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    dispensers = supabase.table("dispensers").select("*").eq("station_id", stationId).execute().data or []
    nozzles = supabase.table("nozzles").select("*").eq("station_id", stationId).execute().data or []
    return {
        "totalDispensers": len(dispensers),
        "activeDispensers": sum(1 for d in dispensers if d.get("status") == "Active"),
        "inactiveDispensers": sum(1 for d in dispensers if d.get("status") == "Inactive"),
        "totalNozzles": len(nozzles),
        "activeNozzles": sum(1 for n in nozzles if n.get("status") == "Active"),
        "inactiveNozzles": sum(1 for n in nozzles if n.get("status") == "Inactive"),
    }


@router.get("/{dispenser_id}")
def get_dispenser_by_id(
    dispenser_id: str,
    stationId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("dispensers").select("*").eq("id", dispenser_id)
    if stationId:
        query = query.eq("station_id", stationId)
    rows = query.limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Dispenser not found")

    nozzles = (
        supabase.table("nozzles")
        .select("*")
        .eq("dispenser_id", dispenser_id)
        .order("nozzle_number")
        .execute()
        .data
        or []
    )
    return _serialize_dispenser(rows[0], nozzles)


@router.post("", status_code=status.HTTP_201_CREATED)
def create_dispenser(
    body: Dict[str, Any],
    stationId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    station_id = body.get("stationId") or stationId
    if not station_id:
        raise HTTPException(status_code=400, detail="stationId is required.")

    dispenser_number = str(body.get("dispenserNumber") or "").strip().upper()
    name = str(body.get("name") or "").strip()
    if not dispenser_number or not name:
        raise HTTPException(status_code=400, detail="Dispenser number and name are required.")

    existing = (
        supabase.table("dispensers")
        .select("id")
        .eq("station_id", station_id)
        .ilike("dispenser_number", dispenser_number)
        .execute()
        .data
        or []
    )
    if existing:
        raise HTTPException(
            status_code=409,
            detail=f'Dispenser identifier "{dispenser_number}" already exists at this station.',
        )

    now = datetime.now(timezone.utc).isoformat()
    station_dispensers = supabase.table("dispensers").select("id").eq("station_id", station_id).execute().data or []
    new_id = f"dsp-{station_id.replace('stn-', '')}-{str(len(station_dispensers) + 1).zfill(2)}-{int(datetime.now(timezone.utc).timestamp()) % 1000}"

    row = {
        "id": new_id,
        "station_id": station_id,
        "dispenser_number": dispenser_number,
        "name": name,
        "make_model": str(body.get("makeModel") or "").strip() or None,
        "operating_status": body.get("operatingStatus") or "Open",
        "status": body.get("status") or "Active",
        "created_at": now,
        "updated_at": now,
    }
    inserted = supabase.table("dispensers").insert(row).execute().data
    _sync_station_dispenser_counts(station_id)
    return _serialize_dispenser(inserted[0], [])


@router.put("/{dispenser_id}")
def update_dispenser(
    dispenser_id: str,
    body: Dict[str, Any],
    stationId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    query = supabase.table("dispensers").select("*").eq("id", dispenser_id)
    if stationId or body.get("stationId"):
        query = query.eq("station_id", body.get("stationId") or stationId)
    rows = query.limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail=f'Dispenser with ID "{dispenser_id}" not found.')
    current = rows[0]
    station_id = current["station_id"]

    dispenser_number = str(body.get("dispenserNumber") or current["dispenser_number"]).strip().upper()
    conflict = (
        supabase.table("dispensers")
        .select("id")
        .eq("station_id", station_id)
        .ilike("dispenser_number", dispenser_number)
        .neq("id", dispenser_id)
        .execute()
        .data
        or []
    )
    if conflict:
        raise HTTPException(
            status_code=409,
            detail=f'Dispenser identifier "{dispenser_number}" is already used by another dispenser.',
        )

    now = datetime.now(timezone.utc).isoformat()
    updates = {
        "dispenser_number": dispenser_number,
        "name": str(body.get("name") or current["name"]).strip(),
        "make_model": str(body.get("makeModel") or "").strip() or None,
        "operating_status": body.get("operatingStatus") or current.get("operating_status", "Open"),
        "status": body.get("status") or current.get("status", "Active"),
        "updated_at": now,
    }
    updated = supabase.table("dispensers").update(updates).eq("id", dispenser_id).execute().data
    nozzles = (
        supabase.table("nozzles")
        .select("*")
        .eq("dispenser_id", dispenser_id)
        .order("nozzle_number")
        .execute()
        .data
        or []
    )
    return _serialize_dispenser(updated[0], nozzles)


@router.patch("/{dispenser_id}/status")
def update_dispenser_status(
    dispenser_id: str,
    body: Dict[str, Any],
    stationId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    query = supabase.table("dispensers").select("*").eq("id", dispenser_id)
    if stationId:
        query = query.eq("station_id", stationId)
    rows = query.limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail=f'Dispenser with ID "{dispenser_id}" not found.')

    new_status = str(body.get("status") or "Active")
    now = datetime.now(timezone.utc).isoformat()
    updates = {
        "status": new_status,
        "operating_status": "Closed" if new_status == "Inactive" else "Open",
        "updated_at": now,
    }
    updated = supabase.table("dispensers").update(updates).eq("id", dispenser_id).execute().data
    nozzles = (
        supabase.table("nozzles")
        .select("*")
        .eq("dispenser_id", dispenser_id)
        .order("nozzle_number")
        .execute()
        .data
        or []
    )
    return _serialize_dispenser(updated[0], nozzles)


@router.post("/{dispenser_id}/nozzles", status_code=status.HTTP_201_CREATED)
def add_nozzle(
    dispenser_id: str,
    body: Dict[str, Any],
    stationId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    disp_query = supabase.table("dispensers").select("*").eq("id", dispenser_id)
    if stationId or body.get("stationId"):
        disp_query = disp_query.eq("station_id", body.get("stationId") or stationId)
    disp_rows = disp_query.limit(1).execute().data or []
    if not disp_rows:
        raise HTTPException(status_code=404, detail=f'Dispenser with ID "{dispenser_id}" not found.')
    dispenser = disp_rows[0]
    station_id = dispenser["station_id"]

    nozzle_number = str(body.get("nozzleNumber") or "").strip().upper()
    fuel_type_id = str(body.get("fuelTypeId") or "")
    if not nozzle_number:
        raise HTTPException(status_code=400, detail="Nozzle number is required.")

    duplicate = (
        supabase.table("nozzles")
        .select("id")
        .eq("dispenser_id", dispenser_id)
        .ilike("nozzle_number", nozzle_number)
        .execute()
        .data
        or []
    )
    if duplicate:
        raise HTTPException(
            status_code=409,
            detail=f'Nozzle "{nozzle_number}" already exists on Dispenser {dispenser["dispenser_number"]}.',
        )

    fuel_type = _resolve_fuel_type(fuel_type_id)
    resolved_tank_id = _validate_tank_for_nozzle(station_id, body.get("tankId"), fuel_type)
    existing_nozzles = supabase.table("nozzles").select("id").eq("dispenser_id", dispenser_id).execute().data or []
    now = datetime.now(timezone.utc).isoformat()
    new_id = f"nz-{dispenser_id.replace('dsp-', '')}-{str(len(existing_nozzles) + 1).zfill(2)}-{int(datetime.now(timezone.utc).timestamp()) % 1000}"

    row = {
        "id": new_id,
        "station_id": station_id,
        "dispenser_id": dispenser_id,
        "tank_id": resolved_tank_id,
        "nozzle_number": nozzle_number,
        "fuel_type": fuel_type,
        "status": body.get("status") or "Active",
        "created_at": now,
        "updated_at": now,
    }
    inserted = supabase.table("nozzles").insert(row).execute().data
    supabase.table("dispensers").update({"updated_at": now}).eq("id", dispenser_id).execute()
    _sync_station_dispenser_counts(station_id)
    return _serialize_nozzle(inserted[0])


@router.put("/{dispenser_id}/nozzles/{nozzle_id}")
def update_nozzle(
    dispenser_id: str,
    nozzle_id: str,
    body: Dict[str, Any],
    stationId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    nz_query = supabase.table("nozzles").select("*").eq("id", nozzle_id).eq("dispenser_id", dispenser_id)
    if stationId or body.get("stationId"):
        nz_query = nz_query.eq("station_id", body.get("stationId") or stationId)
    nz_rows = nz_query.limit(1).execute().data or []
    if not nz_rows:
        raise HTTPException(status_code=404, detail=f'Nozzle with ID "{nozzle_id}" not found on this dispenser.')
    current = nz_rows[0]

    nozzle_number = str(body.get("nozzleNumber") or current["nozzle_number"]).strip().upper()
    duplicate = (
        supabase.table("nozzles")
        .select("id")
        .eq("dispenser_id", dispenser_id)
        .ilike("nozzle_number", nozzle_number)
        .neq("id", nozzle_id)
        .execute()
        .data
        or []
    )
    if duplicate:
        raise HTTPException(
            status_code=409,
            detail=f'Nozzle "{nozzle_number}" already exists on this dispenser.',
        )

    fuel_type_id = body.get("fuelTypeId")
    fuel_type = _resolve_fuel_type(fuel_type_id) if fuel_type_id else current["fuel_type"]
    raw_tank_id = body["tankId"] if "tankId" in body else current.get("tank_id")
    resolved_tank_id = _validate_tank_for_nozzle(current["station_id"], raw_tank_id, fuel_type)
    now = datetime.now(timezone.utc).isoformat()

    updates = {
        "nozzle_number": nozzle_number,
        "fuel_type": fuel_type,
        "tank_id": resolved_tank_id,
        "status": body.get("status") or current.get("status", "Active"),
        "updated_at": now,
    }
    updated = supabase.table("nozzles").update(updates).eq("id", nozzle_id).execute().data
    supabase.table("dispensers").update({"updated_at": now}).eq("id", dispenser_id).execute()
    return _serialize_nozzle(updated[0])


@router.patch("/{dispenser_id}/nozzles/{nozzle_id}/status")
def update_nozzle_status(
    dispenser_id: str,
    nozzle_id: str,
    body: Dict[str, Any],
    stationId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    nz_query = supabase.table("nozzles").select("id").eq("id", nozzle_id).eq("dispenser_id", dispenser_id)
    if stationId:
        nz_query = nz_query.eq("station_id", stationId)
    nz_rows = nz_query.limit(1).execute().data or []
    if not nz_rows:
        raise HTTPException(status_code=404, detail="Nozzle not found.")

    new_status = str(body.get("status") or "Active")
    now = datetime.now(timezone.utc).isoformat()
    updated = (
        supabase.table("nozzles")
        .update({"status": new_status, "updated_at": now})
        .eq("id", nozzle_id)
        .execute()
        .data
    )
    supabase.table("dispensers").update({"updated_at": now}).eq("id", dispenser_id).execute()
    return _serialize_nozzle(updated[0])
