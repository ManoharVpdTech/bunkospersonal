from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from auth_utils import get_current_user, require_roles
from database import supabase
from routers.reconciliations import refresh_draft_reconciliation_expected

router = APIRouter(prefix="/lubricants", tags=["lubricants"])

LUBRICANT_CATEGORIES = [
    "Engine Oils",
    "Gear & Transmission Fluids",
    "Coolants & Brake Fluids",
    "Grease",
    "Emission & Maintenance Fluids",
]


def _serialize_catalog_item(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["name"],
        "category": row["category"],
        "subCategory": row["sub_category"],
        "gradeOrVariant": row["grade_or_variant"],
        "baseType": row.get("base_type"),
        "vehicleApplication": row["vehicle_application"],
        "packOptions": row.get("pack_options") or [],
        "defaultPackId": row["default_pack_id"],
    }


def _serialize_sale_entry(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "stationId": row["station_id"],
        "shiftId": row["shift_id"],
        "shiftCode": row["shift_code"],
        "saleDate": row["sale_date"],
        "attendantId": row["attendant_id"],
        "attendantName": row["attendant_name"],
        "productId": row["product_id"],
        "productName": row["product_name"],
        "category": row["category"],
        "subCategory": row["sub_category"],
        "gradeOrVariant": row["grade_or_variant"],
        "packOptionId": row["pack_option_id"],
        "packLabel": row["pack_label"],
        "unitKind": row["unit_kind"],
        "unitLabel": row["unit_label"],
        "openingQty": float(row.get("opening_qty") or 0),
        "closingQty": float(row.get("closing_qty") or 0),
        "soldQty": float(row.get("sold_qty") or 0),
        "basePerUnit": float(row.get("base_per_unit") or 0),
        "baseUnit": row["base_unit"],
        "totalBaseQuantity": float(row.get("total_base_quantity") or 0),
        "unitRate": float(row.get("unit_rate") or 0),
        "totalAmount": float(row.get("total_amount") or 0),
        "notes": row.get("notes"),
        "status": row.get("status") or "Draft",
        "createdAt": row.get("created_at"),
        "updatedAt": row.get("updated_at"),
        "submittedAt": row.get("submitted_at"),
        "verifiedAt": row.get("verified_at"),
        "verifiedBy": row.get("verified_by"),
        "managerNotes": row.get("manager_notes"),
    }


def _build_pack_option(body: Dict[str, Any], pack_id: str = "pack-custom") -> Dict[str, Any]:
    net_qty = max(0.01, float(body.get("netQuantity") or 1))
    net_unit = str(body.get("netUnit") or "ml")
    is_weight = net_unit in {"g", "kg"}
    base_unit = "g" if is_weight else "ml"
    base_qty = net_qty * 1000 if net_unit in {"L", "kg"} else net_qty
    unit_kind = str(body.get("unitKind") or "bottles")
    unit_label = str(body.get("unitLabel") or unit_kind).strip() or unit_kind
    pack_label = str(body.get("packLabel") or f"{net_qty}{net_unit}").strip() or f"{net_qty}{net_unit}"
    return {
        "id": pack_id,
        "label": pack_label,
        "unitKind": unit_kind,
        "unitLabel": unit_label,
        "netQuantity": net_qty,
        "netUnit": net_unit,
        "baseQuantity": base_qty,
        "baseUnit": base_unit,
        "defaultRate": max(0.0, float(body.get("defaultRate") or 0)),
    }


@router.get("/catalog")
def get_catalog(_user: Dict[str, Any] = Depends(get_current_user)):
    rows = supabase.table("lubricant_catalog").select("*").order("created_at", desc=True).execute().data or []
    return [_serialize_catalog_item(r) for r in rows]


