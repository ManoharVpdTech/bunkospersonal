"use client";

import * as React from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { ShiftStatusBadge } from "./ShiftStatusBadge";
import { Shift } from "@/types/shift";
import { FuelStation } from "@/types/station";
import { ManagedUser } from "@/types/user";
import { UserRole } from "@/types/common";
import {
  Building2,
  Calendar,
  Clock,
  User,
  Users,
  Play,
  ArrowUpRight,
  CheckCheck,
  Lock,
  RotateCcw,
  XCircle,
  FileText,
} from "lucide-react";

interface ShiftDetailsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shift: Shift | null;
  stationMap: Map<string, FuelStation>;
  userMap: Map<string, ManagedUser>;
  onAction: (shift: Shift, action: "START" | "SUBMIT" | "BEGIN_VERIFY" | "VERIFY" | "RETURN_REVISION" | "CLOSE" | "CANCEL") => void;
  canStartShift: (shift: Shift) => boolean;
  canSubmitShift: (shift: Shift) => boolean;
  canVerifyShift: (shift: Shift) => boolean;
  canCloseShift: (shift: Shift) => boolean;
  canCancelShift: (shift: Shift) => boolean;
  role: UserRole | null;
}

export function ShiftDetailsSheet({
  open,
  onOpenChange,
  shift,
  stationMap,
  userMap,
  onAction,
  canStartShift,
  canSubmitShift,
  canVerifyShift,
  canCloseShift,
  canCancelShift,
}: ShiftDetailsSheetProps) {
  if (!shift) return null;

  const station = stationMap.get(shift.stationId);
  const manager = userMap.get(shift.managerId);
  const attendants = shift.attendantIds.map((id) => userMap.get(id)).filter(Boolean);

  const formatTimestamp = (ts?: string) => {
    if (!ts) return "—";
    try {
      return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }).format(new Date(ts));
    } catch {
      return ts;
    }
  };

  const steps = [
    { label: "Scheduled", active: true },
    { label: "Open", active: shift.status !== "Scheduled" && shift.status !== "Cancelled" },
    { label: "Submitted", active: ["Submitted", "Under Verification", "Verified", "Closed"].includes(shift.status) },
    { label: "Verified", active: ["Verified", "Closed"].includes(shift.status) },
    { label: "Closed", active: shift.status === "Closed" },
  ];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex flex-col sm:max-w-md w-full overflow-y-auto">
        {/* Header */}
        <SheetHeader className="space-y-2 pb-4 border-b border-border">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-muted text-foreground border border-border">
              {shift.shiftCode}
            </span>
            <ShiftStatusBadge status={shift.status} />
          </div>

          <div className="space-y-0.5">
            <SheetTitle className="text-base font-semibold text-foreground">
              {shift.name}
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-primary shrink-0" />
              <span>
                {station?.name || shift.stationId} ({station?.code})
              </span>
            </SheetDescription>
          </div>
        </SheetHeader>

        {/* Lifecycle Stepper (if not cancelled) */}
        {shift.status !== "Cancelled" && (
          <div className="py-3 px-1 border-b border-border/60">
            <span className="text-xs font-semibold text-muted-foreground tracking-normal block mb-2">
              Operational Lifecycle
            </span>
            <div className="flex items-center justify-between relative">
              <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-border -translate-y-1/2 z-0" />
              {steps.map((st, idx) => (
                <div key={idx} className="flex flex-col items-center gap-1 z-10 bg-card px-1">
                  <div
                    className={`h-4 w-4 rounded-full flex items-center justify-center text-xs font-semibold ${
                      st.active
                        ? "bg-primary text-primary-foreground ring-2 ring-primary/20"
                        : "bg-muted text-muted-foreground border border-border"
                    }`}
                  >
                    {idx + 1}
                  </div>
                  <span className={`text-xs font-medium ${st.active ? "text-foreground font-semibold" : "text-muted-foreground"}`}>
                    {st.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Body Content */}
        <div className="flex-1 py-4 space-y-5 text-xs">
          {/* Shift Schedule Details */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-muted-foreground tracking-normal">
              Shift Timings & Schedule
            </h4>
            <div className="rounded-md border border-border bg-card p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Shift Date</span>
                </span>
                <span className="font-semibold text-foreground">{shift.shiftDate}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Planned Hours</span>
                </span>
                <span className="font-mono font-semibold text-foreground">
                  {shift.startTime} – {shift.endTime}
                </span>
              </div>

              {shift.startedAt && (
                <div className="flex items-center justify-between text-muted-foreground pt-1 border-t border-border/40">
                  <span>Activated Live At</span>
                  <span className="font-mono">{formatTimestamp(shift.startedAt)}</span>
                </div>
              )}

              {shift.submittedAt && (
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Submitted At</span>
                  <span className="font-mono">{formatTimestamp(shift.submittedAt)}</span>
                </div>
              )}

              {shift.verifiedAt && (
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Verified At</span>
                  <span className="font-mono">{formatTimestamp(shift.verifiedAt)}</span>
                </div>
              )}

              {shift.closedAt && (
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Closed & Sealed At</span>
                  <span className="font-mono">{formatTimestamp(shift.closedAt)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Assigned Staff */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-muted-foreground tracking-normal">
              Staff Assignments
            </h4>
            <div className="rounded-md border border-border bg-card p-3 space-y-3">
              {/* Manager */}
              <div className="space-y-1">
                <span className="text-xs text-muted-foreground font-semibold uppercase">
                  Station Manager (In-Charge)
                </span>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                    <span>{manager?.name || shift.managerId}</span>
                  </span>
                  <span className="text-muted-foreground tabular-nums text-xs">
                    {manager?.phone}
                  </span>
                </div>
              </div>

              {/* Attendants */}
              <div className="space-y-1.5 pt-2 border-t border-border/40">
                <span className="text-xs text-muted-foreground font-semibold uppercase">
                  Forecourt Pump Attendants ({attendants.length})
                </span>
                <div className="space-y-1">
                  {attendants.map((att) => (
                    <div key={att!.id} className="flex items-center justify-between py-0.5">
                      <span className="font-medium text-foreground flex items-center gap-1.5">
                        <Users className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                        <span>{att!.name}</span>
                      </span>
                      <span className="text-muted-foreground tabular-nums text-xs">
                        {att!.phone}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Operational Notes */}
          {shift.notes && (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-muted-foreground tracking-normal">
                Operational Notes & Logs
              </h4>
              <div className="rounded-md border border-border bg-muted/30 p-3 flex items-start gap-2">
                <FileText className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                <p className="text-xs text-foreground leading-relaxed">{shift.notes}</p>
              </div>
            </div>
          )}
        </div>

        {/* Actions Footer */}
        <SheetFooter className="gap-2 pt-3 border-t border-border">
          {canStartShift(shift) && (
            <Button
              size="sm"
              onClick={() => onAction(shift, "START")}
              className="w-full gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Start Shift</span>
            </Button>
          )}

          {canSubmitShift(shift) && (
            <Button
              size="sm"
              onClick={() => onAction(shift, "SUBMIT")}
              className="w-full gap-1.5 bg-amber-600 hover:bg-amber-700 text-white font-medium"
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
              <span>Submit Shift for Verification</span>
            </Button>
          )}

          {canVerifyShift(shift) && (
            <div className="flex items-center gap-2 w-full">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onAction(shift, "RETURN_REVISION")}
                className="flex-1 gap-1.5 text-orange-600 hover:text-orange-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Return</span>
              </Button>
              <Button
                size="sm"
                onClick={() => onAction(shift, "VERIFY")}
                className="flex-1 gap-1.5 bg-teal-600 hover:bg-teal-700 text-white font-medium"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Verify Shift</span>
              </Button>
            </div>
          )}

          {canCloseShift(shift) && (
            <Button
              size="sm"
              onClick={() => onAction(shift, "CLOSE")}
              className="w-full gap-1.5 bg-slate-800 hover:bg-slate-900 text-white font-medium"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Close Shift</span>
            </Button>
          )}

          {canCancelShift(shift) && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onAction(shift, "CANCEL")}
              className="w-full gap-1.5 text-rose-600 hover:text-rose-700 border-rose-200"
            >
              <XCircle className="h-3.5 w-3.5" />
              <span>Cancel Scheduled Shift</span>
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
