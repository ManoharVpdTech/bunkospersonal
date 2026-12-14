import {
  PaymentReconciliation,
  PaymentBreakdownItem,
  SalesFormData,
  SalesFilter,
  SalesSummaryMetrics,
  SaleRecord,
  ShiftExpectedBreakdown,
  ShiftReconciliationGroup,
  ReconciliationStatus,
  PaymentMethod,
} from "@/types/sales";
import { apiFetch } from "@/lib/api/client";

export type ReconciliationCategory = "Lubricants" | "Fuel" | "Shift";

export function getReconciliationCategory(
  rec: Pick<PaymentReconciliation, "id" | "salesRecordIds">
): ReconciliationCategory {
  if (rec.id.startsWith("pr-lub-") || rec.salesRecordIds?.includes("LUBRICANTS")) {
    return "Lubricants";
  }
  if (rec.salesRecordIds?.includes("FUEL")) {
    return "Fuel";
  }
  return "Shift";
}

const STATUS_PRIORITY: Record<ReconciliationStatus, number> = {
  Returned: 0,
  "Under Reconciliation": 1,
  Submitted: 2,
  Draft: 3,
  Reconciled: 4,
};

export function getAggregateReconciliationStatus(
  records: PaymentReconciliation[]
): ReconciliationStatus {
  if (records.length === 0) return "Draft";
  return [...records].sort(
    (a, b) => (STATUS_PRIORITY[a.status] ?? 99) - (STATUS_PRIORITY[b.status] ?? 99)
  )[0].status;
}

export function combinePaymentBreakdowns(
  records: PaymentReconciliation[]
): PaymentBreakdownItem[] {
  const totals = new Map<PaymentMethod, number>();
  for (const rec of records) {
    for (const item of rec.paymentBreakdown || []) {
      totals.set(item.method, (totals.get(item.method) ?? 0) + Number(item.amount || 0));
    }
  }
  return Array.from(totals.entries())
    .filter(([, amount]) => amount > 0)
    .map(([method, amount]) => ({ method, amount: Number(amount.toFixed(2)) }));
}

export function groupReconciliationsByShift(
  records: PaymentReconciliation[]
): ShiftReconciliationGroup[] {
  const byShift = new Map<string, PaymentReconciliation[]>();
  for (const rec of records) {
    const list = byShift.get(rec.shiftId) || [];
    list.push(rec);
    byShift.set(rec.shiftId, list);
  }

  const groups: ShiftReconciliationGroup[] = [];
  for (const [shiftId, shiftRecs] of byShift.entries()) {
    const lubricantsRec =
      shiftRecs.find((r) => getReconciliationCategory(r) === "Lubricants") || null;
    const fuelRec =
      shiftRecs.find((r) => getReconciliationCategory(r) !== "Lubricants") || null;

    const expectedAmount = Number(
      shiftRecs.reduce((s, r) => s + Number(r.expectedAmount || 0), 0).toFixed(2)
    );
    const recordedAmount = Number(
      shiftRecs.reduce((s, r) => s + Number(r.recordedAmount || 0), 0).toFixed(2)
    );
    const variance = Number(
      shiftRecs.reduce((s, r) => s + Number(r.variance || 0), 0).toFixed(2)
    );

    const sortedByTime = [...shiftRecs].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
    const createdSorted = [...shiftRecs].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

    groups.push({
      shiftId,
      stationId: shiftRecs[0].stationId,
      fuelRec,
      lubricantsRec,
      records: shiftRecs,
      expectedAmount,
      recordedAmount,
      variance,
      aggregateStatus: getAggregateReconciliationStatus(shiftRecs),
      recordedBy: fuelRec?.recordedBy || lubricantsRec?.recordedBy || shiftRecs[0].recordedBy,
      createdAt: createdSorted[0].createdAt,
      updatedAt: sortedByTime[0].updatedAt,
    });
  }

  return groups;
}

export interface ISalesService {
  getSales(filter?: SalesFilter): Promise<SaleRecord[]>;
  getSaleById(id: string): Promise<SaleRecord | null>;
  getShiftSales(shiftId: string): Promise<SaleRecord[]>;
  getReconciliations(filter?: SalesFilter): Promise<PaymentReconciliation[]>;
  getReconciliationByShift(shiftId: string, scope?: "fuel" | "lubricants"): Promise<PaymentReconciliation | null>;
  getShiftExpected(shiftId: string, stationId?: string): Promise<ShiftExpectedBreakdown>;
  saveSalesAndPayment(data: SalesFormData, recordedBy: string): Promise<PaymentReconciliation>;
  submitShiftReconciliation(shiftId: string, scope?: "fuel" | "lubricants"): Promise<PaymentReconciliation>;
  beginReconciliation(shiftId: string): Promise<PaymentReconciliation>;
  reconcileShift(shiftId: string, reconciledBy: string, notes?: string, reconciliationId?: string): Promise<PaymentReconciliation>;
  returnReconciliation(shiftId: string, reason: string, reconciliationId?: string): Promise<PaymentReconciliation>;
  getSummary(filter?: SalesFilter): Promise<SalesSummaryMetrics>;
}

