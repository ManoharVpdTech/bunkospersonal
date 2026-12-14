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
  MapPin,
  Phone,
  Mail,
  Building2,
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
import { FuelStation, StationSortField, SortDirection } from "@/types/station";

interface StationTableProps {
  stations: FuelStation[];
  sortField: StationSortField;
  sortDirection: SortDirection;
  onSort: (field: StationSortField) => void;
  onViewStation: (station: FuelStation) => void;
  onEditStation: (station: FuelStation) => void;
  onToggleStatus: (station: FuelStation) => void;
}

export function StationTable({
  stations,
  sortField,
  sortDirection,
  onSort,
  onViewStation,
  onEditStation,
  onToggleStatus,
}: StationTableProps) {
  const renderSortIcon = (field: StationSortField) => {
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
            {/* Station */}
            <TableHead className="w-[280px]">
              <button
                type="button"
                onClick={() => onSort("name")}
                className="flex items-center gap-1.5 font-semibold text-foreground hover:text-primary transition-colors text-xs"
                aria-label="Sort by station name"
              >
                <span>Station</span>
                {renderSortIcon("name")}
              </button>
            </TableHead>

            {/* Station Code */}
            <TableHead className="w-[140px]">
              <button
                type="button"
                onClick={() => onSort("code")}
                className="flex items-center gap-1.5 font-semibold text-foreground hover:text-primary transition-colors text-xs"
                aria-label="Sort by station code"
              >
                <span>Station Code</span>
                {renderSortIcon("code")}
              </button>
            </TableHead>

            {/* Location */}
            <TableHead className="min-w-[220px]">
              <button
                type="button"
                onClick={() => onSort("city")}
                className="flex items-center gap-1.5 font-semibold text-foreground hover:text-primary transition-colors text-xs"
                aria-label="Sort by city/location"
              >
                <span>Location</span>
                {renderSortIcon("city")}
              </button>
            </TableHead>

            {/* Contact */}
            <TableHead className="w-[180px]">Contact</TableHead>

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
          {stations.map((station) => (
            <TableRow
              key={station.id}
              className="group hover:bg-muted/40 transition-colors cursor-pointer"
              onClick={() => onViewStation(station)}
            >
              {/* Station Name & Operating Badge */}
              <TableCell className="py-3.5">
                <div className="flex items-start gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary mt-0.5">
                    <Building2 className="h-4 w-4" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="font-semibold text-foreground text-sm flex items-center gap-1.5">
                      {station.name}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            station.operatingStatus === "Open"
                              ? "bg-emerald-500"
                              : station.operatingStatus === "Maintenance"
                              ? "bg-amber-500"
                              : "bg-slate-400"
                          }`}
                        />
                        {station.operatingStatus}
                      </span>
                      <span>•</span>
                      <span>{station.dispenserCount || 0} Dispensers</span>
                    </div>
                  </div>
                </div>
              </TableCell>

              {/* Station Code */}
              <TableCell className="py-3.5">
                <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-muted text-muted-foreground border border-border/70">
                  {station.code}
                </span>
              </TableCell>

              {/* Location */}
              <TableCell className="py-3.5">
                <div className="space-y-0.5 text-xs">
                  <div className="flex items-center gap-1 text-foreground font-medium truncate max-w-[240px]">
                    <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span>{station.city}, {station.state}</span>
                  </div>
                  <div className="text-muted-foreground text-xs truncate max-w-[240px] pl-4">
                    {station.address}
                  </div>
                </div>
              </TableCell>

              {/* Contact */}
              <TableCell className="py-3.5">
                <div className="space-y-0.5 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1 text-foreground font-medium tabular-nums">
                    <Phone className="h-3 w-3 text-muted-foreground shrink-0" />
                    <span>{station.phone}</span>
                  </div>
                  {station.email && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground truncate max-w-[160px]">
                      <Mail className="h-3 w-3 text-muted-foreground shrink-0" />
                      <span className="truncate">{station.email}</span>
                    </div>
                  )}
                </div>
              </TableCell>

              {/* Status */}
              <TableCell className="py-3.5">
                <StatusBadge status={station.status} size="sm" />
              </TableCell>

              {/* Updated */}
              <TableCell className="py-3.5 text-xs text-muted-foreground font-mono tabular-nums">
                {formatDate(station.updatedAt)}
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
                      aria-label={`Actions for ${station.name}`}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    <DropdownMenuItem
                      onClick={() => onViewStation(station)}
                      className="gap-2 cursor-pointer"
                    >
                      <Eye className="h-4 w-4 text-muted-foreground" />
                      <span>View Details</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onEditStation(station)}
                      className="gap-2 cursor-pointer"
                    >
                      <Pencil className="h-4 w-4 text-muted-foreground" />
                      <span>Edit Station</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => onToggleStatus(station)}
                      className={`gap-2 cursor-pointer ${
                        station.status === "Active"
                          ? "text-rose-600 dark:text-rose-400 focus:text-rose-600"
                          : "text-emerald-600 dark:text-emerald-400 focus:text-emerald-600"
                      }`}
                    >
                      {station.status === "Active" ? (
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
