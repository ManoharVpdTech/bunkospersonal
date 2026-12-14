"use client";

import * as React from "react";
import {
  FuelInventory,
  InventoryMovement,
  InventoryAdjustmentRequest,
  InventoryAdjustmentFormData,
  InventoryFilter,
  MovementFilter,
  InventorySummaryMetrics,
  InventorySortField,
  InventorySortDirection,
} from "@/types/inventory";
import { FuelStation } from "@/types/station";
import { FuelTank } from "@/types/tank";
import { FuelTypeRef } from "@/types/dispenser";
import { ManagedUser } from "@/types/user";
import { UserRole } from "@/types/common";
import { inventoryService } from "../services/inventoryService";
import { mockFuelStations } from "@/mocks/stations/stationMockData";
import { mockFuelTanks } from "@/mocks/tanks/tankMockData";
import { MOCK_FUEL_TYPES } from "@/mocks/dispensers/dispenserMockData";
import { mockManagedUsers } from "@/mocks/users/userMockData";
import { useAuth } from "@/lib/auth/AuthContext";

interface UseInventoryProps {
  forcedRole?: UserRole;
}

export function useInventory({ forcedRole }: UseInventoryProps = {}) {
  const { user } = useAuth();
  const activeRole: UserRole = forcedRole || user?.role || "DEALER_OWNER";

  // Role scoping
  const isDealer = activeRole === "DEALER_OWNER" || activeRole === "SUPER_ADMIN";
  const isManager = activeRole === "STATION_MANAGER";
  const isAttendant = activeRole === "PUMP_OPERATOR";

  // Default station for scoped roles
  const userStationId = user?.stationId || "stn-01";
  const defaultStationId = isDealer ? "ALL" : userStationId;

  // State
  const [inventories, setInventories] = React.useState<FuelInventory[]>([]);
  const [movements, setMovements] = React.useState<InventoryMovement[]>([]);
  const [adjustmentRequests, setAdjustmentRequests] = React.useState<
    InventoryAdjustmentRequest[]
  >([]);
  const [summary, setSummary] = React.useState<InventorySummaryMetrics>({
    totalFuelStock: 0,
    totalCapacity: 0,
    totalFuelReceived: 0,
    totalFuelDispensed: 0,
    lowStockTanksCount: 0,
    criticalStockTanksCount: 0,
    pendingAdjustmentsCount: 0,
  });

  const [loading, setLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null);
  const [isMutating, setIsMutating] = React.useState<boolean>(false);

  // Filters
  const [filter, setFilter] = React.useState<InventoryFilter>({
    stationId: defaultStationId,
    tankId: "ALL",
    fuelTypeId: "ALL",
    stockStatus: "ALL",
    search: "",
  });

  const [movementFilter, setMovementFilter] = React.useState<MovementFilter>({
    stationId: defaultStationId,
    tankId: "ALL",
    fuelTypeId: "ALL",
    movementType: "ALL",
    search: "",
  });

  // Sorting
  const [sortField, setSortField] = React.useState<InventorySortField>("tankId");
  const [sortDirection, setSortDirection] =
    React.useState<InventorySortDirection>("asc");

  // Lookup references
  const stations: FuelStation[] = React.useMemo(() => {
    if (isDealer) return mockFuelStations;
    return mockFuelStations.filter((s: FuelStation) => s.id === userStationId);
  }, [isDealer, userStationId]);

  const tanks: FuelTank[] = React.useMemo(() => {
    if (filter.stationId && filter.stationId !== "ALL") {
      return mockFuelTanks.filter((t: FuelTank) => t.stationId === filter.stationId);
    }
    if (!isDealer) {
      return mockFuelTanks.filter((t: FuelTank) => t.stationId === userStationId);
    }
    return mockFuelTanks;
  }, [filter.stationId, isDealer, userStationId]);

  const fuelTypes: FuelTypeRef[] = MOCK_FUEL_TYPES;

  const stationMap = React.useMemo(() => {
    const map = new Map<string, FuelStation>();
    mockFuelStations.forEach((s: FuelStation) => map.set(s.id, s));
    return map;
  }, []);

  const tankMap = React.useMemo(() => {
    const map = new Map<string, FuelTank>();
    mockFuelTanks.forEach((t: FuelTank) => map.set(t.id, t));
    return map;
  }, []);

  const userMap = React.useMemo(() => {
    const map = new Map<string, ManagedUser>();
    mockManagedUsers.forEach((u: ManagedUser) => map.set(u.id, u));
    return map;
  }, []);

  // Fetch logic
  const fetchData = React.useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Scoped effective station
      const effectiveStationId = isDealer ? filter.stationId : userStationId;

      const [invData, movData, adjData, summaryData] = await Promise.all([
        inventoryService.getInventory({
          ...filter,
          stationId: effectiveStationId,
        }),
        inventoryService.getMovements({
          ...movementFilter,
          stationId: effectiveStationId,
        }),
        inventoryService.getAdjustmentRequests(effectiveStationId),
        inventoryService.getSummary(effectiveStationId),
      ]);

      setInventories(invData);
      setMovements(movData);
      setAdjustmentRequests(adjData);
      setSummary(summaryData);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load fuel inventory data.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [filter, movementFilter, isDealer, userStationId]);

  React.useEffect(() => {
    let isSubscribed = true;

    const load = async (silent = false) => {
      try {
        const effectiveStationId = isDealer ? filter.stationId : userStationId;

        const [invData, movData, adjData, summaryData] = await Promise.all([
          inventoryService.getInventory({
            ...filter,
            stationId: effectiveStationId,
          }),
          inventoryService.getMovements({
            ...movementFilter,
            stationId: effectiveStationId,
          }),
          inventoryService.getAdjustmentRequests(effectiveStationId),
          inventoryService.getSummary(effectiveStationId),
        ]);

        if (isSubscribed) {
          setInventories(invData);
          setMovements(movData);
          setAdjustmentRequests(adjData);
          setSummary(summaryData);
          setError(null);
        }
      } catch (err: unknown) {
        if (isSubscribed && !silent) {
          const msg =
            err instanceof Error ? err.message : "Failed to load fuel inventory data.";
          setError(msg);
        }
      } finally {
        if (isSubscribed) {
          setLoading(false);
        }
      }
    };

    void load(false);

    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") {
        void load(true);
      }
    };
    const interval = window.setInterval(refreshIfVisible, 10000);
    window.addEventListener("focus", refreshIfVisible);
    document.addEventListener("visibilitychange", refreshIfVisible);

    return () => {
      isSubscribed = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshIfVisible);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, [filter, movementFilter, isDealer, userStationId]);

  // Sorting handler
  const handleSort = (field: InventorySortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  // Sorted inventory list
  const sortedInventories = React.useMemo(() => {
    return [...inventories].sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case "tankId": {
          const tankA = tankMap.get(a.tankId)?.tankNumber || a.tankId;
          const tankB = tankMap.get(b.tankId)?.tankNumber || b.tankId;
          comparison = tankA.localeCompare(tankB);
          break;
        }
        case "fuelType":
          comparison = a.fuelType.name.localeCompare(b.fuelType.name);
          break;
        case "closingStock":
          comparison = a.closingStock - b.closingStock;
          break;
        case "stockLevelPercentage":
          comparison = a.stockLevelPercentage - b.stockLevelPercentage;
          break;
        case "tankCapacity":
          comparison = a.tankCapacity - b.tankCapacity;
          break;
        case "stockStatus":
          comparison = a.stockStatus.localeCompare(b.stockStatus);
          break;
        case "lastUpdatedAt":
          comparison =
            new Date(a.lastUpdatedAt).getTime() - new Date(b.lastUpdatedAt).getTime();
          break;
      }
      return sortDirection === "asc" ? comparison : -comparison;
    });
  }, [inventories, sortField, sortDirection, tankMap]);

  // Mutations
  const submitAdjustment = async (formData: InventoryAdjustmentFormData) => {
    try {
      setIsMutating(true);
      const requestedBy = user?.id || "usr-mgr-01";
      await inventoryService.submitAdjustment(formData, requestedBy);
      await fetchData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to submit adjustment request.";
      throw new Error(msg);
    } finally {
      setIsMutating(false);
    }
  };

  const approveAdjustment = async (adjustmentId: string, reviewNotes?: string) => {
    try {
      setIsMutating(true);
      const reviewedBy = user?.id || "usr-dlr-01";
      await inventoryService.approveAdjustment(adjustmentId, reviewedBy, reviewNotes);
      await fetchData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to approve adjustment.";
      throw new Error(msg);
    } finally {
      setIsMutating(false);
    }
  };

  const rejectAdjustment = async (adjustmentId: string, reviewNotes?: string) => {
    try {
      setIsMutating(true);
      const reviewedBy = user?.id || "usr-dlr-01";
      await inventoryService.rejectAdjustment(adjustmentId, reviewedBy, reviewNotes);
      await fetchData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to reject adjustment.";
      throw new Error(msg);
    } finally {
      setIsMutating(false);
    }
  };

  return {
    // Data
    inventories: sortedInventories,
    rawInventories: inventories,
    movements,
    adjustmentRequests,
    summary,
    loading,
    error,
    isMutating,

    // References
    stations,
    tanks,
    fuelTypes,
    stationMap,
    tankMap,
    userMap,

    // Role flags
    activeRole,
    isDealer,
    isManager,
    isAttendant,
    userStationId,

    // Filtering & Sorting
    filter,
    setFilter,
    movementFilter,
    setMovementFilter,
    sortField,
    sortDirection,
    handleSort,

    // Actions
    fetchData,
    submitAdjustment,
    approveAdjustment,
    rejectAdjustment,
  };
}