function toReconciliation(row: Record<string, unknown>): PaymentReconciliation {
  return {
    id: row.id as string,
    stationId: (row.station_id ?? row.stationId) as string,
    shiftId: (row.shift_id ?? row.shiftId) as string,
    expectedAmount: Number(row.expected_amount ?? row.expectedAmount),
    recordedAmount: Number(row.recorded_amount ?? row.recordedAmount),
    variance: Number(row.variance),
    paymentBreakdown: ((row.payment_breakdown ?? row.paymentBreakdown) as PaymentBreakdownItem[]) || [],
    salesRecordIds: ((row.sales_record_ids ?? row.salesRecordIds) as string[]) || [],
    status: row.status as PaymentReconciliation["status"],
    recordedBy: (row.recorded_by ?? row.recordedBy) as string,
    reconciledBy: (row.reconciled_by ?? row.reconciledBy) as string | undefined,
    reconciledAt: (row.reconciled_at ?? row.reconciledAt) as string | undefined,
    returnReason: (row.return_reason ?? row.returnReason) as string | undefined,
    notes: row.notes as string | undefined,
    createdAt: (row.created_at ?? row.createdAt) as string,
    updatedAt: (row.updated_at ?? row.updatedAt) as string,
  };
}

async function api<T>(path: string, options?: RequestInit): Promise<T> {
  return apiFetch<T>(path, options);
}

class FastAPISalesService implements ISalesService {
  async getSales(): Promise<SaleRecord[]> { return []; }
  async getSaleById(): Promise<SaleRecord | null> { return null; }
  async getShiftSales(): Promise<SaleRecord[]> { return []; }

  async getReconciliations(filter?: SalesFilter): Promise<PaymentReconciliation[]> {
    const params = new URLSearchParams();
    if (filter?.stationId && filter.stationId !== "ALL") params.set("stationId", filter.stationId);
    if (filter?.shiftId && filter.shiftId !== "ALL") params.set("shiftId", filter.shiftId);
    if (filter?.status && filter.status !== "ALL") params.set("status", filter.status);
    const data = await api<Record<string, unknown>[]>(`/reconciliations?${params}`);
    return data.map(toReconciliation);
  }

  async getReconciliationByShift(shiftId: string, scope?: "fuel" | "lubricants"): Promise<PaymentReconciliation | null> {
    const qs = scope ? `?scope=${scope}` : "";
    const data = await api<Record<string, unknown> | null>(`/reconciliations/shift/${shiftId}${qs}`);
    return data ? toReconciliation(data) : null;
  }

  async getShiftExpected(shiftId: string, stationId?: string): Promise<ShiftExpectedBreakdown> {
    const params = new URLSearchParams();
    if (stationId) params.set("stationId", stationId);
    const qs = params.toString();
    return api<ShiftExpectedBreakdown>(`/reconciliations/shift/${shiftId}/expected${qs ? `?${qs}` : ""}`);
  }

  async saveSalesAndPayment(data: SalesFormData, recordedBy: string): Promise<PaymentReconciliation> {
    const row = await api<Record<string, unknown>>("/reconciliations/save", { method: "POST", body: JSON.stringify({ ...data, recordedBy }) });
    return toReconciliation(row);
  }

  async submitShiftReconciliation(shiftId: string, scope?: "fuel" | "lubricants"): Promise<PaymentReconciliation> {
    const qs = scope ? `?scope=${scope}` : "";
    return toReconciliation(await api<Record<string, unknown>>(`/reconciliations/shift/${shiftId}/submit${qs}`, { method: "PATCH" }));
  }

  async beginReconciliation(shiftId: string): Promise<PaymentReconciliation> {
    return toReconciliation(await api<Record<string, unknown>>(`/reconciliations/shift/${shiftId}/begin`, { method: "PATCH" }));
  }

  async reconcileShift(shiftId: string, reconciledBy: string, notes?: string, reconciliationId?: string): Promise<PaymentReconciliation> {
    return toReconciliation(await api<Record<string, unknown>>(`/reconciliations/shift/${shiftId}/reconcile`, { method: "PATCH", body: JSON.stringify({ reconciledBy, notes, reconciliationId }) }));
  }

  async returnReconciliation(shiftId: string, reason: string, reconciliationId?: string): Promise<PaymentReconciliation> {
    return toReconciliation(await api<Record<string, unknown>>(`/reconciliations/shift/${shiftId}/return`, { method: "PATCH", body: JSON.stringify({ reason, reconciliationId }) }));
  }

  async getSummary(filter?: SalesFilter): Promise<SalesSummaryMetrics> {
    const params = new URLSearchParams();
    if (filter?.stationId && filter.stationId !== "ALL") params.set("stationId", filter.stationId);
    return api<SalesSummaryMetrics>(`/reconciliations/summary?${params}`);
  }
}

export const salesService: ISalesService = new FastAPISalesService();
