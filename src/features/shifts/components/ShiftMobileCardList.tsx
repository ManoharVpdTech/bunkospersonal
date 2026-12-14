"use client";

import * as React from "react";
import {
  Eye,
  Play,
  ArrowUpRight,
  CheckCheck,
  Lock,
  Building2,
  Clock,
  User,
  Users,
  MoreVertical,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ShiftStatusBadge } from "./ShiftStatusBadge";
import { Shift } from "@/types/shift";
import { FuelStation } from "@/types/station";
import { ManagedUser } from "@/types/user";
import { UserRole } from "@/types/common";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ShiftMobileCardListProps {
  shifts: Shift[];
  stationMap: Map<string, FuelStation>;
  userMap: Map<string, ManagedUser>;
  onViewDetails: (shift: Shift) => void;
  onAction: (shift: Shift, action: "START" | "SUBMIT" | "BEGIN_VERIFY" | "VERIFY" | "RETURN_REVISION" | "CLOSE" | "CANCEL") => void;
  canStartShift: (shift: Shift) => boolean;
  canSubmitShift: (shift: Shift) => boolean;
  canVerifyShift: (shift: Shift) => boolean;
  canCloseShift: (shift: Shift) => boolean;
  canCancelShift: (shift: Shift) => boolean;
  role: UserRole | null;
}

export function ShiftMobileCardList({
  shifts,
  stationMap,
  userMap,
  onViewDetails,
  onAction,
  canStartShift,
  canSubmitShift,
  canVerifyShift,
  canCloseShift,
  canCancelShift,
}: ShiftMobileCardListProps) {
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
    <div className="space-y-3 sm:hidden">
      {shifts.map((shift) => {
        const station = stationMap.get(shift.stationId);
        const manager = userMap.get(shift.managerId);
        const attendants = shift.attendantIds.map((id) => userMap.get(id)).filter(Boolean);

        return (
          <Card
            key={shift.id}
            className="border-border bg-card shadow-2xs hover:border-border/80 transition-colors"
          >
            <CardContent className="p-4 space-y-3">
              {/* Header: Code, Name, Status, Dropdown */}
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-semibold px-1.5 py-0.5 rounded bg-muted text-foreground border border-border">
                      {shift.shiftCode}
                    </span>
                    <ShiftStatusBadge status={shift.status} size="sm" />
                  </div>
                  <h4 className="font-semibold text-foreground text-sm truncate">
                    {shift.name}
                  </h4>
                </div>

                {/* More actions dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                      aria-label="Shift actions"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem
                      onClick={() => onViewDetails(shift)}
                      className="gap-2 cursor-pointer"
                    >
                      <Eye className="h-4 w-4 text-muted-foreground" />
                      <span>View Details</span>
                    </DropdownMenuItem>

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
              </div>

              {/* Station & Timing Info */}
              <div className="grid grid-cols-2 gap-2 text-xs py-2 border-y border-border/50">
                <div className="space-y-0.5">
                  <span className="text-xs text-muted-foreground block font-medium">Station</span>
                  <div className="font-semibold text-foreground flex items-center gap-1 truncate">
                    <Building2 className="h-3.5 w-3.5 text-primary shrink-0" />
                    <span className="truncate">{station?.name || shift.stationId}</span>
                  </div>
                </div>

                <div className="space-y-0.5">
                  <span className="text-xs text-muted-foreground block font-medium">Timing</span>
                  <div className="font-semibold text-foreground flex items-center gap-1 font-mono">
                    <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span>{shift.startTime} – {shift.endTime}</span>
                  </div>
                  <span className="text-xs text-muted-foreground block">{formatDate(shift.shiftDate)}</span>
                </div>
              </div>

              {/* Staff Assignments */}
              <div className="space-y-1.5 text-xs text-muted-foreground">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <User className="h-3 w-3" />
                    <span>Manager:</span>
                  </span>
                  <span className="font-medium text-foreground">{manager?.name || shift.managerId}</span>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <span className="flex items-center gap-1 shrink-0">
                    <Users className="h-3 w-3" />
                    <span>Attendants:</span>
                  </span>
                  <span className="font-medium text-foreground text-right truncate">
                    {attendants.map((a) => a!.name).join(", ") || "None"}
                  </span>
                </div>
              </div>

              {/* Quick Action Button Strip */}
              <div className="flex items-center gap-2 pt-2 border-t border-border/50">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onViewDetails(shift)}
                  className="flex-1 h-8 text-xs gap-1"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Details</span>
                </Button>

                {canStartShift(shift) && (
                  <Button
                    size="sm"
                    onClick={() => onAction(shift, "START")}
                    className="flex-1 h-8 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Start Shift</span>
                  </Button>
                )}

                {canSubmitShift(shift) && (
                  <Button
                    size="sm"
                    onClick={() => onAction(shift, "SUBMIT")}
                    className="flex-1 h-8 text-xs gap-1 bg-amber-600 hover:bg-amber-700 text-white font-medium"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                    <span>Submit</span>
                  </Button>
                )}

                {canVerifyShift(shift) && (
                  <Button
                    size="sm"
                    onClick={() => onAction(shift, "VERIFY")}
                    className="flex-1 h-8 text-xs gap-1 bg-teal-600 hover:bg-teal-700 text-white font-medium"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    <span>Verify</span>
                  </Button>
                )}

                {canCloseShift(shift) && (
                  <Button
                    size="sm"
                    onClick={() => onAction(shift, "CLOSE")}
                    className="flex-1 h-8 text-xs gap-1 bg-slate-800 hover:bg-slate-900 text-white font-medium"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>Close</span>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
