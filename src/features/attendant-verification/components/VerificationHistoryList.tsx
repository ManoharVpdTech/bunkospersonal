"use client";

import * as React from "react";
import { Shift } from "@/types/shift";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ShiftStatusBadge } from "@/features/shifts/components/ShiftStatusBadge";
import { History, Calendar, MapPin, Check, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface VerificationHistoryListProps {
  shifts: Shift[];
  currentShiftId: string | null;
  onSelectShift: (shiftId: string) => void;
  getStationName: (stationId: string) => string;
  className?: string;
}

export function VerificationHistoryList({
  shifts,
  currentShiftId,
  onSelectShift,
  getStationName,
  className,
}: VerificationHistoryListProps) {
  if (shifts.length === 0) {
    return null;
  }

  return (
    <Card className={cn("border-border", className)}>
      <CardHeader className="p-4 pb-3 border-b border-border/60">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <History className="h-4 w-4 text-primary" />
            Recent Verification Records
          </CardTitle>
          <span className="text-xs text-muted-foreground font-mono">
            {shifts.length} shift(s)
          </span>
        </div>
      </CardHeader>

      <CardContent className="p-0 divide-y divide-border/60">
        {shifts.map((shift) => {
          const isSelected = shift.id === currentShiftId;
          const formattedDate = format(new Date(shift.shiftDate), "MMM dd, yyyy");
          const stationName = getStationName(shift.stationId);

          return (
            <div
              key={shift.id}
              onClick={() => onSelectShift(shift.id)}
              className={cn(
                "p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-muted/40 cursor-pointer transition-colors",
                isSelected && "bg-primary/5 hover:bg-primary/10"
              )}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-foreground truncate">{shift.name}</span>
                  <span className="text-xs font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                    {shift.shiftCode}
                  </span>
                  {isSelected && (
                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                      <Check className="h-2.5 w-2.5" />
                      Active View
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {formattedDate} ({shift.startTime} - {shift.endTime})
                  </span>
                  <span className="flex items-center gap-1 truncate max-w-[180px]">
                    <MapPin className="h-3 w-3 shrink-0" />
                    {stationName}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                <div className="text-right">
                  <ShiftStatusBadge status={shift.status} size="sm" />
                  {shift.verifiedAt ? (
                    <p className="text-xs text-muted-foreground font-mono mt-0.5">
                      Verified {format(new Date(shift.verifiedAt), "dd/MM HH:mm")}
                    </p>
                  ) : shift.submittedAt ? (
                    <p className="text-xs text-muted-foreground font-mono mt-0.5">
                      Submitted {format(new Date(shift.submittedAt), "dd/MM HH:mm")}
                    </p>
                  ) : null}
                </div>

                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0 text-muted-foreground"
                  aria-label="Inspect verification status"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
