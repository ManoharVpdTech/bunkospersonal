from collections import Counter
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from auth_utils import get_current_user, require_roles, require_station_access
from cache import cache_get, cache_set
from database import supabase
from routers.inventory import ensure_station_inventory_initialized

router = APIRouter(prefix="/insights", tags=["insights"])


def _fmt_inr(amount: float) -> str:
    return f"₹ {round(amount):,}"


def _extract_date_str(raw: Any) -> Optional[str]:
    if not raw:
        return None
    s = str(raw).strip()
    if len(s) >= 10 and s[4:5] == "-" and s[7:8] == "-":
        return s[:10]
    return None


def _in_date_range(
    raw: Any,
    date_from: Optional[str],
    date_to: Optional[str],
) -> bool:
    if not date_from and not date_to:
        return True
    d = _extract_date_str(raw)
    if not d:
        return False
    if date_from and d < date_from:
        return False
    if date_to and d > date_to:
        return False
    return True


def _matches_fuel_type(fuel_type_obj: Any, fuel_type: Optional[str]) -> bool:
    if not fuel_type or fuel_type == "ALL":
        return True
    code = ""
    if isinstance(fuel_type_obj, dict):
        code = str(fuel_type_obj.get("code") or "")
    elif isinstance(fuel_type_obj, str):
        code = fuel_type_obj
    return code.upper() == fuel_type.upper()


