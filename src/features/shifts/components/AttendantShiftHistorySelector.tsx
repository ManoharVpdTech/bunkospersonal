"use client";

import * as React from "react";
import { Shift } from "@/types/shift";
import { format } from "date-fns";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShiftStatusBadge } from "./ShiftStatusBadge";
import { Clock, History, Lock, Radio, Sparkles, CheckCircle2 } from "lucide-react";

interface AttendantShiftHistorySelectorProps {
  activeShift: Shift | null;
  historicalShifts: Shift[];
  selectedShiftId: string;
  onSelectShift: (shiftId: string) => void;
  isHistorical: boolean;
  className?: string;
}

export function AttendantShiftHistorySelector({
  activeShift,
  historicalShifts,
  selectedShiftId,
  onSelectShift,
  isHistorical,
  className,
}: AttendantShiftHistorySelectorProps) {
  const selectedShift = React.useMemo(() => {
    if (activeShift && activeShift.id === selectedShiftId) return activeShift;
    return historicalShifts.find((s) => s.id === selectedShiftId) || activeShift || historicalShifts[0] || null;
  }, [activeShift, historicalShifts, selectedShiftId]);

  return (
    <div className={`space-y-3 ${className || ""}`}>
      {/* Top Selector Bar */}
      <div className="bg-card p-3 rounded-lg border border-border shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-muted-foreground shrink-0" />
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Shift Context:
          </span>
          {selectedShift && (
            <ShiftStatusBadge status={selectedShift.status} size="sm" />
          )}
        </div>

        <div className="flex items-center gap-2">
          <Select value={selectedShiftId} onValueChange={onSelectShift}>
            <SelectTrigger className="w-full sm:w-[280px] h-9 text-xs bg-background">
              <SelectValue placeholder="Select shift to view..." />
            </SelectTrigger>
            <SelectContent>
              {activeShift && (
                <SelectGroup>
                  <SelectLabel className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    Live Assigned Shift
                  </SelectLabel>
                  <SelectItem value={activeShift.id} className="text-xs">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                      <span className="font-semibold text-foreground">
                        {activeShift.name} ({activeShift.shiftCode})
                      </span>
                    </div>
                  </SelectItem>
                </SelectGroup>
              )}

              {historicalShifts.length > 0 && (
                <SelectGroup>
                  <SelectLabel className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Historical Shifts (Read-Only)
                  </SelectLabel>
                  {historicalShifts.map((s) => {
                    const formattedDate = format(new Date(s.shiftDate), "dd MMM yyyy");
                    return (
                      <SelectItem key={s.id} value={s.id} className="text-xs">
                        <div className="flex items-center justify-between gap-3 w-full">
                          <span>
                            {formattedDate} — {s.name} ({s.shiftCode})
                          </span>
                          <span className="text-[10px] font-mono text-muted-foreground uppercase">
                            [{s.status}]
                          </span>
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectGroup>
              )}
            </SelectContent>
          </Select>

          {activeShift && selectedShift && selectedShift.id !== activeShift.id && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onSelectShift(activeShift.id)}
              className="h-9 px-2.5 text-xs gap-1.5 shrink-0 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
              title="Return to your active shift"
            >
              <Radio className="h-3.5 w-3.5 animate-pulse text-emerald-600" />
              <span className="hidden sm:inline">Active Shift</span>
            </Button>
          )}
        </div>
      </div>

      {/* Historical Read-Only Notice Banner */}
      {isHistorical && selectedShift && (
        <Alert className="border-border bg-muted/40 py-2.5 text-foreground">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <Lock className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
              <div>
                <AlertTitle className="text-xs font-semibold flex items-center gap-1.5">
                  <span>Historical Record: {selectedShift.shiftCode} ({selectedShift.name})</span>
                  <Badge variant="outline" size="sm" className="text-[10px] uppercase font-mono">
                    {selectedShift.status}
                  </Badge>
                </AlertTitle>
                <AlertDescription className="text-[11px] text-muted-foreground mt-0.5">
                  Shift completed on {format(new Date(selectedShift.shiftDate), "EEEE, MMM dd, yyyy")} ({selectedShift.startTime} - {selectedShift.endTime}). All data displayed is in read-only audit mode.
                </AlertDescription>
              </div>
            </div>

            {activeShift && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onSelectShift(activeShift.id)}
                className="h-7 text-xs text-primary shrink-0"
              >
                Go to Live Shift
              </Button>
            )}
          </div>
        </Alert>
      )}

      {/* No Active Shift Notice Banner (when user has no current shift assigned) */}
      {!activeShift && (
        <Alert className="border-amber-300/40 bg-amber-50/50 dark:bg-amber-950/20 text-amber-900 dark:text-amber-300 py-2.5">
          <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <div className="ml-1">
            <AlertTitle className="text-xs font-bold">
              No Active Shift Assigned
            </AlertTitle>
            <AlertDescription className="text-[11px] text-amber-800 dark:text-amber-300/90 mt-0.5">
              You are not currently logged into an active forecourt shift. Displaying historical shift records so operations can be inspected.
            </AlertDescription>
          </div>
        </Alert>
      )}
    </div>
  );
}
