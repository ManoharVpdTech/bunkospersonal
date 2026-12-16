from datetime import datetime, timezone
from typing import Any, Dict, Optional
import random

from fastapi import APIRouter, Depends, HTTPException, Query, status

from auth_utils import require_roles, resolve_dealer_id
from database import supabase

router = APIRouter(prefix="/credit", tags=["credit"])
_CREDIT_ROLES = ("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")


def _customer_query_for_user(customer_id: str, current_user: Dict[str, Any]):
    query = supabase.table("credit_customers").select("*").eq("id", customer_id)
    if current_user.get("role") != "SUPER_ADMIN":
        query = query.eq("dealer_id", resolve_dealer_id(None, current_user))
    return query


def _serialize_customer(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "dealerId": row.get("dealer_id") or "dealer-01",
        "customerCode": row["customer_code"],
        "customerName": row["customer_name"],
        "customerType": row.get("customer_type") or "BUSINESS",
        "contactPerson": row.get("contact_person"),
        "phone": row.get("phone"),
        "email": row.get("email"),
        "address": row.get("address"),
        "city": row.get("city"),
        "state": row.get("state"),
        "postalCode": row.get("postal_code"),
        "creditLimit": float(row.get("credit_limit") or 0),
        "currentOutstanding": float(row.get("current_outstanding") or 0),
        "availableCredit": float(row.get("available_credit") or 0),
        "status": row.get("status") or "ACTIVE",
        "createdAt": row.get("created_at"),
        "updatedAt": row.get("updated_at"),
    }


def _serialize_transaction(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "dealerId": row.get("dealer_id") or "dealer-01",
        "stationId": row.get("station_id"),
        "customerId": row["customer_id"],
        "transactionNumber": row["transaction_number"],
        "transactionDate": row.get("transaction_date"),
        "description": row.get("description"),
        "fuelType": row.get("fuel_type"),
        "quantity": float(row["quantity"]) if row.get("quantity") is not None else None,
        "unit": row.get("unit"),
        "amount": float(row.get("amount") or 0),
        "transactionType": row["transaction_type"],
        "referenceType": row.get("reference_type"),
        "referenceId": row.get("reference_id"),
        "createdBy": row["created_by"],
        "createdAt": row.get("created_at"),
    }


def _serialize_payment(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "dealerId": row.get("dealer_id") or "dealer-01",
        "customerId": row["customer_id"],
        "paymentNumber": row["payment_number"],
        "paymentDate": row.get("payment_date"),
        "amount": float(row.get("amount") or 0),
        "paymentMethod": row["payment_method"],
        "referenceNumber": row.get("reference_number"),
        "notes": row.get("notes"),
        "recordedBy": row["recorded_by"],
        "createdAt": row.get("created_at"),
    }


@router.get("/customers")
def get_customers(
    dealerId: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    customerType: Optional[str] = Query(default=None),
    hasOutstanding: Optional[bool] = Query(default=None),
    sortField: Optional[str] = Query(default=None),
    sortDirection: Optional[str] = Query(default="asc"),
    _user: Dict[str, Any] = Depends(require_roles(*_CREDIT_ROLES)),
):
    query = supabase.table("credit_customers").select("*")
    query = query.eq("dealer_id", resolve_dealer_id(dealerId, _user))
    if status_filter and status_filter != "ALL":
        query = query.eq("status", status_filter)
    if customerType and customerType != "ALL":
        query = query.eq("customer_type", customerType)

    rows = query.order("created_at", desc=True).execute().data or []
    items = [_serialize_customer(r) for r in rows]

    if hasOutstanding:
        items = [c for c in items if c["currentOutstanding"] > 0]
    if search and search.strip():
        q = search.strip().lower()
        items = [
            c
            for c in items
            if q in c["customerName"].lower()
            or q in c["customerCode"].lower()
            or q in (c.get("phone") or "").lower()
        ]
    if sortField:
        reverse = sortDirection == "desc"
        items.sort(key=lambda x: x.get(sortField) or "", reverse=reverse)
    return items