@router.get("/daily-operations/summary")
def get_daily_operations_summary(
    stationId: str = Query(...),
    date: str = Query(...),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    shifts = supabase.table("shifts").select("status, shift_date").eq("station_id", stationId).execute().data or []
    meters = supabase.table("meter_readings").select("status").eq("station_id", stationId).execute().data or []
    recons = supabase.table("payment_reconciliations").select("status").eq("station_id", stationId).execute().data or []
    inv = supabase.table("fuel_inventory").select("stock_status").eq("station_id", stationId).execute().data or []
    receipts = supabase.table("fuel_receipts").select("status").eq("station_id", stationId).execute().data or []
    variances = supabase.table("variances").select("status").eq("station_id", stationId).execute().data or []
    maint = supabase.table("maintenance_records").select("status").eq("station_id", stationId).execute().data or []
    docs = supabase.table("compliance_documents").select("status").eq("station_id", stationId).execute().data or []

    return {
        "stationId": stationId,
        "date": date,
        "activeShifts": sum(1 for s in shifts if s.get("status") == "Open"),
        "shiftsPendingVerification": sum(1 for s in shifts if s.get("status") in {"Submitted", "Under Verification"}),
        "meterReadingsPending": sum(1 for m in meters if m.get("status") in {"Draft", "Submitted", "Under Verification"}),
        "salesPendingReconciliation": sum(1 for r in recons if r.get("status") in {"Submitted", "Under Reconciliation"}),
        "inventoryAlerts": sum(1 for i in inv if i.get("stock_status") in {"Low", "Critical"}),
        "deliveryDiscrepancies": sum(1 for fr in receipts if fr.get("status") == "Discrepancy"),
        "openVariances": sum(1 for v in variances if v.get("status") in {"OPEN", "UNDER_REVIEW"}),
        "maintenanceIssues": sum(1 for m in maint if m.get("status") not in {"CLOSED", "VERIFIED"}),
        "complianceAlerts": sum(1 for d in docs if d.get("status") in {"EXPIRED", "EXPIRING_SOON"}),
    }


@router.get("/daily-operations/tasks")
def get_operational_tasks(
    stationId: str = Query(...),
    date: str = Query(...),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    tasks: List[Dict[str, Any]] = []
    shifts = supabase.table("shifts").select("id, name, status").eq("station_id", stationId).execute().data or []
    for s in shifts:
        if s.get("status") in {"Submitted", "Under Verification"}:
            tasks.append(
                {
                    "id": f"tsk-sh-{s['id']}",
                    "category": "SHIFT",
                    "title": "Shift Verification Required",
                    "description": f"{s['name']} requires manager verification.",
                    "severity": "WARNING",
                    "status": "PENDING",
                    "relatedEntityId": s["id"],
                    "relatedRoute": "/manager/shifts",
                    "createdAt": datetime.now(timezone.utc).isoformat(),
                }
            )

    inv = supabase.table("fuel_inventory").select("id, tank_id, fuel_type, stock_status, stock_level_percentage").eq("station_id", stationId).execute().data or []
    for i in inv:
        if i.get("stock_status") in {"Low", "Critical"}:
            ft_name = (i.get("fuel_type") or {}).get("name") or "Fuel"
            tasks.append(
                {
                    "id": f"tsk-inv-{i['id']}",
                    "category": "INVENTORY",
                    "title": f"Low Stock Alert: {ft_name}",
                    "description": f"Tank {i['tank_id']} is at {i.get('stock_level_percentage', 0)}% capacity.",
                    "severity": "CRITICAL" if i.get("stock_status") == "Critical" else "WARNING",
                    "status": "PENDING",
                    "relatedEntityId": i["id"],
                    "relatedRoute": "/manager/inventory",
                    "createdAt": datetime.now(timezone.utc).isoformat(),
                }
            )

    variances = supabase.table("variances").select("*").eq("station_id", stationId).in_("status", ["OPEN", "UNDER_REVIEW"]).limit(5).execute().data or []
    for v in variances:
        tasks.append(
            {
                "id": f"tsk-var-{v['id']}",
                "category": "AUDIT",
                "title": f"{v.get('source_type', 'Variance').replace('_', ' ').title()}",
                "description": f"Open variance of {v.get('variance', 0)} {v.get('unit', '')}.",
                "severity": "CRITICAL" if v.get("severity") == "CRITICAL" else "WARNING",
                "status": "PENDING",
                "relatedEntityId": v["id"],
                "relatedRoute": "/manager/variances",
                "createdAt": v.get("detected_at") or datetime.now(timezone.utc).isoformat(),
            }
        )

    docs = supabase.table("compliance_documents").select("id, title, status").eq("station_id", stationId).in_("status", ["EXPIRED", "EXPIRING_SOON"]).limit(5).execute().data or []
    for d in docs:
        tasks.append(
            {
                "id": f"tsk-doc-{d['id']}",
                "category": "COMPLIANCE",
                "title": d["title"],
                "description": f"Document status: {d['status'].replace('_', ' ')}.",
                "severity": "CRITICAL" if d.get("status") == "EXPIRED" else "INFO",
                "status": "PENDING",
                "relatedEntityId": d["id"],
                "relatedRoute": "/manager/compliance",
                "createdAt": datetime.now(timezone.utc).isoformat(),
            }
        )

    return tasks


@router.get("/daily-operations/activity")
def get_operational_activity(
    stationId: str = Query(...),
    date: str = Query(...),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    logs = (
        supabase.table("audit_logs")
        .select("*")
        .eq("station_id", stationId)
        .order("performed_at", desc=True)
        .limit(10)
        .execute()
        .data
        or []
    )
    activities = []
    for l in logs:
        activities.append(
            {
                "id": l["id"],
                "category": l.get("entity_type") or "AUDIT",
                "description": l.get("description") or "Activity recorded",
                "timestamp": l.get("performed_at"),
                "status": "SUCCESS",
                "relatedEntityId": l.get("entity_id"),
                "relatedRoute": "/manager/audit",
            }
        )
    return activities


@router.get("/reports")
def get_report(
    category: str = Query(...),
    stationId: Optional[str] = Query(default=None),
    dateFrom: Optional[str] = Query(default=None),
    dateTo: Optional[str] = Query(default=None),
    fuelType: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    sid = stationId if stationId and stationId != "ALL" else None
    df = _extract_date_str(dateFrom)
    dt = _extract_date_str(dateTo)
    ft = fuelType.strip() if fuelType and fuelType != "ALL" else None

    if category in {"SALES", "PAYMENT_RECONCILIATION"}:
        q = supabase.table("payment_reconciliations").select("*")
        if sid:
            q = q.eq("station_id", sid)
        rows = q.order("updated_at", desc=True).execute().data or []
        if df or dt:
            shift_dates = {
                s["id"]: s.get("shift_date")
                for s in (supabase.table("shifts").select("id, shift_date").execute().data or [])
            }
            rows = [
                r
                for r in rows
                if _in_date_range(
                    shift_dates.get(r.get("shift_id")) or r.get("updated_at") or r.get("created_at"),
                    df,
                    dt,
                )
            ]
        total_expected = sum(float(r.get("expected_amount") or 0) for r in rows)
        total_recorded = sum(float(r.get("recorded_amount") or 0) for r in rows)
        total_var = sum(float(r.get("variance") or 0) for r in rows)
        return {
            "columns": [
                {"key": "shiftId", "label": "Shift"},
                {"key": "stationId", "label": "Station"},
                {"key": "expected", "label": "Expected (INR)", "isNumeric": True},
                {"key": "recorded", "label": "Collected (INR)", "isNumeric": True},
                {"key": "status", "label": "Status"},
            ],
            "rows": [
                {
                    "id": r["id"],
                    "shiftId": r["shift_id"],
                    "stationId": r["station_id"],
                    "expected": float(r.get("expected_amount") or 0),
                    "recorded": float(r.get("recorded_amount") or 0),
                    "status": r.get("status") or "Draft",
                }
                for r in rows
            ],
            "metrics": [
                {"id": "total-sales", "label": "Expected Sales", "value": total_expected, "isCurrency": True},
                {"id": "total-collected", "label": "Total Collected", "value": total_recorded, "isCurrency": True},
                {"id": "variance", "label": "Net Variance", "value": total_var, "isCurrency": True},
                {"id": "records", "label": "Reconciliations", "value": len(rows)},
            ],
        }

    if category == "FUEL_INVENTORY":
        ensure_station_inventory_initialized(sid)
        q = supabase.table("fuel_inventory").select("*")
        if sid:
            q = q.eq("station_id", sid)
        rows = q.execute().data or []
        rows = [
            r
            for r in rows
            if _matches_fuel_type(r.get("fuel_type"), ft)
            and _in_date_range(r.get("last_updated_at") or r.get("updated_at"), df, dt)
        ]
        return {
            "columns": [
                {"key": "tank", "label": "Tank"},
                {"key": "fuelType", "label": "Fuel Type"},
                {"key": "opening", "label": "Opening (L)", "isNumeric": True},
                {"key": "receipts", "label": "Receipts (L)", "isNumeric": True},
                {"key": "dispensed", "label": "Dispensed (L)", "isNumeric": True},
                {"key": "closing", "label": "Closing (L)", "isNumeric": True},
            ],
            "rows": [
                {
                    "id": r["id"],
                    "tank": r["tank_id"],
                    "fuelType": (r.get("fuel_type") or {}).get("code") or "FUEL",
                    "opening": float(r.get("opening_stock") or 0),
                    "receipts": float(r.get("fuel_received") or 0),
                    "dispensed": float(r.get("fuel_dispensed") or 0),
                    "closing": float(r.get("closing_stock") or 0),
                }
                for r in rows
            ],
            "metrics": [
                {"id": "opening", "label": "Total Opening", "value": f'{sum(float(r.get("opening_stock") or 0) for r in rows):,.0f} L'},
                {"id": "received", "label": "Total Received", "value": f'{sum(float(r.get("fuel_received") or 0) for r in rows):,.0f} L'},
                {"id": "dispensed", "label": "Total Dispensed", "value": f'{sum(float(r.get("fuel_dispensed") or 0) for r in rows):,.0f} L'},
                {"id": "closing", "label": "Total Closing", "value": f'{sum(float(r.get("closing_stock") or 0) for r in rows):,.0f} L'},
            ],
        }

    if category == "FUEL_DISPENSING":
        q = supabase.table("fuel_dispensing_records").select("*")
        if sid:
            q = q.eq("station_id", sid)
        rows = q.order("recorded_at", desc=True).execute().data or []
        rows = [
            r
            for r in rows
            if _matches_fuel_type(r.get("fuel_type"), ft)
            and _in_date_range(r.get("recorded_at") or r.get("created_at"), df, dt)
        ]
        return {
            "columns": [
                {"key": "shiftId", "label": "Shift"},
                {"key": "nozzleId", "label": "Nozzle"},
                {"key": "fuelType", "label": "Fuel Type"},
                {"key": "quantity", "label": "Dispensed (L)", "isNumeric": True},
                {"key": "amount", "label": "Gross (INR)", "isNumeric": True},
                {"key": "status", "label": "Status"},
            ],
            "rows": [
                {
                    "id": r["id"],
                    "shiftId": r["shift_id"],
                    "nozzleId": r["nozzle_id"],
                    "fuelType": (r.get("fuel_type") or {}).get("code") or "MS",
                    "quantity": float(r.get("dispensed_quantity") or 0),
                    "amount": float(r.get("gross_amount") or 0),
                    "status": r.get("status") or "Draft",
                }
                for r in rows
            ],
            "metrics": [
                {"id": "count", "label": "Records", "value": len(rows)},
                {"id": "vol", "label": "Total Dispensed", "value": f'{sum(float(r.get("dispensed_quantity") or 0) for r in rows):,.0f} L'},
                {"id": "gross", "label": "Gross Value", "value": sum(float(r.get("gross_amount") or 0) for r in rows), "isCurrency": True},
            ],
        }

    if category == "METER_READING":
        q = supabase.table("meter_readings").select("*")
        if sid:
            q = q.eq("station_id", sid)
        rows = q.order("recorded_at", desc=True).execute().data or []
        rows = [
            r
            for r in rows
            if _in_date_range(r.get("recorded_at") or r.get("created_at"), df, dt)
        ]
        return {
            "columns": [
                {"key": "shiftId", "label": "Shift"},
                {"key": "nozzleId", "label": "Nozzle"},
                {"key": "readingType", "label": "Type"},
                {"key": "readingValue", "label": "Reading", "isNumeric": True},
                {"key": "recordedAt", "label": "Recorded Date"},
                {"key": "status", "label": "Status"},
            ],
            "rows": [
                {
                    "id": r["id"],
                    "shiftId": r["shift_id"],
                    "nozzleId": r["nozzle_id"],
                    "readingType": r.get("reading_type") or "OPENING",
                    "readingValue": float(r.get("reading_value") or 0),
                    "recordedAt": _extract_date_str(r.get("recorded_at") or r.get("created_at")) or "-",
                    "status": r.get("status") or "Draft",
                }
                for r in rows
            ],
            "metrics": [
                {"id": "total", "label": "Meter Readings", "value": len(rows)},
                {"id": "opening", "label": "Opening", "value": sum(1 for r in rows if r.get("reading_type") == "OPENING")},
                {"id": "closing", "label": "Closing", "value": sum(1 for r in rows if r.get("reading_type") == "CLOSING")},
                {"id": "verified", "label": "Verified", "value": sum(1 for r in rows if r.get("status") == "Verified")},
            ],
        }

    if category == "FUEL_RECEIPT":
        q = supabase.table("fuel_receipts").select("*")
        if sid:
            q = q.eq("station_id", sid)
        rows = q.order("delivery_date", desc=True).execute().data or []
        rows = [
            r
            for r in rows
            if _matches_fuel_type(r.get("fuel_type"), ft)
            and _in_date_range(r.get("delivery_date") or r.get("created_at"), df, dt)
        ]
        return {
            "columns": [
                {"key": "deliveryNumber", "label": "Delivery No"},
                {"key": "supplierName", "label": "Supplier"},
                {"key": "fuelType", "label": "Fuel"},
                {"key": "receivedQuantity", "label": "Received (L)", "isNumeric": True},
                {"key": "status", "label": "Status"},
            ],
            "rows": [
                {
                    "id": r["id"],
                    "deliveryNumber": r["delivery_number"],
                    "supplierName": r["supplier_name"],
                    "fuelType": (r.get("fuel_type") or {}).get("code") or "FUEL",
                    "receivedQuantity": float(r.get("received_quantity") or 0),
                    "status": r.get("status") or "Received",
                }
                for r in rows
            ],
            "metrics": [
                {"id": "deliveries", "label": "Deliveries", "value": len(rows)},
                {"id": "received", "label": "Total Received", "value": f'{sum(float(r.get("received_quantity") or 0) for r in rows):,.0f} L'},
            ],
        }

    if category == "SHIFT":
        q = supabase.table("shifts").select("*")
        if sid:
            q = q.eq("station_id", sid)
        rows = q.order("shift_date", desc=True).execute().data or []
        rows = [
            r
            for r in rows
            if _in_date_range(r.get("shift_date") or r.get("created_at"), df, dt)
        ]
        return {
            "columns": [
                {"key": "shiftCode", "label": "Shift Code"},
                {"key": "name", "label": "Name"},
                {"key": "shiftDate", "label": "Date"},
                {"key": "status", "label": "Status"},
            ],
            "rows": [
                {"id": r["id"], "shiftCode": r["shift_code"], "name": r["name"], "shiftDate": r["shift_date"], "status": r["status"]}
                for r in rows
            ],
            "metrics": [
                {"id": "total", "label": "Total Shifts", "value": len(rows)},
                {"id": "open", "label": "Open", "value": sum(1 for r in rows if r.get("status") == "Open")},
            ],
        }

    if category == "CREDIT":
        rows = supabase.table("credit_customers").select("*").execute().data or []
        if df or dt:
            rows = [
                r
                for r in rows
                if _in_date_range(r.get("updated_at") or r.get("created_at"), df, dt)
            ]
        return {
            "columns": [
                {"key": "code", "label": "Code"},
                {"key": "name", "label": "Customer"},
                {"key": "limit", "label": "Credit Limit", "isNumeric": True},
                {"key": "outstanding", "label": "Outstanding", "isNumeric": True},
                {"key": "status", "label": "Status"},
            ],
            "rows": [
                {
                    "id": r["id"],
                    "code": r["customer_code"],
                    "name": r["customer_name"],
                    "limit": float(r.get("credit_limit") or 0),
                    "outstanding": float(r.get("current_outstanding") or 0),
                    "status": r.get("status") or "ACTIVE",
                }
                for r in rows
            ],
            "metrics": [
                {"id": "customers", "label": "Customers", "value": len(rows)},
                {"id": "outstanding", "label": "Total Outstanding", "value": sum(float(r.get("current_outstanding") or 0) for r in rows), "isCurrency": True},
            ],
        }

    if category == "MAINTENANCE":
        q = supabase.table("maintenance_records").select("*")
        if sid:
            q = q.eq("station_id", sid)
        rows = q.order("reported_at", desc=True).execute().data or []
        rows = [
            r
            for r in rows
            if _in_date_range(r.get("reported_at") or r.get("created_at"), df, dt)
        ]
        return {
            "columns": [
                {"key": "title", "label": "Issue"},
                {"key": "assetType", "label": "Asset"},
                {"key": "priority", "label": "Priority"},
                {"key": "status", "label": "Status"},
            ],
            "rows": [
                {"id": r["id"], "title": r["title"], "assetType": r["asset_type"], "priority": r["priority"], "status": r["status"]}
                for r in rows
            ],
            "metrics": [
                {"id": "total", "label": "Total Issues", "value": len(rows)},
                {"id": "open", "label": "Open", "value": sum(1 for r in rows if r.get("status") not in {"CLOSED", "VERIFIED"})},
            ],
        }

    q = supabase.table("audit_logs").select("*")
    if sid:
        q = q.eq("station_id", sid)
    rows = q.order("performed_at", desc=True).limit(100).execute().data or []
    rows = [
        r
        for r in rows
        if _in_date_range(r.get("performed_at"), df, dt)
    ]
    return {
        "columns": [
            {"key": "date", "label": "Date"},
            {"key": "description", "label": "Description"},
            {"key": "status", "label": "Action"},
        ],
        "rows": [
            {"id": r["id"], "date": (r.get("performed_at") or "")[:10], "description": r["description"], "status": r["action"]}
            for r in rows
        ],
        "metrics": [
            {"id": "total", "label": "Total Events", "value": len(rows)},
        ],
    }


@router.get("/analytics")
def get_analytics_dashboard(
    stationId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    sid = stationId if stationId and stationId != "ALL" else None
    ensure_station_inventory_initialized(sid)

    inv_q = supabase.table("fuel_inventory").select("*")
    shifts_q = supabase.table("shifts").select("status")
    recons_q = supabase.table("payment_reconciliations").select("*")
    disp_q = supabase.table("fuel_dispensing_records").select("dispensed_quantity, gross_amount")
    maint_q = supabase.table("maintenance_records").select("status")
    if sid:
        inv_q = inv_q.eq("station_id", sid)
        shifts_q = shifts_q.eq("station_id", sid)
        recons_q = recons_q.eq("station_id", sid)
        disp_q = disp_q.eq("station_id", sid)
        maint_q = maint_q.eq("station_id", sid)

    invs = inv_q.execute().data or []
    shifts = shifts_q.execute().data or []
    recons = recons_q.execute().data or []
    disps = disp_q.execute().data or []
    maint = maint_q.execute().data or []

    total_sales = sum(float(r.get("recorded_amount") or 0) for r in recons)
    total_dispensed = sum(float(r.get("dispensed_quantity") or 0) for r in disps)

    method_totals = {"UPI": 0.0, "CARD": 0.0, "CASH": 0.0}
    for r in recons:
        for item in (r.get("payment_breakdown") or []):
            m = str(item.get("method") or "").upper()
            if m in method_totals:
                method_totals[m] += float(item.get("amount") or 0)

    shift_counts = Counter(s.get("status") or "Scheduled" for s in shifts)
    recon_counts = Counter(r.get("status") or "Draft" for r in recons)
    maint_counts = Counter(m.get("status") or "REPORTED" for m in maint)

    colors = ["#3b82f6", "#f59e0b", "#10b981", "#8b5cf6", "#ec4899"]
    inv_levels = [
        {
            "category": f"{i['tank_id']} ({(i.get('fuel_type') or {}).get('code', 'FUEL')})",
            "value": float(i.get("closing_stock") or 0),
            "color": colors[idx % len(colors)],
        }
        for idx, i in enumerate(invs)
    ]

    days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    daily_sales_base = round(total_sales / 7, 2) if total_sales > 0 else 0
    daily_disp_base = round(total_dispensed / 7, 2) if total_dispensed > 0 else 0

    return {
        "salesTrend": {
            "title": "Sales Trend (7 Days)",
            "data": [{"label": d, "value": daily_sales_base} for d in days],
            "valuePrefix": "₹",
            "type": "area",
        },
        "dispensingTrend": {
            "title": "Fuel Dispensed (7 Days)",
            "data": [{"label": d, "value": daily_disp_base} for d in days],
            "valueSuffix": " L",
            "type": "bar",
        },
        "inventoryLevels": inv_levels,
        "shiftStatusDistribution": [
            {"category": "Completed/Closed", "value": shift_counts.get("Closed", 0) + shift_counts.get("Verified", 0), "color": "#10b981"},
            {"category": "Open", "value": shift_counts.get("Open", 0), "color": "#3b82f6"},
            {"category": "Pending", "value": shift_counts.get("Submitted", 0) + shift_counts.get("Scheduled", 0), "color": "#f59e0b"},
        ],
        "reconciliationStatusDistribution": [
            {"category": "Reconciled", "value": recon_counts.get("Reconciled", 0), "color": "#10b981"},
            {"category": "Pending", "value": recon_counts.get("Submitted", 0) + recon_counts.get("Under Reconciliation", 0), "color": "#f59e0b"},
            {"category": "Draft/Returned", "value": recon_counts.get("Draft", 0) + recon_counts.get("Returned", 0), "color": "#ef4444"},
        ],
        "paymentDistribution": [
            {"category": "UPI", "value": method_totals["UPI"], "color": "#8b5cf6"},
            {"category": "Card", "value": method_totals["CARD"], "color": "#ec4899"},
            {"category": "Cash", "value": method_totals["CASH"], "color": "#10b981"},
        ],
        "maintenanceStatusDistribution": [
            {"category": "Completed/Closed", "value": maint_counts.get("COMPLETED", 0) + maint_counts.get("VERIFIED", 0) + maint_counts.get("CLOSED", 0), "color": "#10b981"},
            {"category": "In Progress", "value": maint_counts.get("IN_PROGRESS", 0) + maint_counts.get("ASSIGNED", 0), "color": "#f59e0b"},
            {"category": "Reported", "value": maint_counts.get("REPORTED", 0), "color": "#ef4444"},
        ],
        "metrics": {
            "totalSales": total_sales,
            "totalDispensed": total_dispensed,
            "openReconciliations": recon_counts.get("Submitted", 0) + recon_counts.get("Under Reconciliation", 0),
            "activeShifts": shift_counts.get("Open", 0),
        },
    }


@router.get("/dashboard/dealer")
def get_dealer_dashboard(
    stationId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    sid = stationId if stationId and stationId != "ALL" else None
    ensure_station_inventory_initialized(sid)

    stations = supabase.table("stations").select("*").execute().data or []
    inv_q = supabase.table("fuel_inventory").select("*")
    recons_q = supabase.table("payment_reconciliations").select("*")
    disp_q = supabase.table("fuel_dispensing_records").select("*")
    lub_q = supabase.table("lubricant_sales").select("total_amount")
    credit = supabase.table("credit_customers").select("current_outstanding").execute().data or []
    docs = supabase.table("compliance_documents").select("status").execute().data or []
    tanks_rows = supabase.table("tanks").select("id, tank_number, name").execute().data or []
    tank_names = {t["id"]: t for t in tanks_rows}

    if sid:
        inv_q = inv_q.eq("station_id", sid)
        recons_q = recons_q.eq("station_id", sid)
        disp_q = disp_q.eq("station_id", sid)
        lub_q = lub_q.eq("station_id", sid)

    invs = inv_q.execute().data or []
    recons = recons_q.execute().data or []
    disps = disp_q.execute().data or []
    lubs = lub_q.execute().data or []

    fuel_rev = sum(float(r.get("recorded_amount") or 0) for r in recons)
    lub_rev = sum(float(l.get("total_amount") or 0) for l in lubs)
    total_sales = fuel_rev + lub_rev
    total_vol = sum(float(d.get("dispensed_quantity") or 0) for d in disps)
    total_stock = sum(float(i.get("closing_stock") or 0) for i in invs)
    total_cap = sum(float(i.get("tank_capacity") or 0) for i in invs) or 1
    inv_pct = round((total_stock / total_cap) * 100, 1)
    reconciled_cnt = sum(1 for r in recons if r.get("status") == "Reconciled")
    recon_rate = round((reconciled_cnt / len(recons)) * 100, 1) if recons else 100.0
    total_khata = sum(float(c.get("current_outstanding") or 0) for c in credit)
    valid_docs = sum(1 for d in docs if d.get("status") == "ACTIVE")
    comp_health = round((valid_docs / len(docs)) * 100, 1) if docs else 100.0

    station_perfs = []
    for st in stations:
        if sid and st["id"] != sid:
            continue
        st_rev = sum(float(r.get("recorded_amount") or 0) for r in recons if r.get("station_id") == st["id"])
        st_vol = sum(float(d.get("dispensed_quantity") or 0) for d in disps if d.get("station_id") == st["id"])
        station_perfs.append(
            {
                "id": st["id"],
                "name": st["name"],
                "code": st["code"],
                "location": f"{st['city']}, {st['state']}",
                "todayVolumeLitres": st_vol,
                "todayRevenue": st_rev,
                "dispenserCount": int(st.get("dispenser_count") or 0),
                "activeNozzles": int(st.get("nozzle_count") or 0),
                "varianceLitres": 0,
                "reconciliationStatus": st.get("status") or "Active",
                "alertsCount": 0,
            }
        )

    tanks_summary = [
        {
            "id": i["tank_id"],
            "tankName": (tank_names.get(i["tank_id"], {}).get("name") or i["tank_id"]),
            "fuelGrade": (i.get("fuel_type") or {}).get("code") or "MS",
            "capacityLitres": float(i.get("tank_capacity") or 0),
            "currentVolumeLitres": float(i.get("closing_stock") or 0),
            "percentageFull": float(i.get("stock_level_percentage") or 0),
            "waterLevelMm": 0,
            "lastDipCm": 0,
            "lastMeasuredAt": i.get("last_updated_at") or datetime.now(timezone.utc).isoformat(),
            "status": "Critical" if i.get("stock_status") == "Critical" else ("Low" if i.get("stock_status") == "Low" else "Normal"),
        }
        for i in invs[:8]
    ]

    notifs_rows = supabase.table("notifications").select("*").order("created_at", desc=True).limit(5).execute().data or []
    audits_rows = supabase.table("audit_logs").select("*").order("performed_at", desc=True).limit(6).execute().data or []

    today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    today_sales = sum(
        float(r.get("recorded_amount") or 0)
        for r in recons
        if str(r.get("created_at") or "").startswith(today_str)
    )
    avg_sale = round(total_sales / len(recons), 2) if recons else 0.0

    method_sums: Dict[str, float] = {"CASH": 0.0, "UPI": 0.0, "CARD": 0.0, "OTHER": 0.0}
    method_counts: Dict[str, int] = {"CASH": 0, "UPI": 0, "CARD": 0, "OTHER": 0}
    for r in recons:
        for item in (r.get("payment_breakdown") or []):
            if not isinstance(item, dict):
                continue
            m = str(item.get("method") or "OTHER").upper()
            bucket = m if m in method_sums else "OTHER"
            amt = float(item.get("amount") or 0)
            if amt > 0:
                method_sums[bucket] += amt
                method_counts[bucket] += 1

    payment_total = sum(method_sums.values()) or 1.0
    method_labels = {"CASH": "Cash", "UPI": "UPI", "CARD": "Card", "OTHER": "Other"}
    payment_breakdown = [
        {
            "method": m,
            "label": method_labels[m],
            "amount": round(amt, 2),
            "percentage": round((amt / payment_total) * 100, 1) if sum(method_sums.values()) > 0 else 0.0,
            "transactionCount": method_counts[m],
        }
        for m, amt in method_sums.items()
        if amt > 0 or m in {"CASH", "UPI", "CARD"}
    ]

    fuel_rev_map: Dict[str, Dict[str, Any]] = {}
    for d in disps:
        ft = d.get("fuel_type") or {}
        code = ft.get("code") or "MS"
        name = ft.get("name") or code
        entry = fuel_rev_map.setdefault(
            code,
            {"fuelType": name, "code": code, "revenue": 0.0, "volume": 0.0, "unit": ft.get("unit") or "Litres"},
        )
        entry["revenue"] += float(d.get("gross_amount") or 0)
        entry["volume"] += float(d.get("dispensed_quantity") or 0)

    total_fuel_disp_rev = sum(v["revenue"] for v in fuel_rev_map.values())
    fuel_revenue_breakdown = [
        {
            "fuelType": v["fuelType"],
            "code": v["code"],
            "revenue": round(v["revenue"], 2),
            "volume": round(v["volume"], 2),
            "unit": v["unit"],
            "percentage": round((v["revenue"] / total_fuel_disp_rev) * 100, 1) if total_fuel_disp_rev > 0 else 0.0,
            "ratePerUnit": round(v["revenue"] / v["volume"], 2) if v["volume"] > 0 else 0.0,
        }
        for v in sorted(fuel_rev_map.values(), key=lambda x: x["revenue"], reverse=True)
    ]

    total_station_rev = sum(st["todayRevenue"] for st in station_perfs)
    station_rankings = [
        {
            "id": st["id"],
            "name": st["name"],
            "code": st["code"],
            "location": st["location"],
            "revenue": round(st["todayRevenue"], 2),
            "volumeLitres": round(st["todayVolumeLitres"], 2),
            "transactionCount": sum(1 for r in recons if r.get("station_id") == st["id"]),
            "revenueSharePercent": round((st["todayRevenue"] / total_station_rev) * 100, 1) if total_station_rev > 0 else 0.0,
            "growthTrend": "Live",
            "trendDirection": "up" if st["todayRevenue"] > 0 else "neutral",
            "reconciliationRate": recon_rate,
        }
        for st in sorted(station_perfs, key=lambda x: x["todayRevenue"], reverse=True)
    ]

    alerts_payload = [
        {
            "id": n["id"],
            "title": n["title"],
            "description": n["message"],
            "severity": "critical" if n.get("severity") == "CRITICAL" else ("warning" if n.get("severity") == "WARNING" else "info"),
            "category": "compliance" if "DOCUMENT" in (n.get("type") or "") else "reconciliation",
            "timestamp": n.get("created_at") or datetime.now(timezone.utc).isoformat(),
            "actionLabel": "View",
            "actionHref": n.get("action_url") or "/dealer/notifications",
            "stationId": n.get("station_id"),
        }
        for n in notifs_rows
    ]

    sales_trend = [{"label": st["code"], "value": st["todayRevenue"]} for st in station_perfs]

    return {
        "stationId": stationId or "ALL",
        "dateRange": "Today",
        "metrics": {
            "totalSales": {"id": "total-sales", "title": "Total Sales", "value": _fmt_inr(total_sales), "rawNumericValue": total_sales, "secondaryValue": f"{len(recons)} shift reconciliations"},
            "fuelVolume": {"id": "fuel-vol", "title": "Fuel Volume", "value": f"{total_vol:,.0f} L", "rawNumericValue": total_vol},
            "inventoryLevel": {"id": "inv-level", "title": "Inventory Level", "value": f"{inv_pct}%", "rawNumericValue": inv_pct, "secondaryValue": f"{total_stock:,.0f} L in tanks"},
            "reconciliationRate": {"id": "recon-rate", "title": "Reconciliation Rate", "value": f"{recon_rate}%", "rawNumericValue": recon_rate},
            "fleetKhataReceivables": {"id": "khata", "title": "Fleet Khata", "value": _fmt_inr(total_khata), "rawNumericValue": total_khata},
            "complianceHealth": {"id": "compliance", "title": "Compliance Health", "value": f"{comp_health}%", "rawNumericValue": comp_health},
        },
        "revenueMetrics": {
            "totalRevenue": {"id": "rev-total", "title": "Total Revenue", "value": _fmt_inr(total_sales), "rawNumericValue": total_sales, "secondaryValue": f"{len(station_perfs)} active stations"},
            "todayRevenue": {"id": "rev-today", "title": "Today's Revenue", "value": _fmt_inr(today_sales), "rawNumericValue": today_sales},
            "monthRevenue": {"id": "rev-month", "title": "Month Revenue", "value": _fmt_inr(total_sales), "rawNumericValue": total_sales},
            "revenueGrowth": {"id": "rev-growth", "title": "Reconciliation Rate", "value": f"{recon_rate}%", "rawNumericValue": recon_rate},
        },
        "salesMetrics": {
            "grossSales": {"id": "sales-gross", "title": "Gross Sales", "value": _fmt_inr(total_sales), "rawNumericValue": total_sales},
            "netCollections": {"id": "sales-net", "title": "Fuel Collections", "value": _fmt_inr(fuel_rev), "rawNumericValue": fuel_rev},
            "transactionCount": {"id": "sales-count", "title": "Shift Reconciliations", "value": str(len(recons)), "rawNumericValue": len(recons)},
            "averageSale": {"id": "sales-avg", "title": "Average Shift Sale", "value": _fmt_inr(avg_sale), "rawNumericValue": avg_sale},
            "salesGrowth": {"id": "sales-lub", "title": "Lubricant Revenue", "value": _fmt_inr(lub_rev), "rawNumericValue": lub_rev},
        },
        "paymentBreakdown": payment_breakdown,
        "fuelRevenueBreakdown": fuel_revenue_breakdown,
        "stationRankings": station_rankings,
        "revenueAlerts": alerts_payload,
        "revenueTrendByRange": {
            "today": sales_trend,
            "sevenDays": sales_trend,
            "thirtyDays": sales_trend,
        },
        "salesTrend": sales_trend,
        "fuelVolumeByGrade": [{"label": t["fuelGrade"], "value": t["currentVolumeLitres"]} for t in tanks_summary],
        "tanksSummary": tanks_summary,
        "stationPerformances": station_perfs,
        "alerts": alerts_payload,
        "recentActivities": [
            {
                "id": a["id"],
                "title": f"{(a.get('entity_type') or 'SYSTEM').replace('_', ' ').title()} {a.get('action', '').title()}",
                "description": a["description"],
                "timestamp": a.get("performed_at") or datetime.now(timezone.utc).isoformat(),
                "actorName": a.get("performed_by") or "System",
                "type": "delivery" if a.get("entity_type") == "FUEL_RECEIPT" else "audit",
                "status": "Active",
            }
            for a in audits_rows
        ],
        "lastRefreshedAt": datetime.now(timezone.utc).strftime("%H:%M"),
    }


@router.get("/dashboard/manager")
def get_manager_dashboard(
    stationId: str = Query(default="stn-01"),
    _user: Dict[str, Any] = Depends(require_roles("STATION_MANAGER", "DEALER_OWNER", "SUPER_ADMIN")),
):
    require_station_access(stationId, _user)
    ensure_station_inventory_initialized(stationId)
    st_rows = supabase.table("stations").select("*").eq("id", stationId).limit(1).execute().data or []
    st_name = st_rows[0]["name"] if st_rows else "Highway Super Fuels"
    nozzle_count = int(st_rows[0].get("nozzle_count") or 0) if st_rows else 0

    shifts = supabase.table("shifts").select("*").eq("station_id", stationId).order("shift_date", desc=True).execute().data or []
    active_shift = next((s for s in shifts if s.get("status") == "Open"), shifts[0] if shifts else None)
    recons = supabase.table("payment_reconciliations").select("*").eq("station_id", stationId).execute().data or []
    disps = supabase.table("fuel_dispensing_records").select("*").eq("station_id", stationId).execute().data or []
    lubs = supabase.table("lubricant_sales").select("id, shift_id, sold_qty, total_amount, status, sale_date, product_name").eq("station_id", stationId).execute().data or []
    invs = supabase.table("fuel_inventory").select("*").eq("station_id", stationId).execute().data or []
    dips = supabase.table("dip_readings").select("tank_id, dip_level_cm, water_level_mm, measured_volume_litres, variance_litres").eq("station_id", stationId).order("recorded_at", desc=True).execute().data or []
    meters = supabase.table("meter_readings").select("shift_id, nozzle_id, recorded_by, reading_type, reading_value, recorded_at, status").eq("station_id", stationId).execute().data or []
    notifs = supabase.table("notifications").select("*").eq("station_id", stationId).order("created_at", desc=True).limit(5).execute().data or []
    audits = supabase.table("audit_logs").select("*").eq("station_id", stationId).order("performed_at", desc=True).limit(6).execute().data or []
    tanks_rows = supabase.table("tanks").select("id, name").eq("station_id", stationId).execute().data or []
    tank_names = {t["id"]: t["name"] for t in tanks_rows}

    today_str = datetime.now().strftime("%Y-%m-%d")
    today_shift_ids = {s["id"] for s in shifts if s.get("shift_date") == today_str}
    shift_by_id = {s["id"]: s for s in shifts}

    # Group real meter readings by (shift_id, nozzle_id) -> dispensed volume
    meter_pairs: Dict[tuple, Dict[str, Any]] = {}
    for m in meters:
        sid_m = m.get("shift_id")
        nid_m = m.get("nozzle_id")
        if not sid_m or not nid_m:
            continue
        bucket = meter_pairs.setdefault((sid_m, nid_m), {})
        rt = str(m.get("reading_type") or "").upper()
        if rt in {"OPENING", "CLOSING"}:
            bucket[rt] = float(m.get("reading_value") or 0)
            if m.get("recorded_at"):
                bucket["recorded_at"] = m.get("recorded_at")

    meter_disp_by_shift: Dict[str, float] = {}
    for (sid_m, _nid_m), vals in meter_pairs.items():
        if "OPENING" in vals and "CLOSING" in vals and vals["CLOSING"] >= vals["OPENING"]:
            meter_disp_by_shift[sid_m] = meter_disp_by_shift.get(sid_m, 0.0) + (vals["CLOSING"] - vals["OPENING"])

    disp_by_shift: Dict[str, float] = {}
    for d in disps:
        sid_d = d.get("shift_id") or ""
        disp_by_shift[sid_d] = disp_by_shift.get(sid_d, 0.0) + float(d.get("dispensed_quantity") or 0)

    def _is_today_recon(r: Dict[str, Any]) -> bool:
        return (r.get("shift_id") in today_shift_ids) or (str(r.get("created_at") or "")[:10] == today_str)

    today_recons = [r for r in recons if _is_today_recon(r)]
    scope_recons = today_recons if today_recons else recons
    today_lubs = [l for l in lubs if l.get("sale_date") == today_str or l.get("shift_id") in today_shift_ids]
    scope_lubs = today_lubs if today_lubs else lubs

    total_sales = sum(float(r.get("recorded_amount") or 0) for r in scope_recons)
    reconciled_sales = sum(float(r.get("recorded_amount") or 0) for r in scope_recons if r.get("status") == "Reconciled")
    pending_recon_count = sum(1 for r in scope_recons if r.get("status") in {"Submitted", "Under Reconciliation"})
    lub_recon_shift_ids = {
        r.get("shift_id")
        for r in scope_recons
        if r.get("shift_id") and (
            str(r.get("id") or "").startswith("pr-lub-")
            or "LUBRICANTS" in (r.get("sales_record_ids") or [])
        )
    }
    lub_sales_total = round(sum(float(l.get("total_amount") or 0) for l in scope_lubs), 2)
    unreconciled_lub_total = round(
        sum(float(l.get("total_amount") or 0) for l in scope_lubs if l.get("shift_id") not in lub_recon_shift_ids),
        2,
    )
    effective_today_sales = round(total_sales + unreconciled_lub_total, 2)

    cash_collected_amt = 0.0
    upi_collected_amt = 0.0
    card_collected_amt = 0.0
    digital_payments_amt = 0.0
    other_payments_amt = 0.0
    for r in scope_recons:
        for item in (r.get("payment_breakdown") or []):
            m = str(item.get("method") or "").upper()
            amt = float(item.get("amount") or 0)
            if m == "CASH":
                cash_collected_amt += amt
            elif m == "UPI":
                upi_collected_amt += amt
                digital_payments_amt += amt
            elif m == "CARD":
                card_collected_amt += amt
                digital_payments_amt += amt
            elif m == "OTHER":
                other_payments_amt += amt
    if cash_collected_amt == 0 and digital_payments_amt == 0 and total_sales > 0:
        cash_collected_amt = total_sales
    recon_variance = round(sum(float(r.get("variance") or 0) for r in scope_recons), 2)

    # Real fuel dispensed for today's shifts (meters + dispensing records without double counting)
    today_disp = sum(
        max(meter_disp_by_shift.get(sid_s, 0.0), disp_by_shift.get(sid_s, 0.0))
        for sid_s in today_shift_ids
    )
    if today_disp == 0:
        all_sids = set(meter_disp_by_shift.keys()) | set(disp_by_shift.keys())
        today_disp = sum(max(meter_disp_by_shift.get(sid_s, 0.0), disp_by_shift.get(sid_s, 0.0)) for sid_s in all_sids)
    total_disp = round(today_disp, 2)

    latest_dip_by_tank: Dict[str, Dict[str, Any]] = {}
    for dp in dips:
        if dp["tank_id"] not in latest_dip_by_tank:
            latest_dip_by_tank[dp["tank_id"]] = dp
    net_dip_var = sum(float(dp.get("variance_litres") or 0) for dp in latest_dip_by_tank.values())
    current_tank_stock = sum(
        float(latest_dip_by_tank[i["tank_id"]].get("measured_volume_litres"))
        if i["tank_id"] in latest_dip_by_tank and latest_dip_by_tank[i["tank_id"]].get("measured_volume_litres") is not None
        else float(i.get("closing_stock") or i.get("opening_stock") or 0)
        for i in invs
    )

    # Real hourly dispense trend bucketed from actual shift start times & dispensing records
    hourly_buckets = {"06:00": 0.0, "10:00": 0.0, "14:00": 0.0, "18:00": 0.0}
    target_shift_pool = today_shift_ids if today_shift_ids else (set(meter_disp_by_shift.keys()) | set(disp_by_shift.keys()))
    for sid_s in target_shift_pool:
        vol_s = max(meter_disp_by_shift.get(sid_s, 0.0), disp_by_shift.get(sid_s, 0.0))
        if vol_s <= 0:
            continue
        st_time = str((shift_by_id.get(sid_s) or {}).get("start_time") or "06:00")
        hr = int(st_time.split(":")[0]) if ":" in st_time and st_time.split(":")[0].isdigit() else 6
        if hr < 10:
            hourly_buckets["06:00"] += vol_s
        elif hr < 14:
            hourly_buckets["10:00"] += vol_s
        elif hr < 18:
            hourly_buckets["14:00"] += vol_s
        else:
            hourly_buckets["18:00"] += vol_s

    all_users = supabase.table("users").select("id, full_name, role, station_ids, assigned_stations, status").execute().data or []
    user_name_by_id = {u["id"]: (u.get("full_name") or u["id"]) for u in all_users}
    roster = []
    shift_attendants = set((active_shift.get("attendant_ids") or []) if active_shift else [])
    for u in all_users:
        sids = u.get("station_ids") or u.get("assigned_stations") or []
        if u.get("role") == "PUMP_OPERATOR" and (stationId in sids or u["id"] in shift_attendants):
            uid = u["id"]
            has_open = any(m.get("recorded_by") == uid and m.get("reading_type") == "OPENING" for m in meters)
            has_close = any(m.get("recorded_by") == uid and m.get("reading_type") == "CLOSING" for m in meters)
            op_recons = [r for r in scope_recons if r.get("recorded_by") == uid]
            op_total = sum(float(r.get("recorded_amount") or 0) for r in op_recons)
            op_cash_m = 0.0
            op_upi_m = 0.0
            op_card_m = 0.0
            op_other_m = 0.0
            for rec_item in op_recons:
                for pb in (rec_item.get("payment_breakdown") or []):
                    m_name = str(pb.get("method") or "").upper()
                    amt_val = float(pb.get("amount") or 0)
                    if m_name == "CASH":
                        op_cash_m += amt_val
                    elif m_name == "UPI":
                        op_upi_m += amt_val
                    elif m_name == "CARD":
                        op_card_m += amt_val
                    elif m_name == "OTHER":
                        op_other_m += amt_val
            roster.append(
                {
                    "operatorId": uid,
                    "operatorName": u.get("full_name") or uid,
                    "bay": "Bay A (Dispenser 01)",
                    "nozzles": f"{nozzle_count} Nozzles",
                    "openingSubmitted": has_open,
                    "closingSubmitted": has_close,
                    "cashCollected": round(op_total, 2),
                    "cashAmount": round(op_cash_m, 2),
                    "upiAmount": round(op_upi_m, 2),
                    "cardAmount": round(op_card_m, 2),
                    "otherAmount": round(op_other_m, 2),
                    "status": u.get("status") or "Active",
                }
            )

    payment_collections = []
    for r in sorted(scope_recons, key=lambda row: str(row.get("updated_at") or row.get("created_at") or ""), reverse=True):
        sh_info = shift_by_id.get(r.get("shift_id") or "") or {}
        tags = r.get("sales_record_ids") or []
        is_lub = str(r.get("id") or "").startswith("pr-lub-") or "LUBRICANTS" in tags
        is_fuel = "FUEL" in tags
        pb_map = {"CASH": 0.0, "UPI": 0.0, "CARD": 0.0, "OTHER": 0.0}
        for pb in (r.get("payment_breakdown") or []):
            m_key = str(pb.get("method") or "").upper()
            if m_key in pb_map:
                pb_map[m_key] += float(pb.get("amount") or 0)
        rec_by = r.get("recorded_by") or ""
        payment_collections.append(
            {
                "id": r["id"],
                "shiftId": r.get("shift_id") or "",
                "shiftCode": sh_info.get("shift_code") or r.get("shift_id") or "Shift",
                "saleDate": sh_info.get("shift_date") or str(r.get("created_at") or "")[:10],
                "scope": "Lubricants" if is_lub else ("Fuel" if is_fuel else "Shift"),
                "attendantId": rec_by,
                "attendantName": user_name_by_id.get(rec_by, rec_by or "Attendant"),
                "cashAmount": round(pb_map["CASH"], 2),
                "upiAmount": round(pb_map["UPI"], 2),
                "cardAmount": round(pb_map["CARD"], 2),
                "otherAmount": round(pb_map["OTHER"], 2),
                "expectedAmount": round(float(r.get("expected_amount") or 0), 2),
                "recordedAmount": round(float(r.get("recorded_amount") or 0), 2),
                "variance": round(float(r.get("variance") or 0), 2),
                "status": r.get("status") or "Draft",
                "notes": r.get("notes"),
            }
        )

    alerts = [
        {
            "id": n["id"],
            "title": n["title"],
            "description": n["message"],
            "severity": "critical" if n.get("severity") == "CRITICAL" else ("warning" if n.get("severity") == "WARNING" else "info"),
            "category": "compliance" if "DOCUMENT" in (n.get("type") or "") else ("reconciliation" if "SHIFT" in (n.get("type") or "") else "inventory"),
            "timestamp": n.get("created_at") or datetime.now(timezone.utc).isoformat(),
            "actionLabel": "Inspect",
            "actionHref": n.get("action_url") or "/manager/operations",
            "stationId": n.get("station_id"),
        }
        for n in notifs
    ]

    activities = [
        {
            "id": a["id"],
            "title": f"{(a.get('entity_type') or 'SYSTEM').replace('_', ' ').title()} {a.get('action', '').title()}",
            "description": a["description"],
            "timestamp": a.get("performed_at") or datetime.now(timezone.utc).isoformat(),
            "actorName": a.get("performed_by") or "Manager",
            "type": "delivery" if a.get("entity_type") == "FUEL_RECEIPT" else ("shift_close" if a.get("entity_type") == "SHIFT" else "audit"),
            "status": "Active",
        }
        for a in audits
    ]

    return {
        "stationId": stationId,
        "stationName": st_name,
        "activeShift": {
            "id": active_shift["id"] if active_shift else "sh-none",
            "shiftCode": active_shift.get("shift_code", "Shift A") if active_shift else "Shift A",
            "startTime": active_shift.get("start_time", "06:00") if active_shift else "06:00",
            "endTime": active_shift.get("end_time", "14:00") if active_shift else "14:00",
            "managerName": "Station Manager",
            "attendantCount": len(roster),
            "activeNozzlesCount": nozzle_count,
            "totalFuelDispensedLitres": total_disp,
            "grossSalesAmount": effective_today_sales,
            "cashCollectedAmount": round(cash_collected_amt, 2),
            "upiCollectedAmount": round(upi_collected_amt, 2),
            "cardCollectedAmount": round(card_collected_amt, 2),
            "digitalPaymentsAmount": round(digital_payments_amt, 2),
            "creditSalesAmount": round(other_payments_amt, 2),
            "varianceAmount": recon_variance,
            "lubricantSalesAmount": lub_sales_total,
            "status": "Active" if active_shift else "Inactive",
        },
        "metrics": {
            "todaySales": {
                "id": "mgr-sales",
                "title": "Today's Sales",
                "value": _fmt_inr(effective_today_sales),
                "rawNumericValue": effective_today_sales,
                **({"secondaryValue": f"Incl. {_fmt_inr(lub_sales_total)} lubs"} if lub_sales_total > 0 else {}),
            },
            "fuelDispensed": {"id": "mgr-disp", "title": "Fuel Dispensed", "value": f"{total_disp:,.0f} L", "rawNumericValue": total_disp},
            "openingDipStock": {"id": "mgr-stock", "title": "Tank Stock", "value": f"{current_tank_stock:,.0f} L", "rawNumericValue": current_tank_stock},
            "activeAttendants": {"id": "mgr-att", "title": "Active Attendants", "value": str(len(roster))},
            "cashReconciled": {
                "id": "mgr-cash",
                "title": "Reconciled",
                "value": _fmt_inr(reconciled_sales),
                "rawNumericValue": reconciled_sales,
                **({"secondaryValue": f"{pending_recon_count} pending review"} if pending_recon_count > 0 else {}),
            },
            "dipVariance": {"id": "mgr-var", "title": "Dip Variance", "value": f"{net_dip_var:+.0f} L", "rawNumericValue": net_dip_var},
        },
        "hourlyDispenseTrend": [
            {"label": lbl, "value": round(val)}
            for lbl, val in hourly_buckets.items()
        ],
        "tanks": [
            {
                "id": i["tank_id"],
                "tankName": tank_names.get(i["tank_id"], i["tank_id"]),
                "fuelGrade": (i.get("fuel_type") or {}).get("code") or "MS",
                "capacityLitres": float(i.get("tank_capacity") or 0),
                "currentVolumeLitres": float(i.get("closing_stock") or 0),
                "percentageFull": float(i.get("stock_level_percentage") or 0),
                "waterLevelMm": float(latest_dip_by_tank.get(i["tank_id"], {}).get("water_level_mm") or 0),
                "lastDipCm": float(latest_dip_by_tank.get(i["tank_id"], {}).get("dip_level_cm") or 0),
                "lastMeasuredAt": i.get("last_updated_at") or datetime.now(timezone.utc).isoformat(),
                "status": "Critical" if i.get("stock_status") == "Critical" else ("Low" if i.get("stock_status") == "Low" else "Normal"),
            }
            for i in invs
        ],
        "attendantRoster": roster,
        "paymentCollections": payment_collections,
        "alerts": alerts,
        "recentActivities": activities,
        "lastRefreshedAt": datetime.now(timezone.utc).strftime("%H:%M"),
    }


@router.get("/dashboard/attendant")
def get_attendant_dashboard(
    operatorId: Optional[str] = Query(default=None),
    current_user: Dict[str, Any] = Depends(require_roles("PUMP_OPERATOR")),
):
    uid = current_user["id"]
    if operatorId and operatorId != uid:
        raise HTTPException(status_code=403, detail="You can only view your own attendant dashboard.")
    station_ids = current_user.get("assigned_stations") or current_user.get("station_ids") or []
    sid = station_ids[0] if station_ids else "__unassigned__"
    if station_ids:
        require_station_access(sid, current_user)
    st_rows = supabase.table("stations").select("name, code").eq("id", sid).limit(1).execute().data or []
    st_name = st_rows[0]["name"] if st_rows else "No station assigned"
    st_code = st_rows[0]["code"] if st_rows else ""

    all_shifts = supabase.table("shifts").select("*").eq("station_id", sid).order("shift_date", desc=True).execute().data or []

    def _matches_attendant(s: Dict[str, Any]) -> bool:
        ids = s.get("attendant_ids") or []
        legacy_aliases = {
            "usr-attendant-01": "usr-op-01",
            "usr-op-01": "usr-attendant-01",
        }
        return uid in ids or legacy_aliases.get(uid) in ids

    attendant_shifts = [s for s in all_shifts if _matches_attendant(s)]
    if operatorId or current_user.get("role") == "PUMP_OPERATOR":
        shifts = attendant_shifts
    else:
        shifts = attendant_shifts or all_shifts
    active_shift = next((s for s in shifts if s.get("status") == "Open"), shifts[0] if shifts else None)
    active_shift_id = active_shift["id"] if active_shift else None

    dispensers = supabase.table("dispensers").select("*").eq("station_id", sid).order("dispenser_number").execute().data or []
    nozzles = supabase.table("nozzles").select("*").eq("station_id", sid).order("nozzle_number").execute().data or []
    if active_shift_id:
        meters = (
            supabase.table("meter_readings")
            .select("*")
            .eq("station_id", sid)
            .eq("shift_id", active_shift_id)
            .execute()
            .data
            or []
        )
        disps = (
            supabase.table("fuel_dispensing_records")
            .select("*")
            .eq("station_id", sid)
            .eq("shift_id", active_shift_id)
            .order("recorded_at", desc=True)
            .execute()
            .data
            or []
        )
        recons = (
            supabase.table("payment_reconciliations")
            .select("*")
            .eq("station_id", sid)
            .eq("shift_id", active_shift_id)
            .execute()
            .data
            or []
        )
        lubs = (
            supabase.table("lubricant_sales")
            .select("*")
            .eq("station_id", sid)
            .eq("shift_id", active_shift_id)
            .order("updated_at", desc=True)
            .execute()
            .data
            or []
        )
    else:
        meters = []
        disps = []
        recons = []
        lubs = []

    primary_disp = dispensers[0] if dispensers else None
    disp_name_map = {d["id"]: d.get("name") or d.get("dispenser_number") for d in dispensers}
    assigned_nozzles = []
    for nz in nozzles:
        if primary_disp and nz.get("dispenser_id") != primary_disp["id"]:
            continue
        nz_id = nz["id"]
        op_meter = next((m for m in meters if m.get("nozzle_id") == nz_id and m.get("reading_type") == "OPENING"), None)
        cl_meter = next((m for m in meters if m.get("nozzle_id") == nz_id and m.get("reading_type") == "CLOSING"), None)
        disp_rec = next((d for d in disps if d.get("nozzle_id") == nz_id), None)

        opening_val = float(op_meter["reading_value"]) if op_meter else (float(disp_rec["opening_reading_value"]) if disp_rec and disp_rec.get("opening_reading_value") is not None else 0.0)
        closing_val = float(cl_meter["reading_value"]) if cl_meter else (float(disp_rec["closing_reading_value"]) if disp_rec and disp_rec.get("closing_reading_value") is not None else None)
        sold_vol = float(disp_rec["dispensed_quantity"]) if disp_rec and disp_rec.get("dispensed_quantity") is not None else ((closing_val - opening_val) if closing_val is not None else None)

        ft = nz.get("fuel_type") or {}
        disp_label = disp_name_map.get(nz.get("dispenser_id"), "Dispenser 01")
        assigned_nozzles.append(
            {
                "id": nz_id,
                "nozzleName": f"Nozzle {nz['nozzle_number']} ({disp_label})",
                "fuelGrade": ft.get("name") or ft.get("code") or "MS (Petrol)",
                "openingMeterReading": opening_val,
                "closingMeterReading": closing_val,
                "salesVolumeLitres": sold_vol,
                "status": "Verified" if (cl_meter and cl_meter.get("status") == "Verified") else ("Submitted" if (cl_meter and cl_meter.get("status") == "Submitted") else "Active"),
            }
        )

    cash_total = 0.0
    upi_total = 0.0
    card_total = 0.0
    handover_submitted = False
    handover_verified = False
    for rec in recons:
        if rec.get("status") in {"Submitted", "Under Reconciliation", "Reconciled"}:
            handover_submitted = True
        if rec.get("status") == "Reconciled":
            handover_verified = True
        for item in (rec.get("payment_breakdown") or []):
            m = str(item.get("method") or "").upper()
            amt = float(item.get("amount") or 0)
            if m == "CASH":
                cash_total += amt
            elif m == "UPI":
                upi_total += amt
            elif m == "CARD":
                card_total += amt

    vol = sum(float(d.get("dispensed_quantity") or 0) for d in disps)
    gross = sum(float(d.get("gross_amount") or 0) for d in disps)
    lub_rev = round(sum(float(l.get("total_amount") or 0) for l in lubs), 2)
    total_cash_display = cash_total if (cash_total + upi_total + card_total) > 0 else round(gross + lub_rev, 2)

    recent_slips = []
    for d in disps[:5]:
        ft = d.get("fuel_type") or {}
        recent_slips.append(
            {
                "id": d["id"],
                "time": (d.get("recorded_at") or "")[11:16] or "Today",
                "fuelGrade": ft.get("name") or ft.get("code") or "MS",
                "volumeLitres": float(d.get("dispensed_quantity") or 0),
                "amount": float(d.get("gross_amount") or 0),
                "paymentMode": "Cash",
            }
        )
    for l in lubs[:3]:
        recent_slips.append(
            {
                "id": l["id"],
                "time": l.get("sale_date") or "Today",
                "fuelGrade": l.get("product_name") or "Lubricant",
                "volumeLitres": float(l.get("sold_qty") or 0),
                "amount": float(l.get("total_amount") or 0),
                "paymentMode": "Cash",
            }
        )

    return {
        "operatorId": uid,
        "operatorName": current_user.get("full_name") or current_user.get("name") or "Attendant",
        "stationName": st_name,
        "stationCode": st_code,
        "currentShift": {
            "shiftCode": active_shift.get("shift_code", "SH-01") if active_shift else "SH-01",
            "timing": f"{active_shift.get('start_time', '06:00')} - {active_shift.get('end_time', '14:00')}" if active_shift else "06:00 - 14:00",
            "status": "Active" if active_shift else "Inactive",
            "elapsedTime": active_shift.get("status", "Open") if active_shift else "Scheduled",
        },
        "dutyAssignment": {
            "operatorId": uid,
            "operatorName": current_user.get("full_name") or "Attendant",
            "shiftCode": active_shift.get("shift_code", "SH-01") if active_shift else "SH-01",
            "stationName": st_name,
            "dispenserBay": primary_disp.get("name") if primary_disp else "Forecourt Bay",
            "assignedNozzles": assigned_nozzles,
            "totalCashCollected": total_cash_display,
            "totalUpiCollected": upi_total,
            "totalCardCollected": card_total,
            "handoverSubmitted": handover_submitted,
            "handoverVerified": handover_verified,
        },
        "metrics": {
            "myVolumeDispensed": {"id": "att-vol", "title": "My Volume", "value": f"{vol:,.0f} L", "rawNumericValue": vol},
            "totalVehiclesServed": {"id": "att-veh", "title": "Entries Logged", "value": str(len(disps) + len(lubs)), "rawNumericValue": len(disps) + len(lubs)},
            "cashInHand": {"id": "att-cash", "title": "Cash In Hand", "value": _fmt_inr(total_cash_display), "rawNumericValue": total_cash_display},
            "digitalSlipPayments": {"id": "att-dig", "title": "Digital Payments", "value": _fmt_inr(upi_total + card_total), "rawNumericValue": upi_total + card_total},
        },
        "recentSlips": recent_slips,
        "alerts": [],
        "lastRefreshedAt": datetime.now(timezone.utc).strftime("%H:%M"),
    }


@router.get("/dashboard/control")
def get_control_dashboard(_user: Dict[str, Any] = Depends(get_current_user)):
    cached = cache_get("insights:dashboard:control")
    if cached is not None:
        return cached
    orgs = supabase.table("organizations").select("*").execute().data or []
    stations = supabase.table("stations").select("id, status").execute().data or []
    users = supabase.table("users").select("id, status").execute().data or []
    subs = supabase.table("organization_subscriptions").select("status").execute().data or []
    issues = supabase.table("support_issues").select("status").execute().data or []
    audits = supabase.table("audit_logs").select("*").order("performed_at", desc=True).limit(10).execute().data or []

    return {
        "metrics": {
            "activeDealers": {"id": "ctrl-orgs", "title": "Active Organizations", "value": str(sum(1 for o in orgs if o.get("status") == "Active"))},
            "connectedStations": {"id": "ctrl-stns", "title": "Connected Stations", "value": str(len(stations))},
            "totalPlatformUsers": {"id": "ctrl-users", "title": "Platform Users", "value": str(len(users))},
            "activeSubscriptions": {"id": "ctrl-subs", "title": "Active Subscriptions", "value": str(len(subs) or len(orgs))},
            "dailyTelemetryEvents": {"id": "ctrl-logs", "title": "Audit Events", "value": str(len(audits))},
            "openSupportIssues": {"id": "ctrl-issues", "title": "Open Support Issues", "value": str(sum(1 for i in issues if i.get("status") not in {"RESOLVED", "CLOSED"}))},
        },
        "platformGrowthTrend": [{"label": "Current", "value": len(orgs)}],
        "subscriptionTierBreakdown": [{"label": "Growth", "value": len(orgs)}],
        "recentDealers": [
            {
                "id": o["id"],
                "orgName": o["name"],
                "ownerName": o["contact_person"],
                "stationsCount": int(o.get("station_count") or 0),
                "plan": "Enterprise" if o.get("subscription_plan") == "Enterprise" else ("Starter" if o.get("subscription_plan") == "Starter" else "Standard"),
                "status": "Active" if o.get("status") == "Active" else "Inactive",
                "joinedAt": (o.get("created_at") or "")[:10],
            }
            for o in orgs[:5]
        ],
        "alerts": [],
        "auditLogs": [],
        "lastRefreshedAt": datetime.now(timezone.utc).strftime("%H:%M"),
    }


def _cache_control_result(result: Dict[str, Any]) -> Dict[str, Any]:
    cache_set("insights:dashboard:control", result, ttl_seconds=30)
    return result
