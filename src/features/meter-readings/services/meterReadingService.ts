import {
  MeterReading,
  MeterReadingStatus,
  MeterReadingType,
  ShiftMeterReadingsFormData,
  MeterReadingFilter,
  MeterReadingSummaryMetrics,
} from "@/types/meter-reading";
import { apiFetch } from "@/lib/api/client";

export interface NozzleMeterPair {
  nozzleId: string;
  dispenserId: string;
  opening?: MeterReading;
  closing?: MeterReading;
  volumeDispensed: number | null;
  pumpTestingLitres: number;
  actualSalesLitres: number | null;
}

export interface ShiftMeterGroup {
  shiftId: string;
  stationId: string;
  nozzles: NozzleMeterPair[];
  totalVolumeDispensed: number;
  totalPumpTesting: number;
  totalActualSales: number;
  pairedCount: number;
  hasNegativeAnomaly: boolean;
  aggregateStatus: MeterReadingStatus;
  pendingTarget: MeterReading | null;
  pendingOpening: MeterReading | null;
  pendingClosing: MeterReading | null;
  recordedByIds: string[];
  latestRecordedAt: string;
  representative: MeterReading;
}

const STATUS_PRIORITY: Record<MeterReadingStatus, number> = {
  Returned: 0,
  "Under Verification": 1,
  Submitted: 2,
  Draft: 3,
  Verified: 4,
};

export function pickAggregateMeterStatus(statuses: MeterReadingStatus[]): MeterReadingStatus {
  if (statuses.length === 0) return "Draft";
  return [...statuses].sort(
    (a, b) => (STATUS_PRIORITY[a] ?? 99) - (STATUS_PRIORITY[b] ?? 99)
  )[0];
}

