import { FuelPrice, FuelPriceRevision, FuelPriceUpdateFormData } from "@/types/fuel-price";
import { MOCK_FUEL_TYPES } from "@/mocks/dispensers/dispenserMockData";
import { apiFetch } from "@/lib/api/client";

export interface IFuelPriceService {
  getStationFuelPrices(stationId: string): Promise<FuelPrice[]>;
  getPriceRevisions(stationId: string, fuelTypeId?: string): Promise<FuelPriceRevision[]>;
  updateFuelPrices(data: FuelPriceUpdateFormData): Promise<FuelPrice[]>;
}

function toFuelPrice(row: Record<string, unknown>): FuelPrice {
  return {
    id: row.id as string,
    stationId: (row.station_id ?? row.stationId) as string,
    fuelType: row.fuel_type as FuelPrice["fuelType"],
    unit: row.unit as FuelPrice["unit"],
    currentPrice: Number(row.current_price ?? row.currentPrice),
    previousPrice: Number(row.previous_price ?? row.previousPrice),
    priceChange: Number(row.price_change ?? row.priceChange),
    effectiveFrom: (row.effective_from ?? row.effectiveFrom) as string,
    updatedBy: (row.updated_by ?? row.updatedBy) as string,
    updatedByName: (row.updated_by_name ?? row.updatedByName) as string,
    referenceNote: (row.reference_note ?? row.referenceNote) as string | undefined,
    updatedAt: (row.updated_at ?? row.updatedAt) as string,
  };
}

function toRevision(row: Record<string, unknown>): FuelPriceRevision {
  return {
    id: row.id as string,
    stationId: (row.station_id ?? row.stationId) as string,
    fuelType: row.fuel_type as FuelPriceRevision["fuelType"],
    unit: row.unit as FuelPriceRevision["unit"],
    oldPrice: Number(row.old_price ?? row.oldPrice),
    newPrice: Number(row.new_price ?? row.newPrice),
    changeAmount: Number(row.change_amount ?? row.changeAmount),
    changePercent: Number(row.change_percent ?? row.changePercent),
    effectiveFrom: (row.effective_from ?? row.effectiveFrom) as string,
    updatedBy: (row.updated_by ?? row.updatedBy) as string,
    updatedByName: (row.updated_by_name ?? row.updatedByName) as string,
    reason: row.reason as string,
    createdAt: (row.created_at ?? row.createdAt) as string,
  };
}

async function api(path: string, options?: RequestInit) {
  return apiFetch<any>(path, options);
}

class FastAPIFuelPriceService implements IFuelPriceService {
  async getStationFuelPrices(stationId: string): Promise<FuelPrice[]> {
    const data = await api(`/fuel-prices?stationId=${stationId}`);
    if (data && data.length > 0) return data.map(toFuelPrice);
    const now = new Date().toISOString();
    return MOCK_FUEL_TYPES.slice(0, 3).map((ft, idx) => ({
      id: `fp-${stationId}-${ft.id}`, stationId, fuelType: ft, unit: "Litres" as const,
      currentPrice: idx === 0 ? 96.72 : idx === 1 ? 89.62 : 104.5,
      previousPrice: idx === 0 ? 96.72 : idx === 1 ? 89.62 : 104.5,
      priceChange: 0, effectiveFrom: now, updatedBy: "usr-mgr-01",
      updatedByName: "Station Manager", updatedAt: now,
    }));
  }

  async getPriceRevisions(stationId: string, fuelTypeId?: string): Promise<FuelPriceRevision[]> {
    const params = new URLSearchParams({ stationId });
    if (fuelTypeId && fuelTypeId !== "ALL") params.set("fuelTypeId", fuelTypeId);
    const data = await api(`/fuel-prices/revisions?${params}`);
    return data.map(toRevision);
  }

  async updateFuelPrices(data: FuelPriceUpdateFormData): Promise<FuelPrice[]> {
    const now = new Date().toISOString();
    const existing = await this.getStationFuelPrices(data.stationId);
    const updated: FuelPrice[] = [];

    for (const item of data.updates) {
      if (isNaN(item.newPrice) || item.newPrice <= 0) continue;
      const rounded = Math.round(item.newPrice * 100) / 100;
      const price = existing.find((p) => p.fuelType.id === item.fuelTypeId);
      if (!price) continue;
      if (price.currentPrice === rounded) { updated.push(price); continue; }

      const row = await api(`/fuel-prices/${price.id}`, {
        method: "PUT",
        body: JSON.stringify({
          newPrice: rounded,
          effectiveFrom: data.effectiveFrom || now,
          updatedBy: data.updatedBy,
          updatedByName: data.updatedByName,
          reason: data.reason,
        }),
      });
      if (row) updated.push(toFuelPrice(row));
    }
    return updated;
  }
}

export const fuelPriceService: IFuelPriceService = new FastAPIFuelPriceService();
