from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from auth_utils import get_current_user, require_roles
from database import supabase
from stock_sync import apply_receipt_to_inventory

router = APIRouter(prefix="/fuel-receipts", tags=["fuel-receipts"])


def _serialize_receipt(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "stationId": row["station_id"],
        "supplierId": row["supplier_id"],
        "supplierName": row["supplier_name"],
        "supplierCode": row["supplier_code"],
        "deliveryNumber": row["delivery_number"],
        "tankerNumber": row["tanker_number"],
        "driverName": row.get("driver_name"),
        "deliveryDate": row.get("delivery_date"),
        "receivingTankId": row["receiving_tank_id"],
        "fuelType": row["fuel_type"],
        "expectedQuantity": float(row.get("expected_quantity") or 0),
        "receivedQuantity": float(row.get("received_quantity") or 0),
        "unit": row.get("unit") or "Litres",
        "variance": float(row.get("variance") or 0),
        "status": row.get("status") or "Draft",
        "receivedBy": row["received_by"],
        "verifiedBy": row.get("verified_by"),
        "verifiedAt": row.get("verified_at"),
        "returnedBy": row.get("returned_by"),
        "returnedAt": row.get("returned_at"),
        "returnReason": row.get("return_reason"),
        "discrepancyReason": row.get("discrepancy_reason"),
        "notes": row.get("notes"),
        "createdAt": row.get("created_at"),
        "updatedAt": row.get("updated_at"),
    }