export function groupMeterReadingsByShift(readings: MeterReading[]): ShiftMeterGroup[] {
  const byShift = new Map<string, MeterReading[]>();
  for (const r of readings) {
    const list = byShift.get(r.shiftId) || [];
    list.push(r);
    byShift.set(r.shiftId, list);
  }

  const groups: ShiftMeterGroup[] = [];
  for (const [shiftId, shiftReadings] of byShift.entries()) {
    const pairMap = new Map<string, NozzleMeterPair>();
    for (const r of shiftReadings) {
      const existing = pairMap.get(r.nozzleId);
      if (!existing) {
        pairMap.set(r.nozzleId, {
          nozzleId: r.nozzleId,
          dispenserId: r.dispenserId,
          opening: r.readingType === "OPENING" ? r : undefined,
          closing: r.readingType === "CLOSING" ? r : undefined,
          volumeDispensed: null,
          pumpTestingLitres: 0,
          actualSalesLitres: null,
        });
      } else {
        if (r.readingType === "OPENING" && !existing.opening) existing.opening = r;
        if (r.readingType === "CLOSING" && !existing.closing) existing.closing = r;
      }
    }

    const nozzles: NozzleMeterPair[] = [];
    let totalVolumeDispensed = 0;
    let totalPumpTesting = 0;
    let totalActualSales = 0;
    let pairedCount = 0;
    let hasNegativeAnomaly = false;

    for (const pair of pairMap.values()) {
      const vol =
        pair.opening && pair.closing
          ? Number((pair.closing.readingValue - pair.opening.readingValue).toFixed(2))
          : null;
      const rawTesting = Number((pair.closing?.pumpTestingLitres ?? 0).toFixed(2));
      const testing = vol !== null && vol > 0 ? Math.min(vol, Math.max(0, rawTesting)) : Math.max(0, rawTesting);
      const actual = vol !== null ? Number(Math.max(0, vol - testing).toFixed(2)) : null;
      if (vol !== null) {
        pairedCount += 1;
        if (vol < 0) hasNegativeAnomaly = true;
        else {
          totalVolumeDispensed += vol;
          totalPumpTesting += testing;
          totalActualSales += actual ?? 0;
        }
      }
      nozzles.push({
        ...pair,
        volumeDispensed: vol,
        pumpTestingLitres: Number(testing.toFixed(2)),
        actualSalesLitres: actual,
      });
    }

    const isPending = (r?: MeterReading) =>
      !!r && (r.status === "Submitted" || r.status === "Under Verification");

    const pendingClosing =
      shiftReadings.find((r) => r.readingType === "CLOSING" && isPending(r)) || null;
    const pendingOpening =
      shiftReadings.find((r) => r.readingType === "OPENING" && isPending(r)) || null;
    const pendingTarget = pendingClosing || pendingOpening;

    const latest = [...shiftReadings].sort(
      (a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()
    )[0];

    groups.push({
      shiftId,
      stationId: shiftReadings[0].stationId,
      nozzles,
      totalVolumeDispensed: Number(totalVolumeDispensed.toFixed(2)),
      totalPumpTesting: Number(totalPumpTesting.toFixed(2)),
      totalActualSales: Number(totalActualSales.toFixed(2)),
      pairedCount,
      hasNegativeAnomaly,
      aggregateStatus: pickAggregateMeterStatus(shiftReadings.map((r) => r.status)),
      pendingTarget,
      pendingOpening,
      pendingClosing,
      recordedByIds: Array.from(new Set(shiftReadings.map((r) => r.recordedBy))),
      latestRecordedAt: latest.recordedAt,
      representative: latest,
    });
  }

  return groups;
}

export interface IMeterReadingService {
  getReadings(filter?: MeterReadingFilter): Promise<MeterReading[]>;
  getReadingById(id: string): Promise<MeterReading | null>;
  getShiftReadings(shiftId: string, readingType?: MeterReadingType): Promise<MeterReading[]>;
  saveShiftReadings(data: ShiftMeterReadingsFormData): Promise<MeterReading[]>;
  submitShiftReadings(shiftId: string, readingType: MeterReadingType): Promise<MeterReading[]>;
  beginVerification(shiftId: string, readingType: MeterReadingType): Promise<MeterReading[]>;
  verifyShiftReadings(shiftId: string, readingType: MeterReadingType, verifiedBy: string, notes?: string): Promise<MeterReading[]>;
  returnShiftReadings(shiftId: string, readingType: MeterReadingType, reason: string): Promise<MeterReading[]>;
  getSummary(filter?: MeterReadingFilter): Promise<MeterReadingSummaryMetrics>;
}

function toReading(row: Record<string, unknown>): MeterReading {
  return {
    id: row.id as string,
    stationId: (row.station_id ?? row.stationId) as string,
    shiftId: (row.shift_id ?? row.shiftId) as string,
    dispenserId: (row.dispenser_id ?? row.dispenserId) as string,
    nozzleId: (row.nozzle_id ?? row.nozzleId) as string,
    readingType: (row.reading_type ?? row.readingType) as MeterReadingType,
    readingValue: Number(row.reading_value ?? row.readingValue),
    pumpTestingLitres: Number(row.pump_testing_litres ?? row.pumpTestingLitres ?? 0),
    recordedAt: (row.recorded_at ?? row.recordedAt) as string,
    recordedBy: (row.recorded_by ?? row.recordedBy) as string,
    status: row.status as MeterReading["status"],
    verifiedBy: (row.verified_by ?? row.verifiedBy) as string | undefined,
    verifiedAt: (row.verified_at ?? row.verifiedAt) as string | undefined,
    notes: row.notes as string | undefined,
    returnReason: (row.return_reason ?? row.returnReason) as string | undefined,
    createdAt: (row.created_at ?? row.createdAt) as string,
    updatedAt: (row.updated_at ?? row.updatedAt) as string,
  };
}

async function api<T>(path: string, options?: RequestInit): Promise<T> {
  return apiFetch<T>(path, options);
}

class FastAPIMeterReadingService implements IMeterReadingService {
  async getReadings(filter?: MeterReadingFilter): Promise<MeterReading[]> {
    const params = new URLSearchParams();
    if (filter?.stationId && filter.stationId !== "ALL") params.set("stationId", filter.stationId);
    if (filter?.shiftId && filter.shiftId !== "ALL") params.set("shiftId", filter.shiftId);
    if (filter?.readingType && filter.readingType !== "ALL") params.set("readingType", filter.readingType);
    if (filter?.status && filter.status !== "ALL") params.set("status", filter.status);
    if (filter?.dispenserId && filter.dispenserId !== "ALL") params.set("dispenserId", filter.dispenserId);
    const data = await api<Record<string, unknown>[]>(`/meter-readings?${params}`);
    return data.map(toReading);
  }

  async getReadingById(id: string): Promise<MeterReading | null> {
    try {
      return toReading(await api<Record<string, unknown>>(`/meter-readings/${id}`));
    } catch { return null; }
  }

  async getShiftReadings(shiftId: string, readingType?: MeterReadingType): Promise<MeterReading[]> {
    const params = readingType ? `?readingType=${readingType}` : "";
    const data = await api<Record<string, unknown>[]>(`/meter-readings/shift/${shiftId}${params}`);
    return data.map(toReading);
  }

  async saveShiftReadings(data: ShiftMeterReadingsFormData): Promise<MeterReading[]> {
    const rows = await api<Record<string, unknown>[]>("/meter-readings/save", { method: "POST", body: JSON.stringify(data) });
    return rows.map(toReading);
  }

  async submitShiftReadings(shiftId: string, readingType: MeterReadingType): Promise<MeterReading[]> {
    const rows = await api<Record<string, unknown>[]>(`/meter-readings/shift/${shiftId}/submit`, { method: "PATCH", body: JSON.stringify({ readingType }) });
    return rows.map(toReading);
  }

  async beginVerification(shiftId: string, readingType: MeterReadingType): Promise<MeterReading[]> {
    const rows = await api<Record<string, unknown>[]>(`/meter-readings/shift/${shiftId}/begin-verification`, { method: "PATCH", body: JSON.stringify({ readingType }) });
    return rows.map(toReading);
  }

  async verifyShiftReadings(shiftId: string, readingType: MeterReadingType, verifiedBy: string, notes?: string): Promise<MeterReading[]> {
    const rows = await api<Record<string, unknown>[]>(`/meter-readings/shift/${shiftId}/verify`, { method: "PATCH", body: JSON.stringify({ readingType, verifiedBy, notes }) });
    return rows.map(toReading);
  }

  async returnShiftReadings(shiftId: string, readingType: MeterReadingType, reason: string): Promise<MeterReading[]> {
    const rows = await api<Record<string, unknown>[]>(`/meter-readings/shift/${shiftId}/return`, { method: "PATCH", body: JSON.stringify({ readingType, reason }) });
    return rows.map(toReading);
  }

  async getSummary(filter?: MeterReadingFilter): Promise<MeterReadingSummaryMetrics> {
    const params = new URLSearchParams();
    if (filter?.stationId && filter.stationId !== "ALL") params.set("stationId", filter.stationId);
    return api<MeterReadingSummaryMetrics>(`/meter-readings/summary?${params}`);
  }
}

export const meterReadingService: IMeterReadingService = new FastAPIMeterReadingService();
