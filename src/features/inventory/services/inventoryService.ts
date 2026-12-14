import {
  FuelInventory,
  InventoryMovement,
  InventoryAdjustmentRequest,
  InventoryAdjustmentFormData,
  InventoryFilter,
  MovementFilter,
  InventorySummaryMetrics,
  DailyFuelRegisterEntry,
} from "@/types/inventory";
import { ApiError, apiFetch } from "@/lib/api/client";

/**
 * Service contract for Fuel Inventory Operations (Module 14).
 */
export interface IInventoryService {
  getInventory(filter?: InventoryFilter): Promise<FuelInventory[]>;
  getInventoryById(id: string): Promise<FuelInventory | null>;
  getInventoryByTank(tankId: string): Promise<FuelInventory | null>;
  getMovements(filter?: MovementFilter): Promise<InventoryMovement[]>;
  getAdjustmentRequests(stationId?: string): Promise<InventoryAdjustmentRequest[]>;
  getSummary(stationId?: string): Promise<InventorySummaryMetrics>;
  submitAdjustment(
    data: InventoryAdjustmentFormData,
    requestedBy: string
  ): Promise<InventoryAdjustmentRequest>;
  approveAdjustment(
    adjustmentId: string,
    reviewedBy: string,
    reviewNotes?: string
  ): Promise<InventoryAdjustmentRequest>;
  rejectAdjustment(
    adjustmentId: string,
    reviewedBy: string,
    reviewNotes?: string
  ): Promise<InventoryAdjustmentRequest>;
  getDailyRegister(
    stationId: string,
    month?: string,
    fuelTypeCode?: string
  ): Promise<DailyFuelRegisterEntry[]>;
  syncDailyRegister(
    stationId: string,
    registerDate?: string,
    fuelTypeCode?: string
  ): Promise<DailyFuelRegisterEntry[]>;
}

export class ApiInventoryService implements IInventoryService {
  async getInventory(filter?: InventoryFilter): Promise<FuelInventory[]> {
    const params = new URLSearchParams();
    if (filter?.stationId && filter.stationId !== "ALL") params.set("stationId", filter.stationId);
    if (filter?.tankId && filter.tankId !== "ALL") params.set("tankId", filter.tankId);
    if (filter?.fuelTypeId && filter.fuelTypeId !== "ALL") params.set("fuelTypeId", filter.fuelTypeId);
    if (filter?.stockStatus && filter.stockStatus !== "ALL") params.set("stockStatus", filter.stockStatus);
    if (filter?.search && filter.search.trim()) params.set("search", filter.search.trim());
    const qs = params.toString();
    return apiFetch<FuelInventory[]>(`/inventory${qs ? `?${qs}` : ""}`);
  }

  async getInventoryById(id: string): Promise<FuelInventory | null> {
    try {
      return await apiFetch<FuelInventory>(`/inventory/${encodeURIComponent(id)}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null;
      throw err;
    }
  }

  async getInventoryByTank(tankId: string): Promise<FuelInventory | null> {
    try {
      return await apiFetch<FuelInventory>(`/inventory/tank/${encodeURIComponent(tankId)}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null;
      throw err;
    }
  }

  async getMovements(filter?: MovementFilter): Promise<InventoryMovement[]> {
    const params = new URLSearchParams();
    if (filter?.stationId && filter.stationId !== "ALL") params.set("stationId", filter.stationId);
    if (filter?.tankId && filter.tankId !== "ALL") params.set("tankId", filter.tankId);
    if (filter?.fuelTypeId && filter.fuelTypeId !== "ALL") params.set("fuelTypeId", filter.fuelTypeId);
    if (filter?.movementType && filter.movementType !== "ALL") params.set("movementType", filter.movementType);
    if (filter?.search && filter.search.trim()) params.set("search", filter.search.trim());
    const qs = params.toString();
    return apiFetch<InventoryMovement[]>(`/inventory/movements${qs ? `?${qs}` : ""}`);
  }

  async getAdjustmentRequests(stationId?: string): Promise<InventoryAdjustmentRequest[]> {
    const params = new URLSearchParams();
    if (stationId && stationId !== "ALL") params.set("stationId", stationId);
    const qs = params.toString();
    return apiFetch<InventoryAdjustmentRequest[]>(`/inventory/adjustments${qs ? `?${qs}` : ""}`);
  }

  async getSummary(stationId?: string): Promise<InventorySummaryMetrics> {
    const params = new URLSearchParams();
    if (stationId && stationId !== "ALL") params.set("stationId", stationId);
    const qs = params.toString();
    return apiFetch<InventorySummaryMetrics>(`/inventory/summary${qs ? `?${qs}` : ""}`);
  }

  async submitAdjustment(
    data: InventoryAdjustmentFormData,
    requestedBy: string
  ): Promise<InventoryAdjustmentRequest> {
    return apiFetch<InventoryAdjustmentRequest>("/inventory/adjustments", {
      method: "POST",
      body: JSON.stringify({ ...data, requestedBy }),
    });
  }

  async approveAdjustment(
    adjustmentId: string,
    reviewedBy: string,
    reviewNotes?: string
  ): Promise<InventoryAdjustmentRequest> {
    return apiFetch<InventoryAdjustmentRequest>(
      `/inventory/adjustments/${encodeURIComponent(adjustmentId)}/approve`,
      {
        method: "PATCH",
        body: JSON.stringify({ reviewedBy, reviewNotes }),
      }
    );
  }

  async rejectAdjustment(
    adjustmentId: string,
    reviewedBy: string,
    reviewNotes?: string
  ): Promise<InventoryAdjustmentRequest> {
    return apiFetch<InventoryAdjustmentRequest>(
      `/inventory/adjustments/${encodeURIComponent(adjustmentId)}/reject`,
      {
        method: "PATCH",
        body: JSON.stringify({ reviewedBy, reviewNotes }),
      }
    );
  }

  async getDailyRegister(
    stationId: string,
    month?: string,
    fuelTypeCode?: string
  ): Promise<DailyFuelRegisterEntry[]> {
    const params = new URLSearchParams({ stationId });
    if (month) params.set("month", month);
    if (fuelTypeCode && fuelTypeCode !== "ALL") params.set("fuelTypeCode", fuelTypeCode);
    return apiFetch<DailyFuelRegisterEntry[]>(`/inventory/daily-register?${params.toString()}`);
  }

  async syncDailyRegister(
    stationId: string,
    registerDate?: string,
    fuelTypeCode?: string
  ): Promise<DailyFuelRegisterEntry[]> {
    return apiFetch<DailyFuelRegisterEntry[]>("/inventory/daily-register/sync", {
      method: "POST",
      body: JSON.stringify({ stationId, registerDate, fuelTypeCode }),
    });
  }
}

export { ApiInventoryService as MockInventoryService };
export const inventoryService = new ApiInventoryService();