@router.post("/catalog", status_code=status.HTTP_201_CREATED)
def add_catalog_product(
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    name = str(body.get("name") or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Lubricant name is required.")

    existing = supabase.table("lubricant_catalog").select("id").ilike("name", name).execute().data or []
    if existing:
        raise HTTPException(status_code=409, detail=f'"{name}" is already in the Bunk Lubricant Catalog.')

    now_iso = datetime.now(timezone.utc).isoformat()
    ts = int(datetime.now(timezone.utc).timestamp() * 1000)
    pack_options = body.get("packOptions")
    if not pack_options:
        pack_options = [_build_pack_option(body, f"pack-{ts}")]

    category = str(body.get("category") or "Engine Oils")
    row = {
        "id": f"lub-custom-{ts}",
        "name": name,
        "category": category,
        "sub_category": str(body.get("subCategory") or category).strip() or category,
        "grade_or_variant": str(body.get("gradeOrVariant") or "Standard").strip() or "Standard",
        "base_type": body.get("baseType"),
        "vehicle_application": str(body.get("vehicleApplication") or "All Compatible Vehicles").strip() or "All Compatible Vehicles",
        "pack_options": pack_options,
        "default_pack_id": pack_options[0]["id"],
        "created_at": now_iso,
        "updated_at": now_iso,
    }
    inserted = supabase.table("lubricant_catalog").insert(row).execute().data
    return _serialize_catalog_item(inserted[0])


@router.put("/catalog/{product_id}")
def update_catalog_product(
    product_id: str,
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    rows = supabase.table("lubricant_catalog").select("*").eq("id", product_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Lubricant product not found in catalog.")
    existing = rows[0]

    name = str(body.get("name") or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Lubricant name is required.")

    conflict = (
        supabase.table("lubricant_catalog")
        .select("id")
        .ilike("name", name)
        .neq("id", product_id)
        .execute()
        .data
        or []
    )
    if conflict:
        raise HTTPException(status_code=409, detail=f'"{name}" is already in the Bunk Lubricant Catalog.')

    existing_packs = existing.get("pack_options") or []
    if body.get("packOptions"):
        updated_packs = body["packOptions"]
    else:
        primary_pack_id = (existing_packs[0]["id"] if existing_packs else existing.get("default_pack_id")) or "pack-primary"
        updated_packs = [_build_pack_option(body, primary_pack_id), *existing_packs[1:]]

    now_iso = datetime.now(timezone.utc).isoformat()
    updates = {
        "name": name,
        "category": str(body.get("category") or existing["category"]),
        "sub_category": str(body.get("subCategory") or existing["sub_category"]).strip() or existing["sub_category"],
        "grade_or_variant": str(body.get("gradeOrVariant") or existing["grade_or_variant"]).strip() or existing["grade_or_variant"],
        "vehicle_application": str(body.get("vehicleApplication") or existing["vehicle_application"]).strip() or existing["vehicle_application"],
        "pack_options": updated_packs,
        "default_pack_id": updated_packs[0]["id"] if updated_packs else existing["default_pack_id"],
        "updated_at": now_iso,
    }
    updated = supabase.table("lubricant_catalog").update(updates).eq("id", product_id).execute().data
    return _serialize_catalog_item(updated[0])


@router.delete("/catalog/{product_id}")
def delete_catalog_product(
    product_id: str,
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    supabase.table("lubricant_catalog").delete().eq("id", product_id).execute()
    return {"success": True}


def _query_entries(
    stationId: Optional[str] = None,
    category: Optional[str] = None,
    status_filter: Optional[str] = None,
    saleDate: Optional[str] = None,
    shiftId: Optional[str] = None,
    attendantId: Optional[str] = None,
    search: Optional[str] = None,
) -> List[Dict[str, Any]]:
    query = supabase.table("lubricant_sales").select("*")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    if category and category != "ALL":
        query = query.eq("category", category)
    if status_filter and status_filter != "ALL":
        query = query.eq("status", status_filter)
    if saleDate and saleDate.strip():
        query = query.eq("sale_date", saleDate.strip())
    if shiftId and shiftId != "ALL":
        query = query.eq("shift_id", shiftId)
    if attendantId and attendantId != "ALL":
        query = query.eq("attendant_id", attendantId)

    rows = query.order("updated_at", desc=True).execute().data or []
    items = [_serialize_sale_entry(r) for r in rows]

    if search and search.strip():
        q = search.strip().lower()
        items = [
            it
            for it in items
            if q in it["productName"].lower()
            or q in it["category"].lower()
            or q in it["subCategory"].lower()
            or q in it["gradeOrVariant"].lower()
            or q in it["packLabel"].lower()
            or q in it["attendantName"].lower()
            or q in it["shiftCode"].lower()
            or q in (it.get("notes") or "").lower()
        ]
    return items


@router.get("/entries")
def get_entries(
    stationId: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    saleDate: Optional[str] = Query(default=None),
    shiftId: Optional[str] = Query(default=None),
    attendantId: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    return _query_entries(stationId, category, status_filter, saleDate, shiftId, attendantId, search)


@router.get("/summary")
def get_summary(
    stationId: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    saleDate: Optional[str] = Query(default=None),
    shiftId: Optional[str] = Query(default=None),
    attendantId: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    items = _query_entries(stationId, category, status_filter, saleDate, shiftId, attendantId, search)
    category_totals = {cat: {"units": 0.0, "revenue": 0.0} for cat in LUBRICANT_CATEGORIES}

    total_opening = 0.0
    total_closing = 0.0
    total_sold = 0.0
    total_liquid_ml = 0.0
    total_grease_g = 0.0
    total_packets = 0.0
    total_revenue = 0.0
    pending = 0
    verified = 0
    returned = 0
    draft = 0

    for item in items:
        total_opening += item["openingQty"]
        total_closing += item["closingQty"]
        total_sold += item["soldQty"]
        if item["baseUnit"] == "ml":
            total_liquid_ml += item["totalBaseQuantity"]
        else:
            total_grease_g += item["totalBaseQuantity"]
        if item["unitKind"] == "packets":
            total_packets += item["soldQty"]
        total_revenue += item["totalAmount"]

        st = item["status"]
        if st == "Submitted":
            pending += 1
        elif st == "Verified":
            verified += 1
        elif st == "Returned":
            returned += 1
        elif st == "Draft":
            draft += 1

        if item["category"] in category_totals:
            category_totals[item["category"]]["units"] += item["soldQty"]
            category_totals[item["category"]]["revenue"] += item["totalAmount"]

    return {
        "totalEntries": len(items),
        "totalOpeningQty": total_opening,
        "totalClosingQty": total_closing,
        "totalSoldQty": total_sold,
        "totalLiquidMl": total_liquid_ml,
        "totalGreaseGrams": total_grease_g,
        "totalPacketsSold": total_packets,
        "totalRevenue": round(total_revenue, 2),
        "pendingVerificationCount": pending,
        "verifiedCount": verified,
        "returnedCount": returned,
        "draftCount": draft,
        "categoryTotals": category_totals,
    }


@router.post("/entries/batch")
def save_or_update_batch(
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(get_current_user),
):
    inputs = body.get("entries") or []
    submit_to_manager = bool(body.get("submitToManager", False))

    catalog_rows = supabase.table("lubricant_catalog").select("*").execute().data or []
    catalog_map = {r["id"]: r for r in catalog_rows}

    for inp in inputs:
        pid = inp.get("productId")
        product = catalog_map.get(pid)
        pname = product["name"] if product else (inp.get("productName") or pid)
        try:
            opening_qty = float(inp["openingQty"])
            closing_qty = float(inp["closingQty"])
        except (KeyError, TypeError, ValueError) as exc:
            raise HTTPException(status_code=400, detail=f"Opening and Closing counts must be valid numbers for {pname}.") from exc
        if opening_qty < 0 or closing_qty < 0:
            raise HTTPException(status_code=400, detail=f"Opening and Closing stock cannot be negative for {pname}.")
        if closing_qty > opening_qty:
            raise HTTPException(
                status_code=400,
                detail=f"Closing stock ({closing_qty}) cannot be greater than Opening stock ({opening_qty}) for {pname}.",
            )

    now_iso = datetime.now(timezone.utc).isoformat()
    saved: List[Dict[str, Any]] = []
    touched_shifts: Dict[str, str] = {}

    for inp in inputs:
        opening_qty = max(0.0, float(inp.get("openingQty") or 0))
        closing_qty = max(0.0, float(inp.get("closingQty") or 0))
        if opening_qty <= 0 and closing_qty <= 0:
            continue

        sold_qty = opening_qty - closing_qty
        pid = inp.get("productId")
        product = catalog_map.get(pid)
        if not product and not inp.get("productName"):
            continue

        packs = (product.get("pack_options") if product else None) or []
        pack = next((pk for pk in packs if pk["id"] == inp.get("packOptionId")), packs[0] if packs else None)
        if not pack:
            pack = {
                "id": inp.get("packOptionId") or "pack-1l",
                "label": inp.get("packLabel") or "Standard Pack",
                "unitKind": inp.get("unitKind") or "bottles",
                "unitLabel": inp.get("unitLabel") or "Bottles",
                "baseQuantity": float(inp.get("basePerUnit") or 1000),
                "baseUnit": inp.get("baseUnit") or "ml",
                "defaultRate": float(inp.get("unitRate") or 0),
            }

        unit_rate = max(0.0, float(inp["unitRate"])) if inp.get("unitRate") is not None else float(pack.get("defaultRate") or 0)
        base_per_unit = float(pack.get("baseQuantity") or 1000)
        total_base_qty = sold_qty * base_per_unit
        total_amount = round(sold_qty * unit_rate, 2)
        target_status = "Submitted" if submit_to_manager else (inp.get("status") or "Draft")

        existing_query = (
            supabase.table("lubricant_sales")
            .select("*")
            .eq("station_id", inp["stationId"])
            .eq("product_id", pid)
            .eq("pack_option_id", pack["id"])
        )
        if inp.get("shiftId"):
            existing_query = existing_query.eq("shift_id", inp["shiftId"])
        else:
            existing_query = existing_query.eq("sale_date", inp["saleDate"])

        existing_rows = existing_query.limit(1).execute().data or []

        if existing_rows:
            existing = existing_rows[0]
            updates = {
                "shift_id": inp.get("shiftId") or existing.get("shift_id"),
                "shift_code": inp.get("shiftCode") or existing.get("shift_code"),
                "sale_date": inp.get("saleDate") or existing.get("sale_date"),
                "attendant_id": inp["attendantId"],
                "attendant_name": inp["attendantName"],
                "pack_label": pack["label"],
                "unit_kind": pack["unitKind"],
                "unit_label": pack["unitLabel"],
                "opening_qty": opening_qty,
                "closing_qty": closing_qty,
                "sold_qty": sold_qty,
                "base_per_unit": base_per_unit,
                "base_unit": pack["baseUnit"],
                "total_base_quantity": total_base_qty,
                "unit_rate": unit_rate,
                "total_amount": total_amount,
                "notes": inp.get("notes") if inp.get("notes") is not None else existing.get("notes"),
                "status": target_status,
                "updated_at": now_iso,
                "submitted_at": now_iso if submit_to_manager else existing.get("submitted_at"),
            }
            updated = supabase.table("lubricant_sales").update(updates).eq("id", existing["id"]).execute().data
            saved.append(_serialize_sale_entry(updated[0]))
        else:
            ts = int(datetime.now(timezone.utc).timestamp() * 1000)
            new_row = {
                "id": f"lub-sale-{ts}-{len(saved)}",
                "station_id": inp["stationId"],
                "shift_id": inp["shiftId"],
                "shift_code": inp["shiftCode"],
                "sale_date": inp["saleDate"],
                "attendant_id": inp["attendantId"],
                "attendant_name": inp["attendantName"],
                "product_id": pid,
                "product_name": product["name"] if product else inp.get("productName", pid),
                "category": product["category"] if product else inp.get("category", "Engine Oils"),
                "sub_category": product["sub_category"] if product else inp.get("subCategory", "General"),
                "grade_or_variant": product["grade_or_variant"] if product else inp.get("gradeOrVariant", "Standard"),
                "pack_option_id": pack["id"],
                "pack_label": pack["label"],
                "unit_kind": pack["unitKind"],
                "unit_label": pack["unitLabel"],
                "opening_qty": opening_qty,
                "closing_qty": closing_qty,
                "sold_qty": sold_qty,
                "base_per_unit": base_per_unit,
                "base_unit": pack["baseUnit"],
                "total_base_quantity": total_base_qty,
                "unit_rate": unit_rate,
                "total_amount": total_amount,
                "notes": inp.get("notes"),
                "status": target_status,
                "created_at": now_iso,
                "updated_at": now_iso,
                "submitted_at": now_iso if submit_to_manager else None,
            }
            inserted = supabase.table("lubricant_sales").insert(new_row).execute().data
            saved.append(_serialize_sale_entry(inserted[0]))

        if inp.get("shiftId"):
            touched_shifts[inp["shiftId"]] = inp["stationId"]

    for sid_val, st_val in touched_shifts.items():
        refresh_draft_reconciliation_expected(sid_val, st_val)

    return saved


@router.delete("/entries/{entry_id}")
def delete_entry(
    entry_id: str,
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("lubricant_sales").select("shift_id, station_id").eq("id", entry_id).limit(1).execute().data or []
    supabase.table("lubricant_sales").delete().eq("id", entry_id).execute()
    if rows and rows[0].get("shift_id"):
        refresh_draft_reconciliation_expected(rows[0]["shift_id"], rows[0].get("station_id"))
    return {"success": True}


@router.patch("/entries/{entry_id}/verify")
def verify_entry(
    entry_id: str,
    body: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    rows = supabase.table("lubricant_sales").select("*").eq("id", entry_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Lubricant sale entry not found.")

    now_iso = datetime.now(timezone.utc).isoformat()
    updates = {
        "status": "Verified",
        "verified_at": now_iso,
        "verified_by": body.get("verifiedBy") or current_user.get("full_name") or current_user["id"],
        "manager_notes": body.get("managerNotes") or rows[0].get("manager_notes"),
        "updated_at": now_iso,
    }
    updated = supabase.table("lubricant_sales").update(updates).eq("id", entry_id).execute().data
    return _serialize_sale_entry(updated[0])


@router.patch("/entries/{entry_id}/return")
def return_entry(
    entry_id: str,
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    rows = supabase.table("lubricant_sales").select("id").eq("id", entry_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Lubricant sale entry not found.")

    now_iso = datetime.now(timezone.utc).isoformat()
    updates = {
        "status": "Returned",
        "manager_notes": body.get("managerNotes") or "Returned for correction.",
        "updated_at": now_iso,
    }
    updated = supabase.table("lubricant_sales").update(updates).eq("id", entry_id).execute().data
    return _serialize_sale_entry(updated[0])


@router.post("/entries/verify-all")
def verify_all_submitted(
    body: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    station_id = body.get("stationId")
    if not station_id:
        raise HTTPException(status_code=400, detail="stationId is required.")

    submitted = (
        supabase.table("lubricant_sales")
        .select("id")
        .eq("station_id", station_id)
        .eq("status", "Submitted")
        .execute()
        .data
        or []
    )
    if not submitted:
        return {"verifiedCount": 0}

    now_iso = datetime.now(timezone.utc).isoformat()
    verified_by = body.get("verifiedBy") or current_user.get("full_name") or current_user["id"]
    for row in submitted:
        supabase.table("lubricant_sales").update(
            {
                "status": "Verified",
                "verified_at": now_iso,
                "verified_by": verified_by,
                "updated_at": now_iso,
            }
        ).eq("id", row["id"]).execute()

    return {"verifiedCount": len(submitted)}
