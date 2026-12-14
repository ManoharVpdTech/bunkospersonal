"use client";

import * as React from "react";
import {
  MoreHorizontal,
  Eye,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Building2,
  Fuel,
  Edit3,
  FileCheck2,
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
import { FuelDispensingStatusBadge } from "./FuelDispensingStatusBadge";
import {
  FuelDispensingRecord,
  FuelDispensingSortField,
  FuelDispensingSortDirection,
} from "@/types/fuel-dispensing";
import { FuelStation } from "@/types/station";
import { Shift } from "@/types/shift";
import { ManagedUser } from "@/types/user";
import { FuelDispenser } from "@/types/dispenser";
import { TooltipProvider } from "@/components/ui/tooltip";

interface FuelDispensingTableProps {
  records: FuelDispensingRecord[];
  sortField: FuelDispensingSortField;
  sortDirection: FuelDispensingSortDirection;
  onSort: (field: FuelDispensingSortField) => void;
  stationMap: Map<string, FuelStation>;
  shiftMap: Map<string, Shift>;
  userMap: Map<string, ManagedUser>;
  getDispensersForStation: (stationId: string) => FuelDispenser[];
  onViewDetails: (record: FuelDispensingRecord) => void;
  onOpenReview?: (record: FuelDispensingRecord) => void;
  onEditRecord?: (record: FuelDispensingRecord) => void;
  userRole?: string | null;
}

export function FuelDispensingTable({
  records,
  sortField,
  sortDirection,
  onSort,
  stationMap,
  shiftMap,
  userMap,
  getDispensersForStation,
  onViewDetails,
  onOpenReview,
  onEditRecord,
  userRole,
}: FuelDispensingTableProps) {
  const renderSortIcon = (field: FuelDispensingSortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground/60" />;
    }
    return sortDirection === "asc" ? (
      <ArrowUp className="h-3.5 w-3.5 text-primary" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-primary" />
    );
  };


  const formatNumber = (val?: number) => {
    if (val === undefined || isNaN(val)) return "—";
    return new Intl.NumberFormat("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);
  };

  const getNozzleInfo = (record: FuelDispensingRecord) => {
    const dispensers = getDispensersForStation(record.stationId);
    const dispenser = dispensers.find((d) => d.id === record.dispenserId);
    const nozzle = dispenser?.nozzles.find((n) => n.id === record.nozzleId);
    return {
      dispenserName: dispenser ? dispenser.name : record.dispenserId,
      nozzleNumber: nozzle ? nozzle.nozzleNumber : record.nozzleId,
    };
  };

  const isManager = userRole === "STATION_MANAGER" || userRole === "DEALER_OWNER";
  const isAttendant = userRole === "PUMP_OPERATOR";

  return (
    <TooltipProvider>
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead className="w-[180px]">
                <button
                  type="button"
                  className="flex items-center gap-1.5 font-semibold text-xs text-foreground tracking-normal hover:text-primary transition-colors"
                  onClick={() => onSort("stationId")}
                >
                  <span>Dispenser / Nozzle</span>
                  {renderSortIcon("stationId")}
                </button>
              </TableHead>

              <TableHead className="w-[180px]">
                <button
                  type="button"
                  className="flex items-center gap-1.5 font-semibold text-xs text-foreground tracking-normal hover:text-primary transition-colors"
                  onClick={() => onSort("shiftId")}
                >
                  <span>Station / Shift</span>
                  {renderSortIcon("shiftId")}
                </button>
              </TableHead>

              <TableHead className="w-[130px]">
                <button
                  type="button"
                  className="flex items-center gap-1.5 font-semibold text-xs text-foreground tracking-normal hover:text-primary transition-colors"
                  onClick={() => onSort("fuelType")}
                >
                  <span>Fuel Type</span>
                  {renderSortIcon("fuelType")}
                </button>
              </TableHead>

              <TableHead className="w-[120px] text-right font-semibold text-xs text-foreground tracking-normal">
                Opening (Units)
              </TableHead>

              <TableHead className="w-[120px] text-right font-semibold text-xs text-foreground tracking-normal">
                Closing (Units)
              </TableHead>

              <TableHead className="w-[150px] text-right">
                <button
                  type="button"
                  className="flex items-center justify-end gap-1.5 w-full font-semibold text-xs text-foreground tracking-normal hover:text-primary transition-colors"
                  onClick={() => onSort("dispensedQuantity")}
                >
                  <span>Dispensed Qty</span>
                  {renderSortIcon("dispensedQuantity")}
                </button>
              </TableHead>

              <TableHead className="w-[130px]">
                <button
                  type="button"
                  className="flex items-center gap-1.5 font-semibold text-xs text-foreground tracking-normal hover:text-primary transition-colors"
                  onClick={() => onSort("status")}
                >
                  <span>Status</span>
                  {renderSortIcon("status")}
                </button>
              </TableHead>

              <TableHead className="w-[80px] text-right font-semibold text-xs text-foreground tracking-normal">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {records.map((record) => {
              const station = stationMap.get(record.stationId);
              const shift = shiftMap.get(record.shiftId);
              const recorder = userMap.get(record.recordedBy);
              const nozzleInfo = getNozzleInfo(record);

              const canReview =
                isManager &&
                (record.status === "Submitted" || record.status === "Under Review");
              const canEdit =
                isAttendant && record.status === "Draft";

              return (
                <TableRow
                  key={record.id}
                  className="hover:bg-muted/40 cursor-pointer transition-colors"
                  onClick={() => onViewDetails(record)}
                >
                  {/* Dispenser & Nozzle */}
                  <TableCell className="font-medium" onClick={(e) => e.stopPropagation()}>
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-1.5">
                        <Fuel className="h-3.5 w-3.5 text-primary shrink-0" />
                        <span className="font-semibold text-sm text-foreground">
                          {nozzleInfo.dispenserName}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground pl-5">
                        <span className="font-medium text-foreground">
                          Nozzle {nozzleInfo.nozzleNumber}
                        </span>
                      </div>
                    </div>
                  </TableCell>

                  {/* Station & Shift */}
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-1.5 text-xs text-foreground font-medium">
                        <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span className="truncate max-w-[150px]" title={station?.name || record.stationId}>
                          {station?.name || record.stationId}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground pl-5">
                        <span className="font-mono text-xs font-semibold text-primary">
                          {shift?.shiftCode || record.shiftId}
                        </span>
                        <span>•</span>
                        <span className="truncate max-w-[90px]">{recorder?.name || record.recordedBy}</span>
                      </div>
                    </div>
                  </TableCell>

                  {/* Fuel Type */}
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <span className="rounded bg-muted px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                      {record.fuelType.name}
                    </span>
                  </TableCell>

                  {/* Opening Reading */}
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <span className="font-mono text-xs text-muted-foreground">
                      {formatNumber(record.openingReadingValue)}
                    </span>
                  </TableCell>

                  {/* Closing Reading */}
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <span className="font-mono text-xs text-muted-foreground">
                      {formatNumber(record.closingReadingValue)}
                    </span>
                  </TableCell>

                  {/* Dispensed Qty */}
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex flex-col items-end">
                      <span className="font-mono font-semibold text-sm text-foreground tracking-tight">
                        {formatNumber(record.dispensedQuantity)}
                      </span>
                      <span className="text-xs text-muted-foreground font-sans">
                        {record.unit} (Informational)
                      </span>
                    </div>
                  </TableCell>

                  {/* Status */}
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <FuelDispensingStatusBadge status={record.status} />
                  </TableCell>

                  {/* Actions */}
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-foreground"
                          aria-label={`Actions for record ${record.id}`}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem onClick={() => onViewDetails(record)}>
                          <Eye className="mr-2 h-4 w-4 text-muted-foreground" />
                          View Details
                        </DropdownMenuItem>

                        {canEdit && onEditRecord && (
                          <DropdownMenuItem onClick={() => onEditRecord(record)}>
                            <Edit3 className="mr-2 h-4 w-4 text-primary" />
                            Edit Record
                          </DropdownMenuItem>
                        )}

                        {canReview && onOpenReview && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => onOpenReview(record)}
                              className="text-emerald-600 dark:text-emerald-400 font-medium"
                            >
                              <FileCheck2 className="mr-2 h-4 w-4" />
                              Review Shift Records
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </TooltipProvider>
  );
}
