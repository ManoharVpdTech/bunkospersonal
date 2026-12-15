"use client";

import * as React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  InventoryMovement,
  MovementFilter,
  InventoryMovementType,
} from "@/types/inventory";
import { FuelStation } from "@/types/station";
import { FuelTank } from "@/types/tank";
import { FuelTypeRef } from "@/types/dispenser";
import { ManagedUser } from "@/types/user";
import { Search, RotateCcw, Building2, Fuel, ArrowDownLeft, ArrowUpRight, SlidersHorizontal } from "lucide-react";

interface InventoryMovementTableProps {
  movements: InventoryMovement[];
  filter: MovementFilter;
  onFilterChange: (newFilter: MovementFilter) => void;
  stations: FuelStation[];
  tanks: FuelTank[];
  fuelTypes: FuelTypeRef[];
  stationMap: Map<string, FuelStation>;
  tankMap: Map<string, FuelTank>;
  userMap: Map<string, ManagedUser>;
  isDealer: boolean;
}

export function InventoryMovementTable({
  movements,
  filter,
  onFilterChange,
  stations,
  tanks,
  fuelTypes,
  stationMap,
  tankMap,
  userMap,
  isDealer,
}: InventoryMovementTableProps) {
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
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

  const handleMovementTypeChange = (type: string) => {
    onFilterChange({
      ...filter,
      movementType: type as InventoryMovementType | "ALL",
    });
  };

  const handleReset = () => {
    onFilterChange({
      stationId: isDealer ? "ALL" : filter.stationId,
      tankId: "ALL",
      fuelTypeId: "ALL",
      movementType: "ALL",
      search: "",
    });
  };

  const hasActiveFilters =
    (isDealer && filter.stationId !== "ALL") ||
    filter.tankId !== "ALL" ||
    filter.fuelTypeId !== "ALL" ||
    filter.movementType !== "ALL" ||
    !!filter.search;

  const getMovementBadge = (type: InventoryMovementType) => {
    switch (type) {
      case "RECEIPT":
        return (
          <Badge
            variant="outline"
            className="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-medium"
          >
            <ArrowDownLeft className="h-3 w-3 mr-1" />
            RECEIPT
          </Badge>
        );
      case "DISPENSING":
        return (
          <Badge
            variant="outline"
            className="border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 font-medium"
          >
            <ArrowUpRight className="h-3 w-3 mr-1" />
            DISPENSING
          </Badge>
        );
      case "ADJUSTMENT":
        return (
          <Badge
            variant="outline"
            className="border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 font-medium"
          >
            <SlidersHorizontal className="h-3 w-3 mr-1" />
            ADJUSTMENT
          </Badge>
        );
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Sub-toolbar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between bg-card p-3 rounded-lg border border-border">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search movements by reason, reference, or tank..."
            value={filter.search || ""}
            onChange={handleSearch}
            className="pl-9 h-8 text-xs"
          />
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          {isDealer && (
            <div className="w-[160px]">
              <Select
                value={filter.stationId || "ALL"}
                onValueChange={handleStationChange}
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="All Stations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Stations</SelectItem>
                  {stations.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="w-[140px]">
            <Select
              value={filter.tankId || "ALL"}
              onValueChange={handleTankChange}
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="All Tanks" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Tanks</SelectItem>
                {tanks.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.tankNumber}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="w-[140px]">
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
                    {ft.code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="w-[140px]">
            <Select
              value={filter.movementType || "ALL"}
              onValueChange={handleMovementTypeChange}
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="All Movement Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Types</SelectItem>
                <SelectItem value="RECEIPT">Receipt (+)</SelectItem>
                <SelectItem value="DISPENSING">Dispensing (−)</SelectItem>
                <SelectItem value="ADJUSTMENT">Adjustment (±)</SelectItem>
              </SelectContent>
            </Select>
          </div>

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

      {/* Table */}
      <div className="rounded-lg border border-border bg-card shadow-sm overflow-hidden">
        {movements.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-foreground">
              No inventory movements found
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Try modifying search or filter criteria.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead className="w-[160px]">Date & Time</TableHead>
                  <TableHead className="w-[160px]">Tank & Station</TableHead>
                  <TableHead className="w-[120px]">Fuel Grade</TableHead>
                  <TableHead className="w-[130px]">Movement</TableHead>
                  <TableHead className="text-right w-[120px]">Quantity</TableHead>
                  <TableHead className="min-w-[200px]">Reason / Reference</TableHead>
                  <TableHead className="w-[130px]">Recorded By</TableHead>
                  <TableHead className="w-[100px]">Status</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {movements.map((mov) => {
                  const tank = tankMap.get(mov.tankId);
                  const station = stationMap.get(mov.stationId);
                  const recorder = userMap.get(mov.recordedBy);

                  return (
                    <TableRow key={mov.id} className="hover:bg-muted/40 transition-colors">
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {new Date(mov.recordedAt).toLocaleString("en-IN", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </TableCell>

                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium text-foreground text-xs flex items-center gap-1">
                            <Fuel className="h-3.5 w-3.5 text-primary" />
                            {tank?.tankNumber || mov.tankId}
                          </span>
                          <span className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                            <Building2 className="h-3 w-3" />
                            {station?.name || mov.stationId}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell>
                        <span className="font-semibold text-xs text-foreground">
                          {mov.fuelType.name}
                        </span>
                      </TableCell>

                      <TableCell>{getMovementBadge(mov.movementType)}</TableCell>

                      <TableCell className="text-right font-mono font-semibold text-xs">
                        <span
                          className={
                            mov.quantity > 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }
                        >
                          {mov.quantity > 0
                            ? `+${mov.quantity.toLocaleString("en-IN")}`
                            : `${mov.quantity.toLocaleString("en-IN")}`}{" "}
                          L
                        </span>
                      </TableCell>

                      <TableCell>
                        <div className="flex flex-col text-xs">
                          <span className="font-medium text-foreground">
                            {mov.reason || "Physical stock movement"}
                          </span>
                          {mov.referenceId && (
                            <span className="text-xs text-muted-foreground font-mono mt-0.5">
                              Ref: {mov.referenceId}
                            </span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="text-xs text-muted-foreground">
                        {recorder?.fullName || mov.recordedBy}
                      </TableCell>

                      <TableCell>
                        <Badge
                          variant="outline"
                          className="text-xs uppercase font-mono px-1.5 py-0"
                        >
                          {mov.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
