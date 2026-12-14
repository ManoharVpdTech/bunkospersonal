"use client";

import * as React from "react";
import { Search, X, Plus, RefreshCw, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BunkOSStatus } from "@/types/common";

interface DispenserToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  statusFilter: BunkOSStatus | "ALL";
  onStatusFilterChange: (status: BunkOSStatus | "ALL") => void;
  onRefresh: () => void;
  onAddDispenser?: () => void;
  isRefreshing?: boolean;
}

export function DispenserToolbar({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onRefresh,
  onAddDispenser,
  isRefreshing = false,
}: DispenserToolbarProps) {
  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card p-3 rounded-lg border border-border shadow-2xs">
      {/* Search Input */}
      <div className="relative flex-1 min-w-[240px]">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          type="text"
          placeholder="Search by dispenser (D-01), nozzle (N-01), or fuel grade (MS, HSD)..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9 pr-8 h-9 text-sm w-full bg-background"
          aria-label="Search dispensers and nozzles"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 rounded focus:outline-hidden focus:ring-1 focus:ring-ring"
            aria-label="Clear search input"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Filter and Action Controls */}
      <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
        {/* Status Filter */}
        <div className="w-[140px] shrink-0">
          <Select
            value={statusFilter}
            onValueChange={(val) => onStatusFilterChange(val as BunkOSStatus | "ALL")}
          >
            <SelectTrigger className="h-9 text-xs bg-background" aria-label="Filter by dispenser status">
              <div className="flex items-center gap-1.5 truncate">
                <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <SelectValue placeholder="All Statuses" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Refresh Button */}
        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="h-9 px-2.5 shrink-0 bg-background"
          aria-label="Refresh dispensers list"
          title="Refresh dispensers list"
        >
          <RefreshCw
            className={`h-4 w-4 text-muted-foreground ${
              isRefreshing ? "animate-spin text-primary" : ""
            }`}
          />
        </Button>

        {/* Add Dispenser CTA */}
        {onAddDispenser && (
          <Button
            size="sm"
            onClick={onAddDispenser}
            className="h-9 gap-1.5 px-3.5 shrink-0 bg-primary hover:bg-primary/90 text-primary-foreground font-medium shadow-2xs"
            aria-label="Add new fuel dispenser"
          >
            <Plus className="h-4 w-4" />
            <span>Add Dispenser</span>
          </Button>
        )}
      </div>
    </div>
  );
}