@router.get("/summary")
def get_summary_metrics(
    dealerId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(require_roles(*_CREDIT_ROLES)),
):
    query = supabase.table("credit_customers").select("*")
    query = query.eq("dealer_id", resolve_dealer_id(dealerId, _user))
    rows = query.execute().data or []

    total_limit = sum(float(r.get("credit_limit") or 0) for r in rows)
    total_outstanding = sum(float(r.get("current_outstanding") or 0) for r in rows)
    total_available = sum(float(r.get("available_credit") or 0) for r in rows)
    overdue = sum(float(r.get("current_outstanding") or 0) * 0.2 for r in rows if float(r.get("current_outstanding") or 0) > 0)
    return {
        "totalCustomers": len(rows),
        "totalCreditLimit": total_limit,
        "totalOutstanding": total_outstanding,
        "totalAvailableCredit": total_available,
        "overdueAmount": round(overdue, 2),
        "activeCustomers": sum(1 for r in rows if r.get("status") == "ACTIVE"),
        "suspendedCustomers": sum(1 for r in rows if r.get("status") == "SUSPENDED"),
    }


@router.get("/transactions")
def get_transactions(
    dealerId: Optional[str] = Query(default=None),
    customerId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(require_roles(*_CREDIT_ROLES)),
):
    query = supabase.table("credit_transactions").select("*")
    query = query.eq("dealer_id", resolve_dealer_id(dealerId, _user))
    if customerId:
        query = query.eq("customer_id", customerId)
    rows = query.order("transaction_date", desc=True).execute().data or []
    return [_serialize_transaction(r) for r in rows]


@router.get("/payments")
def get_payments(
    dealerId: Optional[str] = Query(default=None),
    customerId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(require_roles(*_CREDIT_ROLES)),
):
    query = supabase.table("credit_payments").select("*")
    query = query.eq("dealer_id", resolve_dealer_id(dealerId, _user))
    if customerId:
        query = query.eq("customer_id", customerId)
    rows = query.order("payment_date", desc=True).execute().data or []
    return [_serialize_payment(r) for r in rows]


@router.get("/customers/{customer_id}")
def get_customer_by_id(
    customer_id: str,
    _user: Dict[str, Any] = Depends(require_roles(*_CREDIT_ROLES)),
):
    rows = _customer_query_for_user(customer_id, _user).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Customer not found.")
    return _serialize_customer(rows[0])


@router.get("/customers/{customer_id}/aging")
def get_customer_aging(
    customer_id: str,
    _user: Dict[str, Any] = Depends(require_roles(*_CREDIT_ROLES)),
):
    rows = _customer_query_for_user(customer_id, _user).limit(1).execute().data or []
    if not rows or float(rows[0].get("current_outstanding") or 0) <= 0:
        return {"current": 0, "days1To30": 0, "days31To60": 0, "days61To90": 0, "over90": 0}
    out = float(rows[0]["current_outstanding"])
    return {
        "current": round(out * 0.4, 2),
        "days1To30": round(out * 0.3, 2),
        "days31To60": round(out * 0.2, 2),
        "days61To90": round(out * 0.1, 2),
        "over90": 0,
    }


