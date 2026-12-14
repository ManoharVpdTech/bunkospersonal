import * as React from "react";
import { Search, Plus, RefreshCw, Filter, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ReconciliationStatus } from "@/types/sales";
import { FuelStation } from "@/types/station";
import { Shift } from "@/types/shift";
import { UserRole } from "@/types/common";

interface SalesToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  statusFilter: ReconciliationStatus | "ALL";
  onStatusFilterChange: (value: ReconciliationStatus | "ALL") => void;
  categoryFilter?: string | "ALL";
  onCategoryFilterChange?: (value: string | "ALL") => void;
  stationFilter: string | "ALL";
  onStationFilterChange: (value: string | "ALL") => void;
  shiftFilter: string | "ALL";
  onShiftFilterChange: (value: string | "ALL") => void;
  dateFilter: string;
  onDateFilterChange: (value: string) => void;
  stations: FuelStation[];
  shifts: Shift[];
  onRefresh: () => void;
  onRecordCollection?: () => void;
  isRefreshing?: boolean;
  role: UserRole | null;
}

export function SalesToolbar({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  categoryFilter = "ALL",
  onCategoryFilterChange,
  stationFilter,
  onStationFilterChange,
  shiftFilter,
  onShiftFilterChange,
  dateFilter,
  onDateFilterChange,
  stations,
  shifts,
  onRefresh,
  onRecordCollection,
  isRefreshing = false,
  role,
}: SalesToolbarProps) {
  const showStationFilter = role === "DEALER_OWNER" || stations.length > 1;
  const hasActiveFilters =
    searchQuery !== "" ||
    statusFilter !== "ALL" ||
    categoryFilter !== "ALL" ||
    stationFilter !== "ALL" ||
    shiftFilter !== "ALL" ||
    dateFilter !== "";

  const handleClearFilters = () => {
    onSearchChange("");
    onStatusFilterChange("ALL");
    onCategoryFilterChange?.("ALL");
    onStationFilterChange("ALL");
    onShiftFilterChange("ALL");
    onDateFilterChange("");
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search shift, station, attendant, notes..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9 h-9 text-xs"
          />
        </div>

        {/* Primary Action Button */}
        {onRecordCollection && (
          <Button
            onClick={onRecordCollection}
            size="sm"
            className="gap-1.5 text-xs bg-primary hover:bg-primary/90 shrink-0"
          >
            <Plus className="h-4 w-4" />
            Record Collection
          </Button>
        )}
      </div>

      {/* Filter Row */}
      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border/40">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mr-1">
          <Filter className="h-3.5 w-3.5" />
          <span>Filters:</span>
        </div>

        {/* Station Filter */}
        {showStationFilter && (
          <Select value={stationFilter} onValueChange={onStationFilterChange}>
            <SelectTrigger className="h-8 w-[160px] text-xs">
              <SelectValue placeholder="All Stations" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL" className="text-xs">
                All Stations
              </SelectItem>
              {stations.map((s) => (
                <SelectItem key={s.id} value={s.id} className="text-xs">
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {/* Shift Filter */}
        <Select value={shiftFilter} onValueChange={onShiftFilterChange}>
          <SelectTrigger className="h-8 w-[160px] text-xs">
            <SelectValue placeholder="All Shifts" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL" className="text-xs">
              All Shifts
            </SelectItem>
            {shifts.map((s) => (
              <SelectItem key={s.id} value={s.id} className="text-xs">
                {s.shiftCode} ({s.name})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Category Filter (Fuel vs Lubricants) */}
        {onCategoryFilterChange && (
          <Select value={categoryFilter} onValueChange={onCategoryFilterChange}>
            <SelectTrigger className="h-8 w-[145px] text-xs">
              <SelectValue placeholder="All Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL" className="text-xs">
                All Types
              </SelectItem>
              <SelectItem value="FUEL" className="text-xs">
                Fuel Sales
              </SelectItem>
              <SelectItem value="LUBRICANTS" className="text-xs">
                Lubricant Sales
              </SelectItem>
            </SelectContent>
          </Select>
        )}

        {/* Status Filter */}
        <Select value={statusFilter} onValueChange={onStatusFilterChange}>
          <SelectTrigger className="h-8 w-[150px] text-xs">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL" className="text-xs">
              All Statuses
            </SelectItem>
            <SelectItem value="Draft" className="text-xs">
              Draft
            </SelectItem>
            <SelectItem value="Submitted" className="text-xs">
              Submitted
            </SelectItem>
            <SelectItem value="Under Reconciliation" className="text-xs">
              Under Reconciliation
            </SelectItem>
            <SelectItem value="Reconciled" className="text-xs">
              Reconciled
            </SelectItem>
            <SelectItem value="Returned" className="text-xs">
              Returned
            </SelectItem>
          </SelectContent>
        </Select>

        {/* Date Filter */}
        <Input
          type="date"
          value={dateFilter}
          onChange={(e) => onDateFilterChange(e.target.value)}
          className="h-8 w-[140px] text-xs"
        />

        {/* Clear Filters */}
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClearFilters}
            className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1"
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </Button>
        )}

        <div className="ml-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>
    </div>
  );
}
