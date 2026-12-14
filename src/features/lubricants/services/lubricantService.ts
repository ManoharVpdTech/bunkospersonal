import {
  LubricantCatalogInput,
  LubricantFilter,
  LubricantProduct,
  LubricantSaleEntry,
  LubricantSaleInput,
  LubricantSummaryMetrics,
} from "@/types/lubricants";
import {
  DEFAULT_LUBRICANT_CATALOG,
  LUBRICANT_SUGGESTIONS,
} from "@/mocks/lubricants/lubricantMockData";
import { apiFetch } from "@/lib/api/client";

export const LUBRICANTS_UPDATED_EVENT = "bunkos:lubricants-updated";

export interface LubricantShiftGroup {
  key: string;
  shiftId: string;
  shiftCode: string;
  saleDate: string;
  attendantId: string;
  attendantName: string;
  entries: LubricantSaleEntry[];
  totalItems: number;
  totalOpeningQty: number;
  totalClosingQty: number;
  totalSoldQty: number;
  totalLiquidMl: number;
  totalGreaseGrams: number;
  totalPacketsSold: number;
  totalRevenue: number;
  submittedCount: number;
  verifiedCount: number;
  returnedCount: number;
  draftCount: number;
  overallStatus: LubricantSaleEntry["status"];
}

export function groupLubricantEntriesByShift(
  entries: LubricantSaleEntry[]
): LubricantShiftGroup[] {
  const map = new Map<string, LubricantShiftGroup>();

  for (const entry of entries) {
    const key = `${entry.shiftId}::${entry.attendantId}`;
    let group = map.get(key);
    if (!group) {
      group = {
        key,
        shiftId: entry.shiftId,
        shiftCode: entry.shiftCode,
        saleDate: entry.saleDate,
        attendantId: entry.attendantId,
        attendantName: entry.attendantName,
        entries: [],
        totalItems: 0,
        totalOpeningQty: 0,
        totalClosingQty: 0,
        totalSoldQty: 0,
        totalLiquidMl: 0,
        totalGreaseGrams: 0,
        totalPacketsSold: 0,
        totalRevenue: 0,
        submittedCount: 0,
        verifiedCount: 0,
        returnedCount: 0,
        draftCount: 0,
        overallStatus: "Verified",
      };
      map.set(key, group);
    }

    group.entries.push(entry);
    group.totalItems += 1;
    group.totalOpeningQty += entry.openingQty;
    group.totalClosingQty += entry.closingQty;
    group.totalSoldQty += entry.soldQty;
    if (entry.baseUnit === "ml") {
      group.totalLiquidMl += entry.totalBaseQuantity;
    } else {
      group.totalGreaseGrams += entry.totalBaseQuantity;
    }
    if (entry.unitKind === "packets") {
      group.totalPacketsSold += entry.soldQty;
    }
    group.totalRevenue = Number((group.totalRevenue + entry.totalAmount).toFixed(2));

    if (entry.status === "Submitted") group.submittedCount += 1;
    else if (entry.status === "Verified") group.verifiedCount += 1;
    else if (entry.status === "Returned") group.returnedCount += 1;
    else group.draftCount += 1;
  }

  const groups = Array.from(map.values());
  for (const g of groups) {
    g.overallStatus =
      g.submittedCount > 0
        ? "Submitted"
        : g.returnedCount > 0
        ? "Returned"
        : g.draftCount > 0
        ? "Draft"
        : "Verified";
  }

  return groups.sort((a, b) => {
    const dateCmp = b.saleDate.localeCompare(a.saleDate);
    if (dateCmp !== 0) return dateCmp;
    return b.submittedCount - a.submittedCount;
  });
}

export function formatLubricantBaseQty(qty: number, unit: "ml" | "g"): string {
  if (unit === "ml") {
    if (qty >= 1000) {
      const litres = qty / 1000;
      return `${Number.isInteger(litres) ? litres : litres.toFixed(2)} L`;
    }
    return `${Math.round(qty)} ml`;
  }
  if (qty >= 1000) {
    const kg = qty / 1000;
    return `${Number.isInteger(kg) ? kg : kg.toFixed(2)} kg`;
  }
  return `${Math.round(qty)} g`;
}

export function formatLubricantEntryQty(
  entry: Pick<
    LubricantSaleEntry,
    "soldQty" | "unitKind" | "unitLabel" | "totalBaseQuantity" | "baseUnit"
  >
): string {
  if (entry.unitKind === "ml" || entry.unitKind === "g") {
    return formatLubricantBaseQty(entry.totalBaseQuantity, entry.baseUnit);
  }
  const baseFormatted = formatLubricantBaseQty(
    entry.totalBaseQuantity,
    entry.baseUnit
  );
  return `${entry.soldQty} ${entry.unitLabel} (${baseFormatted})`;
}

function notifyUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(LUBRICANTS_UPDATED_EVENT));
  }
}

function buildFilterParams(filter?: LubricantFilter): string {
  const params = new URLSearchParams();
  if (filter?.stationId && filter.stationId !== "ALL") params.set("stationId", filter.stationId);
  if (filter?.shiftId && filter.shiftId !== "ALL") params.set("shiftId", filter.shiftId);
  if (filter?.category && filter.category !== "ALL") params.set("category", filter.category);
  if (filter?.status && filter.status !== "ALL") params.set("status", filter.status);
  if (filter?.saleDate && filter.saleDate.trim()) params.set("saleDate", filter.saleDate.trim());
  if (filter?.attendantId && filter.attendantId !== "ALL") params.set("attendantId", filter.attendantId);
  if (filter?.search && filter.search.trim()) params.set("search", filter.search.trim());
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

class ApiLubricantService {
  private cachedCatalog: LubricantProduct[] = JSON.parse(
    JSON.stringify(DEFAULT_LUBRICANT_CATALOG)
  );

  getCatalog(): LubricantProduct[] {
    return this.cachedCatalog;
  }

  getSuggestions(): LubricantProduct[] {
    return LUBRICANT_SUGGESTIONS;
  }

  async fetchCatalog(): Promise<LubricantProduct[]> {
    const items = await apiFetch<LubricantProduct[]>("/lubricants/catalog");
    this.cachedCatalog = items;
    return items;
  }

  async addCatalogProduct(input: LubricantCatalogInput): Promise<LubricantProduct> {
    const created = await apiFetch<LubricantProduct>("/lubricants/catalog", {
      method: "POST",
      body: JSON.stringify(input),
    });
    this.cachedCatalog = [created, ...this.cachedCatalog];
    notifyUpdated();
    return created;
  }

  async updateCatalogProduct(
    id: string,
    input: LubricantCatalogInput
  ): Promise<LubricantProduct> {
    const updated = await apiFetch<LubricantProduct>(
      `/lubricants/catalog/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify(input),
      }
    );
    this.cachedCatalog = this.cachedCatalog.map((item) =>
      item.id === id ? updated : item
    );
    notifyUpdated();
    return updated;
  }

  async deleteCatalogProduct(id: string): Promise<void> {
    await apiFetch<{ success: boolean }>(
      `/lubricants/catalog/${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    this.cachedCatalog = this.cachedCatalog.filter((p) => p.id !== id);
    notifyUpdated();
  }

  async getEntries(filter?: LubricantFilter): Promise<LubricantSaleEntry[]> {
    return apiFetch<LubricantSaleEntry[]>(`/lubricants/entries${buildFilterParams(filter)}`);
  }

  async saveOrUpdateBatch(
    inputs: LubricantSaleInput[],
    submitToManager: boolean
  ): Promise<LubricantSaleEntry[]> {
    const saved = await apiFetch<LubricantSaleEntry[]>("/lubricants/entries/batch", {
      method: "POST",
      body: JSON.stringify({ entries: inputs, submitToManager }),
    });
    notifyUpdated();
    return saved;
  }

  async deleteEntry(id: string): Promise<void> {
    await apiFetch<{ success: boolean }>(
      `/lubricants/entries/${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    notifyUpdated();
  }

  async verifyEntry(
    id: string,
    verifiedBy: string,
    managerNotes?: string
  ): Promise<LubricantSaleEntry | null> {
    const updated = await apiFetch<LubricantSaleEntry>(
      `/lubricants/entries/${encodeURIComponent(id)}/verify`,
      {
        method: "PATCH",
        body: JSON.stringify({ verifiedBy, managerNotes }),
      }
    );
    notifyUpdated();
    return updated;
  }

  async returnEntry(
    id: string,
    managerNotes: string
  ): Promise<LubricantSaleEntry | null> {
    const updated = await apiFetch<LubricantSaleEntry>(
      `/lubricants/entries/${encodeURIComponent(id)}/return`,
      {
        method: "PATCH",
        body: JSON.stringify({ managerNotes }),
      }
    );
    notifyUpdated();
    return updated;
  }

  async verifyAllSubmitted(
    stationId: string,
    verifiedBy: string
  ): Promise<number> {
    const res = await apiFetch<{ verifiedCount: number }>(
      "/lubricants/entries/verify-all",
      {
        method: "POST",
        body: JSON.stringify({ stationId, verifiedBy }),
      }
    );
    notifyUpdated();
    return res.verifiedCount;
  }

  async getSummary(filter?: LubricantFilter): Promise<LubricantSummaryMetrics> {
    return apiFetch<LubricantSummaryMetrics>(`/lubricants/summary${buildFilterParams(filter)}`);
  }
}

export const lubricantService = new ApiLubricantService();