@router.post("/customers", status_code=status.HTTP_201_CREATED)
def create_customer(
    body: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    dealer_id = resolve_dealer_id(body.get("dealerId"), current_user)
    code = str(body.get("customerCode") or "").strip().upper()
    name = str(body.get("customerName") or "").strip()
    if not code or not name:
        raise HTTPException(status_code=400, detail="Customer name and code are required.")

    existing = (
        supabase.table("credit_customers")
        .select("id")
        .eq("dealer_id", dealer_id)
        .ilike("customer_code", code)
        .execute()
        .data
        or []
    )
    if existing:
        raise HTTPException(status_code=409, detail=f"Customer Code {code} already exists.")

    limit_val = float(body.get("creditLimit") or 0)
    now_iso = datetime.now(timezone.utc).isoformat()
    ts = int(datetime.now(timezone.utc).timestamp() * 1000)
    row = {
        "id": f"cust-{ts}",
        "dealer_id": dealer_id,
        "customer_code": code,
        "customer_name": name,
        "customer_type": body.get("customerType") or "BUSINESS",
        "contact_person": body.get("contactPerson"),
        "phone": body.get("phone"),
        "email": body.get("email"),
        "address": body.get("address"),
        "city": body.get("city"),
        "state": body.get("state"),
        "postal_code": body.get("postalCode"),
        "credit_limit": limit_val,
        "current_outstanding": 0,
        "available_credit": limit_val,
        "status": "ACTIVE",
        "created_at": now_iso,
        "updated_at": now_iso,
    }
    inserted = supabase.table("credit_customers").insert(row).execute().data
    return _serialize_customer(inserted[0])


@router.put("/customers/{customer_id}")
def update_customer(
    customer_id: str,
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    rows = _customer_query_for_user(customer_id, _user).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Customer not found.")
    existing = rows[0]

    code = str(body.get("customerCode") or existing["customer_code"]).strip().upper()
    conflict = (
        supabase.table("credit_customers")
        .select("id")
        .eq("dealer_id", existing.get("dealer_id"))
        .ilike("customer_code", code)
        .neq("id", customer_id)
        .execute()
        .data
        or []
    )
    if conflict:
        raise HTTPException(status_code=409, detail=f"Customer Code {code} already exists.")

    new_limit = float(body["creditLimit"]) if body.get("creditLimit") is not None else float(existing.get("credit_limit") or 0)
    outstanding = float(existing.get("current_outstanding") or 0)
    now_iso = datetime.now(timezone.utc).isoformat()
    updates = {
        "customer_code": code,
        "customer_name": str(body.get("customerName") or existing["customer_name"]).strip(),
        "customer_type": body.get("customerType") or existing["customer_type"],
        "contact_person": body.get("contactPerson", existing.get("contact_person")),
        "phone": body.get("phone", existing.get("phone")),
        "email": body.get("email", existing.get("email")),
        "address": body.get("address", existing.get("address")),
        "city": body.get("city", existing.get("city")),
        "state": body.get("state", existing.get("state")),
        "postal_code": body.get("postalCode", existing.get("postal_code")),
        "credit_limit": new_limit,
        "available_credit": new_limit - outstanding,
        "updated_at": now_iso,
    }
    updated = supabase.table("credit_customers").update(updates).eq("id", customer_id).execute().data
    return _serialize_customer(updated[0])


@router.patch("/customers/{customer_id}/status")
def update_customer_status(
    customer_id: str,
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    rows = _customer_query_for_user(customer_id, _user).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Customer not found.")

    now_iso = datetime.now(timezone.utc).isoformat()
    updated = (
        supabase.table("credit_customers")
        .update({"status": str(body.get("status") or "ACTIVE"), "updated_at": now_iso})
        .eq("id", customer_id)
        .execute()
        .data[0]
    )
    return _serialize_customer(updated)


@router.post("/payments", status_code=status.HTTP_201_CREATED)
def record_payment(
    body: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    customer_id = body.get("customerId")
    rows = _customer_query_for_user(customer_id, current_user).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Customer not found.")
    customer = rows[0]

    amount = float(body.get("amount") or 0)
    if amount <= 0:
        raise HTTPException(status_code=400, detail="Payment amount must be positive.")

    dealer_id = customer.get("dealer_id") or resolve_dealer_id(None, current_user)
    recorded_by = current_user["id"]
    now_iso = datetime.now(timezone.utc).isoformat()
    ts = int(datetime.now(timezone.utc).timestamp() * 1000)
    year = datetime.now(timezone.utc).year
    suffix = random.randint(1000, 9999)

    pay_row = {
        "id": f"pay-{ts}",
        "dealer_id": dealer_id,
        "customer_id": customer_id,
        "payment_number": f"CPY-{year}-{suffix}",
        "payment_date": body.get("paymentDate") or now_iso,
        "amount": amount,
        "payment_method": body.get("paymentMethod") or "UPI",
        "reference_number": body.get("referenceNumber"),
        "notes": body.get("notes"),
        "recorded_by": recorded_by,
        "created_at": now_iso,
    }
    inserted_pay = supabase.table("credit_payments").insert(pay_row).execute().data[0]

    txn_row = {
        "id": f"txn-{ts}",
        "dealer_id": dealer_id,
        "customer_id": customer_id,
        "transaction_number": f"CTX-{year}-{suffix}",
        "transaction_date": body.get("paymentDate") or now_iso,
        "description": body.get("notes") or "Payment Received",
        "amount": -amount,
        "transaction_type": "PAYMENT",
        "reference_type": "PAYMENT",
        "reference_id": inserted_pay["id"],
        "created_by": recorded_by,
        "created_at": now_iso,
    }
    supabase.table("credit_transactions").insert(txn_row).execute()

    new_outstanding = float(customer.get("current_outstanding") or 0) - amount
    new_available = float(customer.get("credit_limit") or 0) - new_outstanding
    supabase.table("credit_customers").update(
        {
            "current_outstanding": new_outstanding,
            "available_credit": new_available,
            "updated_at": now_iso,
        }
    ).eq("id", customer_id).execute()

    return _serialize_payment(inserted_pay)
