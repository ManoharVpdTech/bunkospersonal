"use client";

import * as React from "react";
import {
  MoreHorizontal,
  Eye,
  CheckCircle2,
  RotateCcw,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Building2,
  Clock,
  User,
  Fuel,
  ChevronRight,
  ChevronDown,
  AlertTriangle,
} from "lucide-react";
import { groupMeterReadingsByShift } from "../services/meterReadingService";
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
import { Badge } from "@/components/ui/badge";
import { MeterReadingStatusBadge } from "./MeterReadingStatusBadge";
import {
  MeterReading,
  MeterReadingSortField,
  MeterReadingSortDirection,
} from "@/types/meter-reading";
import { FuelStation } from "@/types/station";
import { Shift } from "@/types/shift";
import { ManagedUser } from "@/types/user";
import { FuelDispenser } from "@/types/dispenser";
import { TooltipProvider } from "@/components/ui/tooltip";

interface MeterReadingTableProps {
  readings: MeterReading[];
  sortField: MeterReadingSortField;
  sortDirection: MeterReadingSortDirection;
  onSort: (field: MeterReadingSortField) => void;
  stationMap: Map<string, FuelStation>;
  shiftMap: Map<string, Shift>;
  userMap: Map<string, ManagedUser>;
  getDispensersForStation: (stationId: string) => FuelDispenser[];
  onViewDetails: (reading: MeterReading) => void;
  onOpenVerification?: (reading: MeterReading, action: "VERIFY" | "RETURN") => void;
  onEditReading?: (reading: MeterReading) => void;
  userRole?: string | null;
}

function fmt(val: number) {
  return new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(val);
}

function fmtTime(isoStr: string) {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit", hour12: true,
    }).format(new Date(isoStr));
  } catch { return isoStr; }
}

