"use client";

import * as React from "react";
import {
  LubricantCatalogInput,
  LubricantFilter,
  LubricantProduct,
  LubricantSaleEntry,
  LubricantSaleInput,
  LubricantSummaryMetrics,
} from "@/types/lubricants";
import {
  lubricantService,
  LUBRICANTS_UPDATED_EVENT,
} from "../services/lubricantService";

export function useLubricants(initialFilter?: LubricantFilter) {
  const initStationId = initialFilter?.stationId;
  const initShiftId = initialFilter?.shiftId;
  const initCategory = initialFilter?.category;
  const initStatus = initialFilter?.status;
  const initSaleDate = initialFilter?.saleDate;
  const initAttendantId = initialFilter?.attendantId;
  const initSearch = initialFilter?.search;

  const baseFilter = React.useMemo<LubricantFilter>(() => {
    const f: LubricantFilter = {};
    if (initStationId !== undefined) f.stationId = initStationId;
    if (initShiftId !== undefined) f.shiftId = initShiftId;
    if (initCategory !== undefined) f.category = initCategory;
    if (initStatus !== undefined) f.status = initStatus;
    if (initSaleDate !== undefined) f.saleDate = initSaleDate;
    if (initAttendantId !== undefined) f.attendantId = initAttendantId;
    if (initSearch !== undefined) f.search = initSearch;
    return f;
  }, [initStationId, initShiftId, initCategory, initStatus, initSaleDate, initAttendantId, initSearch]);

  const [filterOverrides, setFilterOverrides] = React.useState<Partial<LubricantFilter> | null>(null);
  const filter = React.useMemo<LubricantFilter>(
    () => (filterOverrides ? { ...baseFilter, ...filterOverrides } : baseFilter),
    [baseFilter, filterOverrides]
  );
  const setFilter = React.useCallback(
    (updater: React.SetStateAction<LubricantFilter>) => {
      setFilterOverrides((prev) => {
        const current = prev ? { ...baseFilter, ...prev } : baseFilter;
        return typeof updater === "function" ? updater(current) : updater;
      });
    },
    [baseFilter]
  );
  const [catalog, setCatalog] = React.useState<LubricantProduct[]>(() =>
    lubricantService.getCatalog()
  );
  const [entries, setEntries] = React.useState<LubricantSaleEntry[]>([]);
  const [summary, setSummary] = React.useState<LubricantSummaryMetrics | null>(
    null
  );
  const [isLoading, setIsLoading] = React.useState(true);
  const [isMutating, setIsMutating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const suggestions: LubricantProduct[] = React.useMemo(
    () => lubricantService.getSuggestions(),
    []
  );

  const fetchLubricants = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [entriesRes, summaryRes, catalogRes] = await Promise.allSettled([
        lubricantService.getEntries(filter),
        lubricantService.getSummary(filter),
        lubricantService.fetchCatalog(),
      ]);
      if (catalogRes.status === "fulfilled" && catalogRes.value.length > 0) {
        setCatalog(catalogRes.value);
      }
      if (entriesRes.status === "fulfilled") {
        setEntries(entriesRes.value);
      } else {
        setError(
          entriesRes.reason instanceof Error
            ? entriesRes.reason.message
            : "Failed to load lubricant records."
        );
      }
      if (summaryRes.status === "fulfilled") {
        setSummary(summaryRes.value);
      }
    } finally {
      setIsLoading(false);
    }
  }, [filter]);

  React.useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const [entriesRes, summaryRes, catalogRes] = await Promise.allSettled([
          lubricantService.getEntries(filter),
          lubricantService.getSummary(filter),
          lubricantService.fetchCatalog(),
        ]);
        if (!active) return;
        if (catalogRes.status === "fulfilled" && catalogRes.value.length > 0) {
          setCatalog(catalogRes.value);
        }
        if (entriesRes.status === "fulfilled") {
          setEntries(entriesRes.value);
          setError(null);
        } else {
          setError(
            entriesRes.reason instanceof Error
              ? entriesRes.reason.message
              : "Failed to load lubricant records."
          );
        }
        if (summaryRes.status === "fulfilled") {
          setSummary(summaryRes.value);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };
    run();

    return () => {
      active = false;
    };
  }, [filter]);

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const handleSync = () => {
      fetchLubricants();
    };

    window.addEventListener(LUBRICANTS_UPDATED_EVENT, handleSync);
    window.addEventListener("focus", handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener(LUBRICANTS_UPDATED_EVENT, handleSync);
      window.removeEventListener("focus", handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, [fetchLubricants]);

  const addCatalogProduct = React.useCallback(
    async (input: LubricantCatalogInput) => {
      setIsMutating(true);
      setError(null);
      try {
        const added = await lubricantService.addCatalogProduct(input);
        await fetchLubricants();
        return added;
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Failed to add lubricant.";
        setError(msg);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [fetchLubricants]
  );

  const updateCatalogProduct = React.useCallback(
    async (id: string, input: LubricantCatalogInput) => {
      setIsMutating(true);
      setError(null);
      try {
        const updated = await lubricantService.updateCatalogProduct(id, input);
        await fetchLubricants();
        return updated;
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Failed to update lubricant.";
        setError(msg);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [fetchLubricants]
  );

  const deleteCatalogProduct = React.useCallback(
    async (id: string) => {
      setIsMutating(true);
      setError(null);
      try {
        await lubricantService.deleteCatalogProduct(id);
        await fetchLubricants();
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Failed to delete lubricant.";
        setError(msg);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [fetchLubricants]
  );

  const saveOrUpdateBatch = React.useCallback(
    async (inputs: LubricantSaleInput[], submitToManager: boolean) => {
      setIsMutating(true);
      setError(null);
      try {
        const saved = await lubricantService.saveOrUpdateBatch(
          inputs,
          submitToManager
        );
        await fetchLubricants();
        return saved;
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Failed to save lubricant sales.";
        setError(msg);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [fetchLubricants]
  );

  const deleteEntry = React.useCallback(
    async (id: string) => {
      setIsMutating(true);
      try {
        await lubricantService.deleteEntry(id);
        await fetchLubricants();
      } finally {
        setIsMutating(false);
      }
    },
    [fetchLubricants]
  );

  const verifyEntry = React.useCallback(
    async (id: string, verifiedBy: string, notes?: string) => {
      setIsMutating(true);
      try {
        await lubricantService.verifyEntry(id, verifiedBy, notes);
        await fetchLubricants();
      } finally {
        setIsMutating(false);
      }
    },
    [fetchLubricants]
  );

  const returnEntry = React.useCallback(
    async (id: string, reason: string) => {
      setIsMutating(true);
      try {
        await lubricantService.returnEntry(id, reason);
        await fetchLubricants();
      } finally {
        setIsMutating(false);
      }
    },
    [fetchLubricants]
  );

  const verifyAllSubmitted = React.useCallback(
    async (stationId: string, verifiedBy: string) => {
      setIsMutating(true);
      try {
        const count = await lubricantService.verifyAllSubmitted(
          stationId,
          verifiedBy
        );
        await fetchLubricants();
        return count;
      } finally {
        setIsMutating(false);
      }
    },
    [fetchLubricants]
  );

  return {
    catalog,
    suggestions,
    entries,
    summary,
    filter,
    setFilter,
    isLoading,
    isMutating,
    error,
    refetch: fetchLubricants,
    addCatalogProduct,
    updateCatalogProduct,
    deleteCatalogProduct,
    saveOrUpdateBatch,
    deleteEntry,
    verifyEntry,
    returnEntry,
    verifyAllSubmitted,
  };
}
