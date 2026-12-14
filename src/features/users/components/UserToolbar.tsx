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
import { WebRole } from "@/types/common";
import { FuelStation } from "@/types/station";

interface UserToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  roleFilter: WebRole | "ALL";
  onRoleFilterChange: (value: WebRole | "ALL") => void;
  statusFilter: "Active" | "Inactive" | "ALL";
  onStatusFilterChange: (value: "Active" | "Inactive" | "ALL") => void;
  stationFilter: string | "ALL";
  onStationFilterChange: (value: string | "ALL") => void;
  stations: FuelStation[];
  onRefresh: () => void;
  onAddUser?: () => void;
  isRefreshing?: boolean;
}

export function UserToolbar({
  searchQuery,
  onSearchChange,
  roleFilter,
  onRoleFilterChange,
  statusFilter,
  onStatusFilterChange,
  stationFilter,
  onStationFilterChange,
  stations,
  onRefresh,
  onAddUser,
  isRefreshing = false,
}: UserToolbarProps) {
  const hasActiveFilters = searchQuery !== "" || roleFilter !== "ALL" || statusFilter !== "ALL" || stationFilter !== "ALL";

  const clearAllFilters = () => {
    onSearchChange("");
    onRoleFilterChange("ALL");
    onStatusFilterChange("ALL");
    onStationFilterChange("ALL");
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      {/* Search & Filter Group */}
      <div className="flex flex-1 flex-wrap items-center gap-2.5">
        {/* Search Bar */}
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search by name, email, phone..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9 h-9 text-sm bg-background border-border"
            aria-label="Search users"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground cursor-pointer"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Role Filter */}
        <div className="w-[170px]">
          <Select
            value={roleFilter}
            onValueChange={(val) => onRoleFilterChange(val as WebRole | "ALL")}
          >
            <SelectTrigger className="h-9 text-xs bg-background border-border" aria-label="Filter by role">
              <div className="flex items-center gap-1.5 truncate">
                <Filter className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <SelectValue placeholder="All Roles" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Roles</SelectItem>
              <SelectItem value="DEALER_OWNER">Dealer / Owner</SelectItem>
              <SelectItem value="STATION_MANAGER">Station Manager</SelectItem>
              <SelectItem value="PUMP_OPERATOR">Pump Attendant</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Status Filter */}
        <div className="w-[130px]">
          <Select
            value={statusFilter}
            onValueChange={(val) => onStatusFilterChange(val as "Active" | "Inactive" | "ALL")}
          >
            <SelectTrigger className="h-9 text-xs bg-background border-border" aria-label="Filter by status">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Status</SelectItem>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Station Filter */}
        <div className="w-[190px]">
          <Select
            value={stationFilter}
            onValueChange={onStationFilterChange}
          >
            <SelectTrigger className="h-9 text-xs bg-background border-border" aria-label="Filter by station">
              <SelectValue placeholder="All Stations" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Stations</SelectItem>
              {stations.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Reset Filter Button */}
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearAllFilters}
            className="h-9 px-2 text-xs text-muted-foreground hover:text-foreground gap-1"
          >
            <X className="h-3.5 w-3.5" />
            <span>Reset</span>
          </Button>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2 self-end sm:self-auto">
        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="h-9 px-3 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          aria-label="Refresh user list"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
          <span className="hidden sm:inline">Refresh</span>
        </Button>

        {onAddUser && (
          <Button
            onClick={onAddUser}
            size="sm"
            className="h-9 gap-1.5 text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-medium shadow-2xs"
            aria-label="Add new user"
          >
            <Plus className="h-4 w-4" />
            <span>Add User</span>
          </Button>
        )}
      </div>
    </div>
  );
}
