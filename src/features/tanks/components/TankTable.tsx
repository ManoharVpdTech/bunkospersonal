"use client";

import * as React from "react";
import {
  MoreHorizontal,
  Eye,
  Pencil,
  PowerOff,
  CheckCircle2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Database,
  Droplets,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status/StatusBadge";
import { NozzleBadge } from "@/features/dispensers/components/NozzleBadge";
import { FuelTank, TankSortField, TankSortDirection } from "@/types/tank";
import { formatVolume } from "@/lib/utils";

interface TankTableProps {
  tanks: FuelTank[];
  sortField: TankSortField;
  sortDirection: TankSortDirection;
  onSort: (field: TankSortField) => void;
  onViewTank: (tank: FuelTank) => void;
  onEditTank: (tank: FuelTank) => void;
  onToggleStatus: (tank: FuelTank) => void;
}

export function TankTable({
  tanks,
  sortField,
  sortDirection,
  onSort,
  onViewTank,
  onEditTank,
  onToggleStatus,
}: TankTableProps) {
  const renderSortIcon = (field: TankSortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground/60" />;
    }
    return sortDirection === "asc" ? (
      <ArrowUp className="h-3.5 w-3.5 text-primary" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-primary" />
    );
  };

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }).format(date);
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="w-full">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {/* Tank Identifier & Name */}
            <TableHead className="min-w-[280px]">
              <button
                type="button"
                onClick={() => onSort("tankNumber")}
                className="flex items-center gap-1.5 font-semibold text-foreground hover:text-primary transition-colors text-xs"
                aria-label="Sort by tank identifier"
              >
                <span>Storage Tank</span>
                {renderSortIcon("tankNumber")}
              </button>
            </TableHead>

            {/* Fuel Grade */}
            <TableHead className="w-[180px]">
              <button
                type="button"
                onClick={() => onSort("fuelType")}
                className="flex items-center gap-1.5 font-semibold text-foreground hover:text-primary transition-colors text-xs"
                aria-label="Sort by fuel grade"
              >
                <span>Fuel Grade</span>
                {renderSortIcon("fuelType")}
              </button>
            </TableHead>

            {/* Safe Capacity */}
            <TableHead className="w-[180px]">
              <button
                type="button"
                onClick={() => onSort("capacity")}
                className="flex items-center gap-1.5 font-semibold text-foreground hover:text-primary transition-colors text-xs"
                aria-label="Sort by tank capacity"
              >
                <span>Safe Capacity</span>
                {renderSortIcon("capacity")}
              </button>
            </TableHead>

            {/* Status */}
            <TableHead className="w-[120px]">
              <button
                type="button"
                onClick={() => onSort("status")}
                className="flex items-center gap-1.5 font-semibold text-foreground hover:text-primary transition-colors text-xs"
                aria-label="Sort by status"
              >
                <span>Status</span>
                {renderSortIcon("status")}
              </button>
            </TableHead>

            {/* Last Updated */}
            <TableHead className="w-[170px]">
              <button
                type="button"
                onClick={() => onSort("updatedAt")}
                className="flex items-center gap-1.5 font-semibold text-foreground hover:text-primary transition-colors text-xs"
                aria-label="Sort by last updated date"
              >
                <span>Last Updated</span>
                {renderSortIcon("updatedAt")}
              </button>
            </TableHead>

            {/* Actions */}
            <TableHead className="w-[90px] text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {tanks.map((tank) => (
            <TableRow
              key={tank.id}
              className="group hover:bg-muted/40 transition-colors cursor-pointer"
              onClick={() => onViewTank(tank)}
            >
              {/* Tank Identity */}
              <TableCell className="py-3.5">
                <div className="flex items-start gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary mt-0.5">
                    <Database className="h-4 w-4" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold px-1.5 py-0.5 rounded bg-muted text-foreground border border-border">
                        {tank.tankNumber}
                      </span>
                      <span className="font-semibold text-foreground text-sm">
                        {tank.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            tank.operatingStatus === "Open"
                              ? "bg-emerald-500"
                              : tank.operatingStatus === "Maintenance"
                              ? "bg-amber-500"
                              : "bg-slate-400"
                          }`}
                        />
                        {tank.operatingStatus}
                      </span>
                    </div>
                  </div>
                </div>
              </TableCell>

              {/* Fuel Grade */}
              <TableCell className="py-3.5">
                <div className="flex items-center gap-1.5">
                  <NozzleBadge fuelType={tank.fuelType} size="sm" />
                  <span className="text-xs text-muted-foreground hidden lg:inline">
                    {tank.fuelType.name}
                  </span>
                </div>
              </TableCell>

              {/* Capacity */}
              <TableCell className="py-3.5">
                <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-foreground tabular-nums">
                  <Droplets className="h-3.5 w-3.5 text-sky-600 shrink-0" />
                  <span>{formatVolume(tank.capacity)}</span>
                </div>
              </TableCell>

              {/* Status */}
              <TableCell className="py-3.5">
                <StatusBadge status={tank.status} size="sm" />
              </TableCell>

              {/* Updated */}
              <TableCell className="py-3.5 text-xs text-muted-foreground font-mono tabular-nums">
                {formatDate(tank.updatedAt)}
              </TableCell>

              {/* Actions Dropdown */}
              <TableCell
                className="py-3.5 text-right"
                onClick={(e) => e.stopPropagation()}
              >
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                      aria-label={`Actions for tank ${tank.tankNumber}`}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    <DropdownMenuItem
                      onClick={() => onViewTank(tank)}
                      className="gap-2 cursor-pointer"
                    >
                      <Eye className="h-4 w-4 text-muted-foreground" />
                      <span>View Details</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onEditTank(tank)}
                      className="gap-2 cursor-pointer"
                    >
                      <Pencil className="h-4 w-4 text-muted-foreground" />
                      <span>Edit Tank</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => onToggleStatus(tank)}
                      className={`gap-2 cursor-pointer ${
                        tank.status === "Active"
                          ? "text-rose-600 dark:text-rose-400 focus:text-rose-600"
                          : "text-emerald-600 dark:text-emerald-400 focus:text-emerald-600"
                      }`}
                    >
                      {tank.status === "Active" ? (
                        <>
                          <PowerOff className="h-4 w-4" />
                          <span>Deactivate</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Activate</span>
                        </>
                      )}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
