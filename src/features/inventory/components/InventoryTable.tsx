"use client";

import * as React from "react";
import {
  Eye,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Building2,
  Fuel,
  SlidersHorizontal,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { FuelInventory, InventorySortField, InventorySortDirection } from "@/types/inventory";
import { FuelStation } from "@/types/station";
import { FuelTank } from "@/types/tank";
import { InventoryStatusBadge } from "./InventoryStatusBadge";

interface InventoryTableProps {
  inventories: FuelInventory[];
  stationMap: Map<string, FuelStation>;
  tankMap: Map<string, FuelTank>;
  sortField: InventorySortField;
  sortDirection: InventorySortDirection;
  onSort: (field: InventorySortField) => void;
  onViewDetails: (inventory: FuelInventory) => void;
  onRequestAdjustment?: (inventory: FuelInventory) => void;
  isManager?: boolean;
}

export function InventoryTable({
  inventories,
  stationMap,
  tankMap,
  sortField,
  sortDirection,
  onSort,
  onViewDetails,
  onRequestAdjustment,
  isManager = false,
}: InventoryTableProps) {
  const formatVol = (litres: number) => {
    return `${litres.toLocaleString("en-IN")} L`;
  };

  const getSortIcon = (field: InventorySortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="ml-1.5 h-3.5 w-3.5 text-muted-foreground/60" />;
    }
    return sortDirection === "asc" ? (
      <ArrowUp className="ml-1.5 h-3.5 w-3.5 text-primary" />
    ) : (
      <ArrowDown className="ml-1.5 h-3.5 w-3.5 text-primary" />
    );
  };

  const getProgressColor = (status: FuelInventory["stockStatus"]) => {
    switch (status) {
      case "Critical":
        return "bg-rose-500";
      case "Low":
        return "bg-amber-500";
      case "Unavailable":
        return "bg-slate-400";
      default:
        return "bg-emerald-500";
    }
  };

  return (
    <div className="rounded-lg border border-border bg-card shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead className="w-[180px]">
                <button
                  type="button"
                  onClick={() => onSort("tankId")}
                  className="flex items-center text-xs font-semibold tracking-normal text-muted-foreground hover:text-foreground"
                >
                  Tank & Station
                  {getSortIcon("tankId")}
                </button>
              </TableHead>

              <TableHead className="w-[140px]">
                <button
                  type="button"
                  onClick={() => onSort("fuelType")}
                  className="flex items-center text-xs font-semibold tracking-normal text-muted-foreground hover:text-foreground"
                >
                  Fuel Grade
                  {getSortIcon("fuelType")}
                </button>
              </TableHead>

              <TableHead className="text-right w-[110px]">
                <button
                  type="button"
                  onClick={() => onSort("tankCapacity")}
                  className="inline-flex items-center justify-end text-xs font-semibold tracking-normal text-muted-foreground hover:text-foreground"
                >
                  Capacity
                  {getSortIcon("tankCapacity")}
                </button>
              </TableHead>

              <TableHead className="min-w-[240px]">
                <span className="text-xs font-semibold tracking-normal text-muted-foreground">
                  Stock Breakdown (Open + Recv - Disp ± Adj)
                </span>
              </TableHead>

              <TableHead className="text-right w-[120px]">
                <button
                  type="button"
                  onClick={() => onSort("closingStock")}
                  className="inline-flex items-center justify-end text-xs font-semibold tracking-normal text-muted-foreground hover:text-foreground"
                >
                  Current Stock
                  {getSortIcon("closingStock")}
                </button>
              </TableHead>

              <TableHead className="w-[160px]">
                <button
                  type="button"
                  onClick={() => onSort("stockLevelPercentage")}
                  className="flex items-center text-xs font-semibold tracking-normal text-muted-foreground hover:text-foreground"
                >
                  Level (%)
                  {getSortIcon("stockLevelPercentage")}
                </button>
              </TableHead>

              <TableHead className="w-[130px]">
                <button
                  type="button"
                  onClick={() => onSort("stockStatus")}
                  className="flex items-center text-xs font-semibold tracking-normal text-muted-foreground hover:text-foreground"
                >
                  Status
                  {getSortIcon("stockStatus")}
                </button>
              </TableHead>

              <TableHead className="text-right w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {inventories.map((inv) => {
              const tank = tankMap.get(inv.tankId);
              const station = stationMap.get(inv.stationId);

              return (
                <TableRow key={inv.id} className="hover:bg-muted/40 transition-colors">
                  {/* Tank & Station */}
                  <TableCell>
                    <div className="flex flex-col">
                      <div className="flex items-center gap-1.5 font-medium text-foreground">
                        <Fuel className="h-4 w-4 text-primary shrink-0" />
                        <span>{tank?.tankNumber || inv.tankId}</span>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                        <Building2 className="h-3 w-3 shrink-0" />
                        <span className="truncate max-w-[150px]">
                          {station?.name || inv.stationId}
                        </span>
                      </div>
                    </div>
                  </TableCell>

                  {/* Fuel Grade */}
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-semibold text-foreground text-xs">
                        {inv.fuelType.name}
                      </span>
                      <span className="text-xs text-muted-foreground font-mono">
                        {inv.fuelType.code}
                      </span>
                    </div>
                  </TableCell>

                  {/* Capacity */}
                  <TableCell className="text-right font-mono text-sm font-medium text-muted-foreground">
                    {formatVol(inv.tankCapacity)}
                  </TableCell>

                  {/* Stock Breakdown Formula */}
                  <TableCell>
                    <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
                      <span title="Opening Stock" className="text-foreground/80">
                        {inv.openingStock.toLocaleString()}
                      </span>
                      {inv.fuelReceived > 0 && (
                        <span title="Received" className="text-emerald-600 dark:text-emerald-400">
                          +{inv.fuelReceived.toLocaleString()}
                        </span>
                      )}
                      {inv.fuelDispensed > 0 && (
                        <span title="Dispensed" className="text-rose-600 dark:text-rose-400">
                          -{inv.fuelDispensed.toLocaleString()}
                        </span>
                      )}
                      {inv.adjustments !== 0 && (
                        <span
                          title="Adjustments"
                          className={
                            inv.adjustments > 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-amber-600 dark:text-amber-400"
                          }
                        >
                          {inv.adjustments > 0 ? `+${inv.adjustments}` : inv.adjustments}
                        </span>
                      )}
                      <span className="text-muted-foreground/60">=</span>
                      <span className="font-semibold text-foreground">
                        {inv.closingStock.toLocaleString()} L
                      </span>
                    </div>
                  </TableCell>

                  {/* Current Stock */}
                  <TableCell className="text-right font-mono text-sm font-semibold text-foreground">
                    {formatVol(inv.closingStock)}
                  </TableCell>

                  {/* Level Progress Bar & % */}
                  <TableCell>
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-medium text-foreground">
                          {inv.stockLevelPercentage.toFixed(1)}%
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {formatVol(inv.availableCapacity)} free
                        </span>
                      </div>
                      <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-colors ${getProgressColor(inv.stockStatus)}`}
                          style={{ width: `${Math.min(100, Math.max(0, inv.stockLevelPercentage))}%` }}
                        />
                      </div>
                    </div>
                  </TableCell>

                  {/* Status Badge */}
                  <TableCell>
                    <InventoryStatusBadge status={inv.stockStatus} />
                  </TableCell>

                  {/* Actions */}
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onViewDetails(inv)}
                        className="h-8 px-2 text-xs"
                      >
                        <Eye className="h-3.5 w-3.5 mr-1" />
                        Details
                      </Button>
                      {isManager && onRequestAdjustment && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onRequestAdjustment(inv)}
                          className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
                          title="Request physical stock adjustment"
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
