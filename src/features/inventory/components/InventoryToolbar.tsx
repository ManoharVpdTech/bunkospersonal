"use client";

import * as React from "react";
import { Search, RotateCcw, Plus, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { InventoryFilter, StockStatus } from "@/types/inventory";
import { FuelStation } from "@/types/station";
import { FuelTank } from "@/types/tank";
import { FuelTypeRef } from "@/types/dispenser";

interface InventoryToolbarProps {
  filter: InventoryFilter;
  onFilterChange: (newFilter: InventoryFilter) => void;
  stations: FuelStation[];
  tanks: FuelTank[];
  fuelTypes: FuelTypeRef[];
  isDealer: boolean;
  isManager: boolean;
  onRequestAdjustment?: () => void;
  onViewAdjustmentRequests?: () => void;
  pendingAdjustmentsCount?: number;
}

export function InventoryToolbar({
  filter,
  onFilterChange,
  stations,
  tanks,
  fuelTypes,
  isDealer,
  isManager,
  onRequestAdjustment,
  onViewAdjustmentRequests,
  pendingAdjustmentsCount = 0,
}: InventoryToolbarProps) {
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onFilterChange({ ...filter, search: e.target.value });
  };

  const handleStationChange = (stationId: string) => {
    onFilterChange({ ...filter, stationId, tankId: "ALL" });
  };

  const handleTankChange = (tankId: string) => {
    onFilterChange({ ...filter, tankId });
  };

  const handleFuelTypeChange = (fuelTypeId: string) => {
    onFilterChange({ ...filter, fuelTypeId });
  };

  const handleStatusChange = (status: string) => {
    onFilterChange({
      ...filter,
      stockStatus: status as StockStatus | "ALL",
    });
  };

  const handleReset = () => {
    onFilterChange({
      stationId: isDealer ? "ALL" : filter.stationId,
      tankId: "ALL",
      fuelTypeId: "ALL",
      stockStatus: "ALL",
      search: "",
    });
  };

  const hasActiveFilters =
    (isDealer && filter.stationId !== "ALL") ||
    filter.tankId !== "ALL" ||
    filter.fuelTypeId !== "ALL" ||
    filter.stockStatus !== "ALL" ||
    !!filter.search;

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 shadow-sm">
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by tank number or fuel type..."
            value={filter.search || ""}
            onChange={handleSearchChange}
            className="pl-9 h-9"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          {onViewAdjustmentRequests && (
            <Button
              variant="outline"
              size="sm"
              onClick={onViewAdjustmentRequests}
              className="h-9 relative"
            >
              <SlidersHorizontal className="h-4 w-4 mr-1.5" />
              Adjustments
              {pendingAdjustmentsCount > 0 && (
                <span className="ml-1.5 px-1.5 py-0.2 text-xs font-semibold rounded-full bg-amber-500 text-amber-950">
                  {pendingAdjustmentsCount}
                </span>
              )}
            </Button>
          )}

          {isManager && onRequestAdjustment && (
            <Button
              variant="default"
              size="sm"
              onClick={onRequestAdjustment}
              className="h-9"
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Request Adjustment
            </Button>
          )}
        </div>
      </div>

      {/* Filter Selects */}
      <div className="flex flex-wrap gap-2.5 items-center pt-2 border-t border-border/50">
        {/* Station Filter (Dealer only) */}
        {isDealer && (
          <div className="w-[180px]">
            <Select
              value={filter.stationId || "ALL"}
              onValueChange={handleStationChange}
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="All Stations" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Stations</SelectItem>
                {stations.map((stn) => (
                  <SelectItem key={stn.id} value={stn.id}>
                    {stn.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Tank Filter */}
        <div className="w-[160px]">
          <Select
            value={filter.tankId || "ALL"}
            onValueChange={handleTankChange}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="All Tanks" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Tanks</SelectItem>
              {tanks.map((tank) => (
                <SelectItem key={tank.id} value={tank.id}>
                  {tank.tankNumber} ({tank.fuelType.code})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Fuel Type Filter */}
        <div className="w-[160px]">
          <Select
            value={filter.fuelTypeId || "ALL"}
            onValueChange={handleFuelTypeChange}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="All Fuel Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Fuel Types</SelectItem>
              {fuelTypes.map((ft) => (
                <SelectItem key={ft.id} value={ft.id}>
                  {ft.name} ({ft.code})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Stock Status Filter */}
        <div className="w-[150px]">
          <Select
            value={filter.stockStatus || "ALL"}
            onValueChange={handleStatusChange}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="Normal">Normal</SelectItem>
              <SelectItem value="Low">Low Stock</SelectItem>
              <SelectItem value="Critical">Critical Stock</SelectItem>
              <SelectItem value="Unavailable">Unavailable</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Reset */}
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="h-8 text-xs text-muted-foreground hover:text-foreground px-2"
          >
            <RotateCcw className="h-3.5 w-3.5 mr-1" />
            Reset
          </Button>
        )}
      </div>
    </div>
  );
}
