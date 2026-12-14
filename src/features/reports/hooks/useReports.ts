import { useState, useEffect, useCallback } from "react";
import { ReportCategory, ReportFilter, ReportDataset } from "@/types/reports";
import { MockReportService } from "../services/reportService";
import { useAuth } from "@/lib/auth/AuthContext";
import { useStations } from "@/features/stations/hooks/useStations";

export function useReports() {
  const { user, role } = useAuth();
  const { stations } = useStations();

  const isDealer = role === "DEALER_OWNER" || role === "SUPER_ADMIN";

  const [category, setCategory] = useState<ReportCategory>("SALES");
  const [filter, setFilter] = useState<ReportFilter>({
    stationId: "ALL",
  });

  const [dataset, setDataset] = useState<ReportDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(
    async (overrideFilter?: ReportFilter) => {
      if (!user) return;
      const activeFilter = overrideFilter ?? filter;

      if (
        activeFilter.dateFrom &&
        activeFilter.dateTo &&
        activeFilter.dateFrom > activeFilter.dateTo
      ) {
        setError("Date From cannot be after Date To.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const stationFilterId = isDealer
          ? activeFilter.stationId && activeFilter.stationId !== "ALL"
            ? activeFilter.stationId
            : undefined
          : user.stationId;

        const data = await MockReportService.getReport(category, {
          ...activeFilter,
          stationId: stationFilterId,
        });

        setDataset(data);
      } catch {
        setError("Failed to load report data");
      } finally {
        setLoading(false);
      }
    },
    [user, category, filter, isDealer]
  );

  useEffect(() => {
    if (!user) return;
    let active = true;

    const activeFilter = filter;
    if (
      activeFilter.dateFrom &&
      activeFilter.dateTo &&
      activeFilter.dateFrom > activeFilter.dateTo
    ) {
      return;
    }

    const stationFilterId = isDealer
      ? activeFilter.stationId && activeFilter.stationId !== "ALL"
        ? activeFilter.stationId
        : undefined
      : user.stationId;

    MockReportService.getReport(category, {
      ...activeFilter,
      stationId: stationFilterId,
    })
      .then((data) => {
        if (!active) return;
        setError(null);
        setDataset(data);
      })
      .catch(() => {
        if (!active) return;
        setError("Failed to load report data");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, user]);

  const handleFilter = (newFilter: Partial<ReportFilter>) => {
    setFilter((prev) => ({ ...prev, ...newFilter }));
  };

  const resetFilters = () => {
    const cleared: ReportFilter = {
      stationId: isDealer ? "ALL" : user?.stationId || "",
      dateFrom: "",
      dateTo: "",
      fuelType: "ALL",
    };
    setFilter(cleared);
    loadData(cleared);
  };

  return {
    category,
    setCategory,
    filter,
    handleFilter,
    resetFilters,
    dataset,
    loading,
    error,
    stations,
    isDealer,
    refresh: () => loadData(),
  };
}