export function MeterReadingTable({
  readings,
  sortField,
  sortDirection,
  onSort,
  stationMap,
  shiftMap,
  userMap,
  getDispensersForStation,
  onViewDetails,
  onOpenVerification,
  onEditReading,
  userRole,
}: MeterReadingTableProps) {
  const isManager = userRole === "STATION_MANAGER" || userRole === "DEALER_OWNER";
  const isAttendant = userRole === "PUMP_OPERATOR";
  const [expandedShifts, setExpandedShifts] = React.useState<Record<string, boolean>>({});

  const toggleShiftExpand = (shiftId: string) => {
    setExpandedShifts((prev) => ({ ...prev, [shiftId]: !prev[shiftId] }));
  };

  const renderSortIcon = (field: MeterReadingSortField) => {
    if (sortField !== field) return <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground/60" />;
    return sortDirection === "asc"
      ? <ArrowUp className="h-3.5 w-3.5 text-primary" />
      : <ArrowDown className="h-3.5 w-3.5 text-primary" />;
  };

  const resolveNozzleInfo = (reading: MeterReading) => {
    const dispensers = getDispensersForStation(reading.stationId);
    const dispenser = dispensers.find((d) => d.id === reading.dispenserId);
    const nozzle = dispenser?.nozzles.find((n) => n.id === reading.nozzleId);
    return {
      dispenserName: dispenser?.name || reading.dispenserId,
      nozzleNumber: nozzle?.nozzleNumber || reading.nozzleId,
      fuelCode: nozzle?.fuelType?.code || nozzle?.fuelType?.name || "FUEL",
    };
  };

  // ── MANAGER VIEW: 1 expandable row per Shift → expand to inspect every Dispenser / Nozzle ──
  if (isManager) {
    const shiftGroups = groupMeterReadingsByShift(readings);

    return (
      <TooltipProvider>
        <div className="rounded-md border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="w-[36px]" />
                <TableHead className="text-xs font-semibold uppercase tracking-wider">
                  <button className="flex items-center gap-1.5 hover:text-primary" onClick={() => onSort("stationId")}>
                    Station / Shift {renderSortIcon("stationId")}
                  </button>
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wider">
                  Nozzles Logged
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wider text-right">
                  Total Dispensed (L)
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wider">
                  <button className="flex items-center gap-1.5 hover:text-primary" onClick={() => onSort("recordedAt")}>
                    Recorded By {renderSortIcon("recordedAt")}
                  </button>
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wider">
                  <button className="flex items-center gap-1.5 hover:text-primary" onClick={() => onSort("status")}>
                    Status {renderSortIcon("status")}
                  </button>
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wider text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shiftGroups.map((group) => {
                const station = stationMap.get(group.stationId);
                const shift = shiftMap.get(group.shiftId);
                const uniqueRecorders = Array.from(
                  new Set(group.recordedByIds.map((id) => userMap.get(id)?.name || id))
                );
                const isExpanded = !!expandedShifts[group.shiftId];
                const openingDone = group.nozzles.filter((n) => !!n.opening).length;
                const closingDone = group.nozzles.filter((n) => !!n.closing).length;

                return (
                  <React.Fragment key={group.shiftId}>
                    <TableRow
                      className="hover:bg-muted/40 cursor-pointer transition-colors"
                      onClick={() => toggleShiftExpand(group.shiftId)}
                    >
                      {/* Expand Chevron */}
                      <TableCell className="pr-0">
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4 text-primary" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        )}
                      </TableCell>

                      {/* Station / Shift */}
                      <TableCell>
                        <div className="flex flex-col gap-0.5">
                          <div className="flex items-center gap-1.5 text-xs font-medium">
                            <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                            <span className="truncate max-w-[160px]">{station?.name || group.stationId}</span>
                          </div>
                          <div className="flex items-center gap-1.5 pl-5">
                            <span className="text-[11px] font-mono font-semibold text-primary">
                              {shift?.shiftCode || group.shiftId}
                            </span>
                            {shift?.shiftDate && (
                              <span className="text-[10px] font-mono text-muted-foreground">
                                • {shift.shiftDate}
                              </span>
                            )}
                          </div>
                        </div>
                      </TableCell>

                      {/* Nozzles Summary */}
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1.5">
                            <Badge variant="outline" className="text-[11px] font-mono gap-1">
                              <Fuel className="h-3 w-3 text-primary" />
                              {group.nozzles.length} Nozzle{group.nozzles.length === 1 ? "" : "s"}
                            </Badge>
                            {group.hasNegativeAnomaly && (
                              <Badge variant="destructive" className="text-[10px] gap-1 px-1.5 py-0">
                                <AlertTriangle className="h-2.5 w-2.5" />
                                Check
                              </Badge>
                            )}
                          </div>
                          <span className="text-[10px] text-muted-foreground font-mono">
                            Open: {openingDone}/{group.nozzles.length} • Close: {closingDone}/{group.nozzles.length}
                          </span>
                        </div>
                      </TableCell>

                      {/* Total Dispensed Volume */}
                      <TableCell className="text-right">
                        {group.pairedCount > 0 ? (
                          <div className="flex flex-col items-end gap-0.5">
                            <span className="font-mono font-bold text-sm text-foreground">
                              {fmt(group.totalActualSales)} L
                            </span>
                            {group.totalPumpTesting > 0 && (
                              <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400">
                                Meter: {fmt(group.totalVolumeDispensed)} L • Test: -{fmt(group.totalPumpTesting)} L
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">Pending closing</span>
                        )}
                      </TableCell>

                      {/* Recorded By */}
                      <TableCell>
                        <div className="flex flex-col gap-0.5">
                          <div className="flex items-center gap-1.5 text-xs font-medium">
                            <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                            <span className="truncate max-w-[140px]" title={uniqueRecorders.join(", ")}>
                              {uniqueRecorders.join(", ")}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 text-[11px] text-muted-foreground pl-5">
                            <Clock className="h-3 w-3 shrink-0" />
                            <span>{fmtTime(group.latestRecordedAt)}</span>
                          </div>
                        </div>
                      </TableCell>

                      {/* Status */}
                      <TableCell>
                        <MeterReadingStatusBadge status={group.aggregateStatus} />
                      </TableCell>

                      {/* Actions */}
                      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuItem onClick={() => toggleShiftExpand(group.shiftId)}>
                              <Eye className="mr-2 h-4 w-4 text-muted-foreground" />
                              {isExpanded ? "Hide Nozzles" : `Show ${group.nozzles.length} Nozzles`}
                            </DropdownMenuItem>
                            {group.pendingTarget && onOpenVerification && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => onOpenVerification(group.pendingTarget!, "VERIFY")}
                                  className="text-emerald-600 font-medium"
                                >
                                  <CheckCircle2 className="mr-2 h-4 w-4" />
                                  Verify {group.pendingTarget.readingType === "CLOSING" ? "Closing" : "Opening"} Meters
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => onOpenVerification(group.pendingTarget!, "RETURN")}
                                  className="text-destructive font-medium"
                                >
                                  <RotateCcw className="mr-2 h-4 w-4" />
                                  Return for Revision
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>

                    {/* Expanded Per-Nozzle Table */}
                    {isExpanded && (
                      <TableRow className="bg-muted/20 hover:bg-muted/20">
                        <TableCell colSpan={7} className="p-0">
                          <div className="px-6 py-3 border-y border-border/60">
                            <div className="rounded-md border bg-card overflow-hidden">
                              <Table>
                                <TableHeader>
                                  <TableRow className="bg-muted/40">
                                    <TableHead className="text-[11px] font-semibold uppercase">Dispenser / Nozzle</TableHead>
                                    <TableHead className="text-[11px] font-semibold uppercase">Fuel</TableHead>
                                    <TableHead className="text-[11px] font-semibold uppercase text-right">Opening</TableHead>
                                    <TableHead className="text-[11px] font-semibold uppercase text-right">Closing</TableHead>
                                    <TableHead className="text-[11px] font-semibold uppercase text-right">Testing</TableHead>
                                    <TableHead className="text-[11px] font-semibold uppercase text-right">Net Sold (L)</TableHead>
                                    <TableHead className="text-[11px] font-semibold uppercase">Status</TableHead>
                                    <TableHead className="text-[11px] font-semibold uppercase text-right">Inspect</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {group.nozzles.map((pair) => {
                                    const rep = pair.closing || pair.opening || group.representative;
                                    const info = resolveNozzleInfo(rep);
                                    const nozzleStatus = pair.closing?.status || pair.opening?.status || rep.status;
                                    return (
                                      <TableRow key={pair.nozzleId} className="hover:bg-muted/30">
                                        <TableCell className="text-xs">
                                          <div className="font-semibold text-foreground">{info.dispenserName}</div>
                                          <div className="text-[11px] font-mono text-muted-foreground">
                                            Nozzle {info.nozzleNumber}
                                          </div>
                                        </TableCell>
                                        <TableCell>
                                          <Badge variant="outline" className="text-[10px] font-mono">
                                            {info.fuelCode}
                                          </Badge>
                                        </TableCell>
                                        <TableCell className="text-right font-mono text-xs">
                                          {pair.opening ? (
                                            <div>
                                              <span className="font-bold text-foreground">{fmt(pair.opening.readingValue)}</span>
                                              <div className="text-[10px] text-muted-foreground">{fmtTime(pair.opening.recordedAt)}</div>
                                            </div>
                                          ) : "—"}
                                        </TableCell>
                                        <TableCell className="text-right font-mono text-xs">
                                          {pair.closing ? (
                                            <div>
                                              <span className="font-bold text-foreground">{fmt(pair.closing.readingValue)}</span>
                                              <div className="text-[10px] text-muted-foreground">{fmtTime(pair.closing.recordedAt)}</div>
                                            </div>
                                          ) : (
                                            <span className="text-muted-foreground">Pending</span>
                                          )}
                                        </TableCell>
                                        <TableCell className="text-right font-mono text-xs">
                                          {pair.pumpTestingLitres > 0 ? (
                                            <span className="text-amber-700 dark:text-amber-400 font-medium">
                                              -{fmt(pair.pumpTestingLitres)} L
                                            </span>
                                          ) : (
                                            <span className="text-muted-foreground">0.00</span>
                                          )}
                                        </TableCell>
                                        <TableCell className="text-right">
                                          {pair.actualSalesLitres !== null ? (
                                            <div className="flex flex-col items-end">
                                              <span
                                                className={`font-mono font-bold text-xs px-2 py-0.5 rounded-full inline-block ${
                                                  pair.volumeDispensed !== null && pair.volumeDispensed < 0
                                                    ? "bg-rose-500/10 text-rose-700 dark:text-rose-400"
                                                    : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                                }`}
                                              >
                                                {fmt(pair.actualSalesLitres)} L
                                              </span>
                                              {pair.pumpTestingLitres > 0 && pair.volumeDispensed !== null && (
                                                <span className="text-[10px] font-mono text-muted-foreground">
                                                  Meter: {fmt(pair.volumeDispensed)} L
                                                </span>
                                              )}
                                            </div>
                                          ) : "—"}
                                        </TableCell>
                                        <TableCell>
                                          <MeterReadingStatusBadge status={nozzleStatus} />
                                        </TableCell>
                                        <TableCell className="text-right">
                                          <div className="flex items-center justify-end gap-1">
                                            {pair.opening && (
                                              <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-7 px-2 text-[11px]"
                                                onClick={() => onViewDetails(pair.opening!)}
                                              >
                                                Open
                                              </Button>
                                            )}
                                            {pair.closing && (
                                              <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-7 px-2 text-[11px]"
                                                onClick={() => onViewDetails(pair.closing!)}
                                              >
                                                Close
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
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </TooltipProvider>
    );
  }

  // ── ATTENDANT / DEALER VIEW: one row per reading (original) ──────────────
  return (
    <TooltipProvider>
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead>
                <button className="flex items-center gap-1.5 font-semibold text-xs uppercase tracking-wider hover:text-primary" onClick={() => onSort("stationId")}>
                  Station / Shift {renderSortIcon("stationId")}
                </button>
              </TableHead>
              <TableHead>
                <button className="flex items-center gap-1.5 font-semibold text-xs uppercase tracking-wider hover:text-primary" onClick={() => onSort("readingType")}>
                  Type {renderSortIcon("readingType")}
                </button>
              </TableHead>
              <TableHead className="text-right">
                <button className="flex items-center justify-end gap-1.5 w-full font-semibold text-xs uppercase tracking-wider hover:text-primary" onClick={() => onSort("readingValue")}>
                  Reading (Units) {renderSortIcon("readingValue")}
                </button>
              </TableHead>
              <TableHead>
                <button className="flex items-center gap-1.5 font-semibold text-xs uppercase tracking-wider hover:text-primary" onClick={() => onSort("recordedAt")}>
                  Recorded By & At {renderSortIcon("recordedAt")}
                </button>
              </TableHead>
              <TableHead>
                <button className="flex items-center gap-1.5 font-semibold text-xs uppercase tracking-wider hover:text-primary" onClick={() => onSort("status")}>
                  Status {renderSortIcon("status")}
                </button>
              </TableHead>
              <TableHead className="text-right font-semibold text-xs uppercase tracking-wider">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {readings.map(reading => {
              const station = stationMap.get(reading.stationId);
              const shift = shiftMap.get(reading.shiftId);
              const recorder = userMap.get(reading.recordedBy);
              const isOpening = reading.readingType === "OPENING";
              const canEdit = isAttendant && (reading.status === "Draft" || reading.status === "Returned");

              return (
                <TableRow key={reading.id} className="hover:bg-muted/40 cursor-pointer" onClick={() => onViewDetails(reading)}>
                  <TableCell onClick={e => e.stopPropagation()}>
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-1.5 text-xs font-medium">
                        <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span className="truncate max-w-[160px]">{station?.name || reading.stationId}</span>
                      </div>
                      <span className="text-[11px] font-mono font-semibold text-primary pl-5">
                        {shift?.shiftCode || reading.shiftId}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell onClick={e => e.stopPropagation()}>
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider ${
                      isOpening
                        ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20"
                        : "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border border-indigo-500/20"
                    }`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${isOpening ? "bg-amber-500" : "bg-indigo-500"}`} />
                      {reading.readingType}
                    </span>
                  </TableCell>
                  <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                    <span className="font-mono font-bold text-sm">{fmt(reading.readingValue)}</span>
                    <div className="text-[11px] text-muted-foreground">Units / Litres</div>
                  </TableCell>
                  <TableCell onClick={e => e.stopPropagation()}>
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-1.5 text-xs font-medium">
                        <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span className="truncate max-w-[130px]">{recorder?.name || reading.recordedBy}</span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-muted-foreground pl-5">
                        <Clock className="h-3 w-3 shrink-0" />
                        <span>{fmtTime(reading.recordedAt)}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell onClick={e => e.stopPropagation()}>
                    <MeterReadingStatusBadge status={reading.status} />
                  </TableCell>
                  <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem onClick={() => onViewDetails(reading)}>
                          <Eye className="mr-2 h-4 w-4 text-muted-foreground" />
                          View Details
                        </DropdownMenuItem>
                        {canEdit && onEditReading && (
                          <DropdownMenuItem onClick={() => onEditReading(reading)}>
                            Edit / Resubmit
                          </DropdownMenuItem>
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
