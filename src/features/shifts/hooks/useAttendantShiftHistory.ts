"use client";

import * as React from "react";
import { Shift } from "@/types/shift";
import { useShifts } from "./useShifts";

export interface AttendantShiftHistoryState {
  activeShift: Shift | null;
  historicalShifts: Shift[];
  allAttendantShifts: Shift[];
  selectedShift: Shift | null;
  selectedShiftId: string;
  setSelectedShiftId: (shiftId: string) => void;
  isHistorical: boolean;
  isReadOnly: boolean;
  hasActiveShift: boolean;
  isLoading: boolean;
  error: string | null;
  getStationName: (stationId: string) => string;
  refetch: () => Promise<void>;
}

export function useAttendantShiftHistory(defaultShiftId?: string): AttendantShiftHistoryState {
  const {
    filteredAndSortedShifts,
    isLoading,
    error,
    getStationName,
    refetch,
  } = useShifts();

  // Active shift: most recently created Open or Scheduled shift
  const activeShift = React.useMemo<Shift | null>(() => {
    const active = filteredAndSortedShifts.filter((s) => s.status === "Open" || s.status === "Scheduled");
    if (active.length === 0) return null;
    return [...active].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
  }, [filteredAndSortedShifts]);

  // Historical shifts are completed/submitted/verified/closed
  const historicalShifts = React.useMemo<Shift[]>(() => {
    return filteredAndSortedShifts.filter((s) => s.status !== "Open" && s.status !== "Scheduled");
  }, [filteredAndSortedShifts]);

  // Default selection: active shift if exists; otherwise latest historical shift
  const [selectedShiftId, setSelectedShiftId] = React.useState<string>(() => {
    if (defaultShiftId) return defaultShiftId;
    return "";
  });

  React.useEffect(() => {
    if (!selectedShiftId) {
      if (activeShift) {
        setSelectedShiftId(activeShift.id);
      } else if (historicalShifts.length > 0) {
        setSelectedShiftId(historicalShifts[0].id);
      }
    }
  }, [activeShift, historicalShifts, selectedShiftId]);

  const selectedShift = React.useMemo<Shift | null>(() => {
    if (!selectedShiftId) {
      return activeShift || historicalShifts[0] || null;
    }
    return filteredAndSortedShifts.find((s) => s.id === selectedShiftId) || activeShift || historicalShifts[0] || null;
  }, [selectedShiftId, filteredAndSortedShifts, activeShift, historicalShifts]);

  const isHistorical = React.useMemo<boolean>(() => {
    if (!selectedShift) return false;
    return selectedShift.status !== "Open" && selectedShift.status !== "Scheduled";
  }, [selectedShift]);

  return {
    activeShift,
    historicalShifts,
    allAttendantShifts: filteredAndSortedShifts,
    selectedShift,
    selectedShiftId: selectedShift?.id || selectedShiftId,
    setSelectedShiftId,
    isHistorical,
    isReadOnly: isHistorical,
    hasActiveShift: activeShift !== null,
    isLoading,
    error,
    getStationName,
    refetch,
  };
}
