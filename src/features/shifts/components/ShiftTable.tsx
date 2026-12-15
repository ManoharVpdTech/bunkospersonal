"use client";

import * as React from "react";
import {
  MoreHorizontal,
  Eye,
  Play,
  ArrowUpRight,
  Search,
  CheckCheck,
  Lock,
  XCircle,
  RotateCcw,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Building2,
  Clock,
  User,
  Users,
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
import { ShiftStatusBadge } from "./ShiftStatusBadge";
import { Shift, ShiftSortField, ShiftSortDirection } from "@/types/shift";
import { FuelStation } from "@/types/station";
import { ManagedUser } from "@/types/user";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface ShiftTableProps {
  shifts: Shift[];
  sortField: ShiftSortField;
  sortDirection: ShiftSortDirection;
  onSort: (field: ShiftSortField) => void;
  stationMap: Map<string, FuelStation>;
  userMap: Map<string, ManagedUser>;
  onViewDetails: (shift: Shift) => void;
  onAction: (shift: Shift, action: "START" | "SUBMIT" | "BEGIN_VERIFY" | "VERIFY" | "RETURN_REVISION" | "CLOSE" | "CANCEL") => void;
  canStartShift: (shift: Shift) => boolean;
  canSubmitShift: (shift: Shift) => boolean;
  canVerifyShift: (shift: Shift) => boolean;
  canCloseShift: (shift: Shift) => boolean;
  canCancelShift: (shift: Shift) => boolean;
}

export function ShiftTable({
  shifts,
  sortField,
  sortDirection,
  onSort,
  stationMap,
  userMap,
  onViewDetails,
  onAction,
  canStartShift,
  canSubmitShift,
  canVerifyShift,
  canCloseShift,
  canCancelShift,
}: ShiftTableProps) {
  const renderSortIcon = (field: ShiftSortField) => {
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
      const [year, month, day] = dateStr.split("-");
      const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
      return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(date);
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="w-full rounded-lg border border-border bg-card overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {/* Shift Identifier & Name */}
            <TableHead className="min-w-[220px]">
              <button
                type="button"
                onClick={() => onSort("shiftCode")}
                className="flex items-center gap-1.5 font-semibold text-foreground hover:text-primary transition-colors text-xs"
                aria-label="Sort by shift code"
              >
                <span>Shift Identifier</span>
                {renderSortIcon("shiftCode")}
              </button>
            </TableHead>

            {/* Fuel Station */}
            <TableHead className="min-w-[180px]">
              <button
                type="button"
                onClick={() => onSort("stationId")}
                className="flex items-center gap-1.5 font-semibold text-foreground hover:text-primary transition-colors text-xs"
                aria-label="Sort by station"
              >
                <span>Station</span>
                {renderSortIcon("stationId")}
              </button>
            </TableHead>

            {/* Date & Hours */}
            <TableHead className="w-[180px]">
              <button
                type="button"
                onClick={() => onSort("shiftDate")}
                className="flex items-center gap-1.5 font-semibold text-foreground hover:text-primary transition-colors text-xs"
                aria-label="Sort by date"
              >
                <span>Schedule & Hours</span>
                {renderSortIcon("shiftDate")}
              </button>
            </TableHead>

            {/* Station Manager */}
            <TableHead className="w-[160px]">
              <span className="font-semibold text-foreground text-xs">Manager</span>
            </TableHead>

            {/* Attendants */}
            <TableHead className="min-w-[170px]">
              <span className="font-semibold text-foreground text-xs">Attendants</span>
            </TableHead>

            {/* Status */}
            <TableHead className="w-[140px]">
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

            {/* Actions */}
            <TableHead className="w-[100px] text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {shifts.map((shift) => {
            const station = stationMap.get(shift.stationId);
            const manager = userMap.get(shift.managerId);
            const attendants = shift.attendantIds.map((id) => userMap.get(id)).filter(Boolean);

            return (
              <TableRow
                key={shift.id}
                className="group hover:bg-muted/40 transition-colors cursor-pointer"
                onClick={() => onViewDetails(shift)}
              >
                {/* Shift Identity */}
                <TableCell className="py-3.5">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-semibold px-1.5 py-0.5 rounded bg-muted text-foreground border border-border">
                        {shift.shiftCode}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-foreground truncate max-w-[200px]">
                      {shift.name}
                    </div>
                  </div>
                </TableCell>

                {/* Station */}
                <TableCell className="py-3.5">
                  <div className="space-y-0.5 text-xs">
                    <div className="font-medium text-foreground flex items-center gap-1 truncate max-w-[180px]">
                      <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span className="truncate">{station?.name || shift.stationId}</span>
                    </div>
                    <div className="text-xs text-muted-foreground font-mono pl-4">
                      {station?.code}
                    </div>
                  </div>
                </TableCell>

                {/* Date & Hours */}
                <TableCell className="py-3.5">
                  <div className="space-y-0.5 text-xs">
                    <div className="font-medium text-foreground">
                      {formatDate(shift.shiftDate)}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground font-mono">
                      <Clock className="h-3 w-3" />
                      <span>
                        {shift.startTime} – {shift.endTime}
                      </span>
                    </div>
                  </div>
                </TableCell>

                {/* Station Manager */}
                <TableCell className="py-3.5">
                  <div className="flex items-center gap-1.5 text-xs text-foreground font-medium truncate max-w-[150px]">
                    <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="truncate">{manager?.name || shift.managerId}</span>
                  </div>
                </TableCell>

                {/* Attendants */}
                <TableCell className="py-3.5">
                  <div className="flex flex-wrap items-center gap-1 text-xs">
                    {attendants.slice(0, 2).map((att) => (
                      <span
                        key={att!.id}
                        className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-secondary/80 text-secondary-foreground border border-border/50 truncate max-w-[120px]"
                      >
                        {att!.name}
                      </span>
                    ))}
                    {attendants.length > 2 && (
                      <TooltipProvider delayDuration={150}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold bg-muted text-muted-foreground cursor-pointer">
                              +{attendants.length - 2}
                            </span>
                          </TooltipTrigger>
                          <TooltipContent side="top" className="p-2 space-y-1 text-xs">
                            <p className="font-semibold text-xs text-muted-foreground uppercase">
                              Assigned Attendants
                            </p>
                            {attendants.slice(2).map((att) => (
                              <div key={att!.id} className="flex items-center gap-1.5">
                                <Users className="h-3 w-3 text-primary" />
                                <span>{att!.name}</span>
                              </div>
                            ))}
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )}
                  </div>
                </TableCell>

                {/* Status */}
                <TableCell className="py-3.5">
                  <ShiftStatusBadge status={shift.status} size="sm" />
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
                        aria-label={`Actions for ${shift.shiftCode}`}
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuItem
                        onClick={() => onViewDetails(shift)}
                        className="gap-2 cursor-pointer"
                      >
                        <Eye className="h-4 w-4 text-muted-foreground" />
                        <span>View Shift Details</span>
                      </DropdownMenuItem>

                      {/* Lifecycle Action Items */}
                      {canStartShift(shift) && (
                        <DropdownMenuItem
                          onClick={() => onAction(shift, "START")}
                          className="gap-2 cursor-pointer text-emerald-600 dark:text-emerald-400 font-medium"
                        >
                          <Play className="h-4 w-4" />
                          <span>Start Shift</span>
                        </DropdownMenuItem>
                      )}

                      {canSubmitShift(shift) && (
                        <DropdownMenuItem
                          onClick={() => onAction(shift, "SUBMIT")}
                          className="gap-2 cursor-pointer text-amber-600 dark:text-amber-400 font-medium"
                        >
                          <ArrowUpRight className="h-4 w-4" />
                          <span>Submit Shift</span>
                        </DropdownMenuItem>
                      )}

                      {canVerifyShift(shift) && (
                        <>
                          {shift.status === "Submitted" && (
                            <DropdownMenuItem
                              onClick={() => onAction(shift, "BEGIN_VERIFY")}
                              className="gap-2 cursor-pointer text-purple-600 dark:text-purple-400 font-medium"
                            >
                              <Search className="h-4 w-4" />
                              <span>Begin Verification</span>
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            onClick={() => onAction(shift, "VERIFY")}
                            className="gap-2 cursor-pointer text-teal-600 dark:text-teal-400 font-medium"
                          >
                            <CheckCheck className="h-4 w-4" />
                            <span>Verify Shift</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => onAction(shift, "RETURN_REVISION")}
                            className="gap-2 cursor-pointer text-orange-600 dark:text-orange-400 font-medium"
                          >
                            <RotateCcw className="h-4 w-4" />
                            <span>Return for Revision</span>
                          </DropdownMenuItem>
                        </>
                      )}

                      {canCloseShift(shift) && (
                        <DropdownMenuItem
                          onClick={() => onAction(shift, "CLOSE")}
                          className="gap-2 cursor-pointer text-slate-700 dark:text-slate-300 font-medium"
                        >
                          <Lock className="h-4 w-4" />
                          <span>Close Shift</span>
                        </DropdownMenuItem>
                      )}

                      {canCancelShift(shift) && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => onAction(shift, "CANCEL")}
                            className="gap-2 cursor-pointer text-rose-600 dark:text-rose-400 font-medium"
                          >
                            <XCircle className="h-4 w-4" />
                            <span>Cancel Shift</span>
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
  );
}