@router.get("")
def get_receipts(
    stationId: Optional[str] = Query(default=None),
    supplierId: Optional[str] = Query(default=None),
    fuelTypeId: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    dateFrom: Optional[str] = Query(default=None),
    dateTo: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("fuel_receipts").select("*")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    if supplierId and supplierId != "ALL":
        query = query.eq("supplier_id", supplierId)
    if status_filter and status_filter != "ALL":
        query = query.eq("status", status_filter)

    rows = query.order("delivery_date", desc=True).execute().data or []
    items = [_serialize_receipt(r) for r in rows]

    if fuelTypeId and fuelTypeId != "ALL":
        items = [r for r in items if (r.get("fuelType") or {}).get("id") == fuelTypeId]
    if dateFrom:
        items = [r for r in items if (r.get("deliveryDate") or "") >= dateFrom]
    if dateTo:
        items = [r for r in items if (r.get("deliveryDate") or "") <= dateTo]
    if search and search.strip():
        tanks = supabase.table("tanks").select("id, tank_number, name").execute().data or []
        tank_map = {t["id"]: t for t in tanks}
        q = search.strip().lower()
        items = [
            r
            for r in items
            if q in r["deliveryNumber"].lower()
            or q in r["tankerNumber"].lower()
            or q in r["supplierName"].lower()
            or q in r["supplierCode"].lower()
            or q in ((r.get("fuelType") or {}).get("name") or "").lower()
            or q in ((r.get("fuelType") or {}).get("code") or "").lower()
            or q in (r.get("driverName") or "").lower()
            or q in (tank_map.get(r["receivingTankId"], {}).get("tank_number") or "").lower()
        ]
    return items


@router.get("/summary")
def get_receipt_summary(
    stationId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("fuel_receipts").select("status, received_quantity")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    rows = query.execute().data or []

    return {
        "totalDeliveries": len(rows),
        "totalFuelReceived": sum(
            float(r.get("received_quantity") or 0)
            for r in rows
            if r.get("status") not in {"Draft", "Returned"}
        ),
        "pendingVerification": sum(
            1 for r in rows if r.get("status") in {"Received", "Under Verification"}
        ),
        "discrepancyDeliveries": sum(1 for r in rows if r.get("status") == "Discrepancy"),
        "verifiedDeliveries": sum(1 for r in rows if r.get("status") == "Verified"),
    }


@router.get("/{receipt_id}")
def get_receipt_by_id(
    receipt_id: str,
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("fuel_receipts").select("*").eq("id", receipt_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Fuel receipt not found.")
    return _serialize_receipt(rows[0])


@router.post("", status_code=status.HTTP_201_CREATED)
def create_receipt(
    body: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    station_id = body.get("stationId")
    tank_id = body.get("receivingTankId")
    supplier_id = body.get("supplierId")
    expected_qty = float(body.get("expectedQuantity") or 0)
    received_qty = float(body.get("receivedQuantity") or 0)

    if expected_qty <= 0:
        raise HTTPException(status_code=400, detail="Expected quantity must be positive.")
    if received_qty < 0:
        raise HTTPException(status_code=400, detail="Received quantity cannot be negative.")

    tanks = supabase.table("tanks").select("*").eq("id", tank_id).limit(1).execute().data or []
    if not tanks:
        raise HTTPException(status_code=404, detail=f"Tank {tank_id} not found.")
    tank = tanks[0]
    if tank["station_id"] != station_id:
        raise HTTPException(status_code=400, detail=f"Tank {tank_id} does not belong to station {station_id}.")

    suppliers = supabase.table("suppliers").select("*").eq("id", supplier_id).limit(1).execute().data or []
    if not suppliers:
        raise HTTPException(status_code=404, detail=f"Supplier {supplier_id} not found.")
    supplier = suppliers[0]

    now_iso = datetime.now(timezone.utc).isoformat()
    ts = int(datetime.now(timezone.utc).timestamp() * 1000)
    row = {
        "id": f"fr-{str(ts)[-6:]}",
        "station_id": station_id,
        "supplier_id": supplier_id,
        "supplier_name": supplier["name"],
        "supplier_code": supplier["code"],
        "delivery_number": str(body.get("deliveryNumber") or "").strip(),
        "tanker_number": str(body.get("tankerNumber") or "").strip(),
        "driver_name": (body.get("driverName") or "").strip() or None,
        "delivery_date": body.get("deliveryDate") or now_iso,
        "receiving_tank_id": tank_id,
        "fuel_type": tank["fuel_type"],
        "expected_quantity": expected_qty,
        "received_quantity": received_qty,
        "unit": "Litres",
        "variance": received_qty - expected_qty,
        "status": "Received",
        "received_by": body.get("receivedBy") or current_user["id"],
        "notes": (body.get("notes") or "").strip() or None,
        "created_at": now_iso,
        "updated_at": now_iso,
    }
    inserted = supabase.table("fuel_receipts").insert(row).execute().data
    apply_receipt_to_inventory(inserted[0], row["received_by"])
    return _serialize_receipt(inserted[0])


@router.put("/{receipt_id}")
def update_receipt(
    receipt_id: str,
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("fuel_receipts").select("*").eq("id", receipt_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Fuel receipt not found.")
    receipt = rows[0]
    if receipt.get("status") not in {"Draft", "Received"}:
        raise HTTPException(status_code=400, detail=f'Cannot update receipt with status "{receipt.get("status")}".')

    expected_qty = float(body.get("expectedQuantity") if body.get("expectedQuantity") is not None else receipt["expected_quantity"])
    received_qty = float(body.get("receivedQuantity") if body.get("receivedQuantity") is not None else receipt["received_quantity"])

    now_iso = datetime.now(timezone.utc).isoformat()
    updates = {
        "delivery_number": body.get("deliveryNumber", receipt["delivery_number"]),
        "tanker_number": body.get("tankerNumber", receipt["tanker_number"]),
        "driver_name": body.get("driverName", receipt.get("driver_name")),
        "delivery_date": body.get("deliveryDate", receipt["delivery_date"]),
        "expected_quantity": expected_qty,
        "received_quantity": received_qty,
        "variance": received_qty - expected_qty,
        "notes": body.get("notes", receipt.get("notes")),
        "updated_at": now_iso,
    }
    updated = supabase.table("fuel_receipts").update(updates).eq("id", receipt_id).execute().data
    apply_receipt_to_inventory(updated[0], _user["id"])
    return _serialize_receipt(updated[0])


@router.patch("/{receipt_id}/submit")
def submit_receipt(
    receipt_id: str,
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("fuel_receipts").select("*").eq("id", receipt_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Fuel receipt not found.")
    receipt = rows[0]
    if receipt.get("status") not in {"Draft", "Received"}:
        raise HTTPException(status_code=400, detail=f'Cannot submit receipt with status "{receipt.get("status")}".')

    now_iso = datetime.now(timezone.utc).isoformat()
    updated = (
        supabase.table("fuel_receipts")
        .update({"status": "Under Verification", "updated_at": now_iso})
        .eq("id", receipt_id)
        .execute()
        .data[0]
    )
    return _serialize_receipt(updated)


@router.patch("/{receipt_id}/discrepancy")
def record_discrepancy(
    receipt_id: str,
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("fuel_receipts").select("*").eq("id", receipt_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Fuel receipt not found.")
    receipt = rows[0]
    if receipt.get("status") not in {"Received", "Under Verification"}:
        raise HTTPException(
            status_code=400,
            detail=f'Cannot record discrepancy for receipt with status "{receipt.get("status")}".',
        )

    reason = str(body.get("discrepancyReason") or "").strip()
    if not reason:
        raise HTTPException(status_code=400, detail="Discrepancy reason is required.")

    now_iso = datetime.now(timezone.utc).isoformat()
    updated = (
        supabase.table("fuel_receipts")
        .update(
            {
                "status": "Discrepancy",
                "discrepancy_reason": reason,
                "notes": (body.get("notes") or "").strip() or receipt.get("notes"),
                "updated_at": now_iso,
            }
        )
        .eq("id", receipt_id)
        .execute()
        .data[0]
    )
    return _serialize_receipt(updated)


@router.patch("/{receipt_id}/verify")
def verify_receipt(
    receipt_id: str,
    body: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    rows = supabase.table("fuel_receipts").select("*").eq("id", receipt_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Fuel receipt not found.")
    receipt = rows[0]
    if receipt.get("status") not in {"Received", "Under Verification", "Discrepancy"}:
        raise HTTPException(
            status_code=400,
            detail=f'Cannot {body.get("action")} receipt with status "{receipt.get("status")}".',
        )

    action = body.get("action")
    verified_by = body.get("verifiedBy") or current_user["id"]
    now_iso = datetime.now(timezone.utc).isoformat()

    if action == "verify":
        updated = (
            supabase.table("fuel_receipts")
            .update(
                {
                    "status": "Verified",
                    "verified_by": verified_by,
                    "verified_at": now_iso,
                    "updated_at": now_iso,
                }
            )
            .eq("id", receipt_id)
            .execute()
            .data[0]
        )

        # Credit receiving tank inventory & record movement ledger (idempotent)
        apply_receipt_to_inventory(updated, verified_by)
        return _serialize_receipt(updated)

    return_reason = str(body.get("returnReason") or "").strip()
    if not return_reason:
        raise HTTPException(status_code=400, detail="Return reason is mandatory.")

    updated = (
        supabase.table("fuel_receipts")
        .update(
            {
                "status": "Returned",
                "returned_by": verified_by,
                "returned_at": now_iso,
                "return_reason": return_reason,
                "updated_at": now_iso,
            }
        )
        .eq("id", receipt_id)
        .execute()
        .data[0]
    )
    apply_receipt_to_inventory(updated, verified_by)
    return _serialize_receipt(updated)
