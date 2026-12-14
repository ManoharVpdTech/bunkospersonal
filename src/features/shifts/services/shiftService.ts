import { Shift, ShiftFormData, ShiftFilter, ShiftSummaryMetrics } from "@/types/shift";
import { apiFetch } from "@/lib/api/client";

export interface IShiftService {
  getShifts(filter?: ShiftFilter): Promise<Shift[]>;
  getShiftById(shiftId: string): Promise<Shift | null>;
  createShift(data: ShiftFormData): Promise<Shift>;
  updateShift(shiftId: string, data: ShiftFormData): Promise<Shift>;
  startShift(shiftId: string): Promise<Shift>;
  submitShift(shiftId: string, notes?: string): Promise<Shift>;
  beginVerification(shiftId: string): Promise<Shift>;
  verifyShift(shiftId: string, notes?: string): Promise<Shift>;
  returnShiftForRevision(shiftId: string, notes: string): Promise<Shift>;
  closeShift(shiftId: string): Promise<Shift>;
  cancelShift(shiftId: string, reason?: string): Promise<Shift>;
  getShiftSummary(filter?: { stationId?: string }): Promise<ShiftSummaryMetrics>;
}

function toShift(row: Record<string, unknown>): Shift {
  return {
    id: row.id as string,
    stationId: (row.station_id ?? row.stationId) as string,
    shiftCode: (row.shift_code ?? row.shiftCode) as string,
    name: row.name as string,
    shiftDate: (row.shift_date ?? row.shiftDate) as string,
    startTime: (row.start_time ?? row.startTime) as string,
    endTime: (row.end_time ?? row.endTime) as string,
    status: row.status as Shift["status"],
    managerId: (row.manager_id ?? row.managerId) as string,
    attendantIds: ((row.attendant_ids ?? row.attendantIds) as string[]) || [],
    notes: row.notes as string | undefined,
    createdAt: (row.created_at ?? row.createdAt) as string,
    updatedAt: (row.updated_at ?? row.updatedAt) as string,
    startedAt: (row.started_at ?? row.startedAt) as string | undefined,
    submittedAt: (row.submitted_at ?? row.submittedAt) as string | undefined,
    verifiedAt: (row.verified_at ?? row.verifiedAt) as string | undefined,
    closedAt: (row.closed_at ?? row.closedAt) as string | undefined,
    cancelledAt: (row.cancelled_at ?? row.cancelledAt) as string | undefined,
  };
}

async function api(path: string, options?: RequestInit) {
  return apiFetch<any>(path, options);
}

class FastAPIShiftService implements IShiftService {
  async getShifts(filter?: ShiftFilter): Promise<Shift[]> {
    const params = new URLSearchParams();
    if (filter?.stationId && filter.stationId !== "ALL") params.set("stationId", filter.stationId);
    if (filter?.status && filter.status !== "ALL") params.set("status", filter.status);
    if (filter?.date) params.set("date", filter.date);
    if (filter?.managerId) params.set("managerId", filter.managerId);
    if (filter?.attendantId) params.set("attendantId", filter.attendantId);
    if (filter?.search) params.set("search", filter.search);
    const data = await api(`/shifts?${params}`);
    return data.map(toShift);
  }

  async getShiftById(shiftId: string): Promise<Shift | null> {
    try {
      const data = await api(`/shifts/${shiftId}`);
      return toShift(data);
    } catch { return null; }
  }

  async createShift(data: ShiftFormData): Promise<Shift> {
    const row = await api("/shifts", { method: "POST", body: JSON.stringify(data) });
    return toShift(row);
  }

  async updateShift(shiftId: string, data: ShiftFormData): Promise<Shift> {
    const row = await api(`/shifts/${shiftId}`, { method: "PUT", body: JSON.stringify(data) });
    return toShift(row);
  }

  async startShift(shiftId: string): Promise<Shift> {
    return toShift(await api(`/shifts/${shiftId}/start`, { method: "PATCH" }));
  }

  async submitShift(shiftId: string, notes?: string): Promise<Shift> {
    return toShift(await api(`/shifts/${shiftId}/submit`, { method: "PATCH", body: JSON.stringify({ notes }) }));
  }

  async beginVerification(shiftId: string): Promise<Shift> {
    return toShift(await api(`/shifts/${shiftId}/begin-verification`, { method: "PATCH" }));
  }

  async verifyShift(shiftId: string, notes?: string): Promise<Shift> {
    return toShift(await api(`/shifts/${shiftId}/verify`, { method: "PATCH", body: JSON.stringify({ notes }) }));
  }

  async returnShiftForRevision(shiftId: string, notes: string): Promise<Shift> {
    return toShift(await api(`/shifts/${shiftId}/return`, { method: "PATCH", body: JSON.stringify({ notes }) }));
  }

  async closeShift(shiftId: string): Promise<Shift> {
    return toShift(await api(`/shifts/${shiftId}/close`, { method: "PATCH" }));
  }

  async cancelShift(shiftId: string, reason?: string): Promise<Shift> {
    return toShift(await api(`/shifts/${shiftId}/cancel`, { method: "PATCH", body: JSON.stringify({ reason }) }));
  }

  async getShiftSummary(filter?: { stationId?: string }): Promise<ShiftSummaryMetrics> {
    const params = new URLSearchParams();
    if (filter?.stationId && filter.stationId !== "ALL") params.set("stationId", filter.stationId);
    return api(`/shifts/summary?${params}`);
  }
}

export const shiftService: IShiftService = new FastAPIShiftService();
