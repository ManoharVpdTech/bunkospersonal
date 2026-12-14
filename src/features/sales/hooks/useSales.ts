"use client";

import * as React from "react";
import {
  SaleRecord,
  PaymentReconciliation,
  ReconciliationStatus,
  PaymentMethod,
  SalesFormData,
  SalesFilter,
  SalesSummaryMetrics,
  SalesSortField,
  SalesSortDirection,
} from "@/types/sales";
import { FuelStation } from "@/types/station";
import { Shift } from "@/types/shift";
import { ManagedUser } from "@/types/user";
import {
  salesService,
  getReconciliationCategory,
  groupReconciliationsByShift,
} from "../services/salesService";
import { stationService } from "@/features/stations/services/stationService";
import { shiftService } from "@/features/shifts/services/shiftService";
import { userService } from "@/features/users/services/userService";
import { useAuth } from "@/lib/auth/AuthContext";

export function useSales() {
  const { user: authUser, role } = useAuth();

  const [sales, setSales] = React.useState<SaleRecord[]>([]);
  const [reconciliations, setReconciliations] = React.useState<PaymentReconciliation[]>([]);
  const [stations, setStations] = React.useState<FuelStation[]>([]);
  const [shifts, setShifts] = React.useState<Shift[]>([]);
  const [users, setUsers] = React.useState<ManagedUser[]>([]);
  const [summary, setSummary] = React.useState<SalesSummaryMetrics>({
    totalSalesAmount: 0,
    totalCollectedAmount: 0,
    totalVariance: 0,
    pendingReconciliation: 0,
    reconciled: 0,
    returned: 0,
    varianceCases: 0,
  });

  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [isMutating, setIsMutating] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);

  // Filters & Sorting
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [stationFilter, setStationFilter] = React.useState<string | "ALL">("ALL");
  const [shiftFilter, setShiftFilter] = React.useState<string | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = React.useState<ReconciliationStatus | "ALL">("ALL");
  const [paymentMethodFilter, setPaymentMethodFilter] = React.useState<PaymentMethod | "ALL">("ALL");
  const [fuelTypeFilter, setFuelTypeFilter] = React.useState<string | "ALL">("ALL");
  const [dateFilter, setDateFilter] = React.useState<string>("");
  const [sortField, setSortField] = React.useState<SalesSortField>("recordedAt");
  const [sortDirection, setSortDirection] = React.useState<SalesSortDirection>("desc");

  // Accessible station IDs
  const accessibleStationIds = React.useMemo<string[] | null>(() => {
    if (!authUser || role === "DEALER_OWNER") return null;
    const ids = new Set<string>();
    if (authUser.stationId) ids.add(authUser.stationId);
    if (authUser.assignedStations) {
      authUser.assignedStations.forEach((id) => ids.add(id));
    }
    return Array.from(ids);
  }, [authUser, role]);

  const fetchData = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const filter: SalesFilter = {};
      if (role === "STATION_MANAGER" && accessibleStationIds && accessibleStationIds.length === 1) {
        filter.stationId = accessibleStationIds[0];
      }

      const [fetchedSales, fetchedReconciliations, fetchedStations, fetchedShifts, fetchedUsers, fetchedSummary] =
        await Promise.all([
          salesService.getSales(filter),
          salesService.getReconciliations(filter),
          stationService.getStations(),
          shiftService.getShifts(),
          userService.getUsers("dealer-01"),
          salesService.getSummary(filter),
        ]);

      setSales(fetchedSales);
      setReconciliations(fetchedReconciliations);
      setStations(fetchedStations);
      setShifts(fetchedShifts);
      setUsers(fetchedUsers);
      setSummary(fetchedSummary);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load sales and reconciliation records.";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [role, accessibleStationIds]);

  React.useEffect(() => {
    let isSubscribed = true;

    const load = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const filter: SalesFilter = {};
        if (role === "STATION_MANAGER" && accessibleStationIds && accessibleStationIds.length === 1) {
          filter.stationId = accessibleStationIds[0];
        }

        const [fetchedSales, fetchedReconciliations, fetchedStations, fetchedShifts, fetchedUsers, fetchedSummary] =
          await Promise.all([
            salesService.getSales(filter),
            salesService.getReconciliations(filter),
            stationService.getStations(),
            shiftService.getShifts(),
            userService.getUsers("dealer-01"),
            salesService.getSummary(filter),
          ]);

        if (isSubscribed) {
          setSales(fetchedSales);
          setReconciliations(fetchedReconciliations);
          setStations(fetchedStations);
          setShifts(fetchedShifts);
          setUsers(fetchedUsers);
          setSummary(fetchedSummary);
        }
      } catch (err: unknown) {
        if (isSubscribed) {
          const msg = err instanceof Error ? err.message : "Failed to load sales and reconciliation records.";
          setError(msg);
        }
      } finally {
        if (isSubscribed) {
          setIsLoading(false);
        }
      }
    };

    load();

    return () => {
      isSubscribed = false;
    };
  }, [role, accessibleStationIds]);

  // Lookup maps
  const stationMap = React.useMemo(() => {
    const map = new Map<string, FuelStation>();
    stations.forEach((s) => map.set(s.id, s));
    return map;
  }, [stations]);

  const shiftMap = React.useMemo(() => {
    const map = new Map<string, Shift>();
    shifts.forEach((s) => map.set(s.id, s));
    return map;
  }, [shifts]);

  const userMap = React.useMemo(() => {
    const map = new Map<string, ManagedUser>();
    users.forEach((u) => {
      map.set(u.id, u);
      if (u.id === "usr-op-01") map.set("usr-attendant-01", u);
      if (u.id === "usr-mgr-01") map.set("usr-manager-01", u);
    });
    return map;
  }, [users]);

  // Helper resolvers
  const getStationName = React.useCallback(
    (id: string): string => stationMap.get(id)?.name || id,
    [stationMap]
  );

  const getShiftCode = React.useCallback(
    (id: string): string => shiftMap.get(id)?.shiftCode || id,
    [shiftMap]
  );

  const getShiftName = React.useCallback(
    (id: string): string => shiftMap.get(id)?.name || id,
    [shiftMap]
  );

  const getUserName = React.useCallback(
    (id: string): string => userMap.get(id)?.name || id,
    [userMap]
  );

  // Sorting
  const handleSort = (field: SalesSortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  // Scoped Shifts and Stations based on user role
  const availableShifts = React.useMemo(() => {
    if (!authUser) return shifts;
    if (role === "PUMP_OPERATOR") {
      const attId = authUser.id;
      return shifts.filter(
        (s) =>
          s.attendantIds.includes(attId) ||
          (attId.includes("attendant") && s.attendantIds.some((id) => id.includes("op-01")))
      );
    }
    if (role === "STATION_MANAGER" && accessibleStationIds) {
      return shifts.filter((s) => accessibleStationIds.includes(s.stationId));
    }
    return shifts;
  }, [shifts, authUser, role, accessibleStationIds]);

  const availableStations = React.useMemo(() => {
    if (!accessibleStationIds) return stations;
    return stations.filter((s) => accessibleStationIds.includes(s.id));
  }, [stations, accessibleStationIds]);

  // Filtered and Sorted Reconciliations (shift-level operational view)
  const filteredAndSortedReconciliations = React.useMemo(() => {
    let result = [...reconciliations];

    // Scoping for manager / attendant
    if (role === "PUMP_OPERATOR" && authUser) {
      const allowedShiftIds = new Set(availableShifts.map((s) => s.id));
      result = result.filter((r) => allowedShiftIds.has(r.shiftId));
    } else if (role === "STATION_MANAGER" && accessibleStationIds) {
      result = result.filter((r) => accessibleStationIds.includes(r.stationId));
    }

    if (stationFilter !== "ALL") {
      result = result.filter((r) => r.stationId === stationFilter);
    }

    if (shiftFilter !== "ALL") {
      result = result.filter((r) => r.shiftId === shiftFilter);
    }

    if (statusFilter !== "ALL") {
      result = result.filter((r) => r.status === statusFilter);
    }

    if (fuelTypeFilter === "LUBRICANTS") {
      result = result.filter((r) => getReconciliationCategory(r) === "Lubricants");
    } else if (fuelTypeFilter === "FUEL") {
      result = result.filter((r) => getReconciliationCategory(r) !== "Lubricants");
    }

    if (dateFilter.trim()) {
      result = result.filter((r) => r.createdAt.startsWith(dateFilter));
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (r) =>
          getShiftCode(r.shiftId).toLowerCase().includes(q) ||
          getStationName(r.stationId).toLowerCase().includes(q) ||
          getUserName(r.recordedBy).toLowerCase().includes(q) ||
          r.returnReason?.toLowerCase().includes(q) ||
          r.notes?.toLowerCase().includes(q)
      );
    }

    // Sort
    result.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case "recordedAt":
          comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
        case "stationId":
          comparison = getStationName(a.stationId).localeCompare(getStationName(b.stationId));
          break;
        case "shiftId":
          comparison = getShiftCode(a.shiftId).localeCompare(getShiftCode(b.shiftId));
          break;
        case "expectedAmount":
          comparison = a.expectedAmount - b.expectedAmount;
          break;
        case "recordedAmount":
          comparison = a.recordedAmount - b.recordedAmount;
          break;
        case "variance":
          comparison = a.variance - b.variance;
          break;
        case "status":
          comparison = a.status.localeCompare(b.status);
          break;
        default:
          comparison = 0;
      }
      return sortDirection === "asc" ? comparison : -comparison;
    });

    return result;
  }, [
    reconciliations,
    role,
    authUser,
    availableShifts,
    accessibleStationIds,
    stationFilter,
    shiftFilter,
    statusFilter,
    fuelTypeFilter,
    dateFilter,
    searchQuery,
    sortField,
    sortDirection,
    getStationName,
    getShiftCode,
    getUserName,
  ]);

  // Mutations
  const saveSalesAndPayment = async (data: SalesFormData) => {
    setIsMutating(true);
    try {
      const recorderId = authUser?.id || "usr-attendant-01";
      const res = await salesService.saveSalesAndPayment(data, recorderId);
      await fetchData();
      return res;
    } finally {
      setIsMutating(false);
    }
  };

  const submitShiftReconciliation = async (shiftId: string, scope?: "fuel" | "lubricants") => {
    setIsMutating(true);
    try {
      const res = await salesService.submitShiftReconciliation(shiftId, scope);
      await fetchData();
      return res;
    } finally {
      setIsMutating(false);
    }
  };

  const beginReconciliation = async (shiftId: string) => {
    setIsMutating(true);
    try {
      const res = await salesService.beginReconciliation(shiftId);
      await fetchData();
      return res;
    } finally {
      setIsMutating(false);
    }
  };

  const reconcileShift = async (shiftId: string, notes?: string, reconciliationId?: string) => {
    setIsMutating(true);
    try {
      const reconcilerId = authUser?.id || "usr-mgr-01";
      const res = await salesService.reconcileShift(shiftId, reconcilerId, notes, reconciliationId);
      await fetchData();
      return res;
    } finally {
      setIsMutating(false);
    }
  };

  const reconcileShiftRecords = async (
    shiftId: string,
    reconciliationIds: string[],
    notes?: string
  ) => {
    if (reconciliationIds.length === 0) return [];
    setIsMutating(true);
    try {
      const reconcilerId = authUser?.id || "usr-mgr-01";
      const results = await Promise.all(
        reconciliationIds.map((recId) =>
          salesService.reconcileShift(shiftId, reconcilerId, notes, recId)
        )
      );
      await fetchData();
      return results;
    } finally {
      setIsMutating(false);
    }
  };

  const returnReconciliation = async (shiftId: string, reason: string, reconciliationId?: string) => {
    setIsMutating(true);
    try {
      const res = await salesService.returnReconciliation(shiftId, reason, reconciliationId);
      await fetchData();
      return res;
    } finally {
      setIsMutating(false);
    }
  };

  const returnReconciliationRecords = async (
    shiftId: string,
    reconciliationIds: string[],
    reason: string
  ) => {
    if (reconciliationIds.length === 0) return [];
    setIsMutating(true);
    try {
      const results = await Promise.all(
        reconciliationIds.map((recId) =>
          salesService.returnReconciliation(shiftId, reason, recId)
        )
      );
      await fetchData();
      return results;
    } finally {
      setIsMutating(false);
    }
  };

  const shiftGroups = React.useMemo(() => {
    const groups = groupReconciliationsByShift(filteredAndSortedReconciliations);
    groups.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case "recordedAt":
          comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
        case "stationId":
          comparison = getStationName(a.stationId).localeCompare(getStationName(b.stationId));
          break;
        case "shiftId":
          comparison = getShiftCode(a.shiftId).localeCompare(getShiftCode(b.shiftId));
          break;
        case "expectedAmount":
          comparison = a.expectedAmount - b.expectedAmount;
          break;
        case "recordedAmount":
          comparison = a.recordedAmount - b.recordedAmount;
          break;
        case "variance":
          comparison = a.variance - b.variance;
          break;
        case "status":
          comparison = a.aggregateStatus.localeCompare(b.aggregateStatus);
          break;
        default:
          comparison = 0;
      }
      return sortDirection === "asc" ? comparison : -comparison;
    });
    return groups;
  }, [
    filteredAndSortedReconciliations,
    sortField,
    sortDirection,
    getStationName,
    getShiftCode,
  ]);

  return {
    sales,
    reconciliations: filteredAndSortedReconciliations,
    shiftGroups,
    allReconciliations: reconciliations,
    stations: availableStations,
    shifts: availableShifts,
    allShifts: shifts,
    users,
    summary,
    stationMap,
    shiftMap,
    userMap,
    isLoading,
    isMutating,
    error,
    searchQuery,
    setSearchQuery,
    stationFilter,
    setStationFilter,
    shiftFilter,
    setShiftFilter,
    statusFilter,
    setStatusFilter,
    paymentMethodFilter,
    setPaymentMethodFilter,
    fuelTypeFilter,
    setFuelTypeFilter,
    dateFilter,
    setDateFilter,
    sortField,
    sortDirection,
    handleSort,
    refetch: fetchData,
    getShiftExpected: salesService.getShiftExpected.bind(salesService),
    saveSalesAndPayment,
    submitShiftReconciliation,
    beginReconciliation,
    reconcileShift,
    reconcileShiftRecords,
    returnReconciliation,
    returnReconciliationRecords,
    getStationName,
    getShiftCode,
    getShiftName,
    getUserName,
    role,
    currentUserId: authUser?.id,
  };
}
