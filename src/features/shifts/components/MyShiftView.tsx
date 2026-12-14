import * as React from "react";
import { useAttendantShiftHistory } from "../hooks/useAttendantShiftHistory";
import { Shift } from "@/types/shift";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status/StatusBadge";
import { ShiftStatusBadge } from "./ShiftStatusBadge";
import {
  AlertCircle,
  Clock,
  PlayCircle,
  ClipboardCheck,
  Droplet,
  Receipt,
  ShieldAlert,
  AlertTriangle,
  History,
  ChevronRight,
  Gauge,
  Package,
  UserCheck,
} from "lucide-react";
import { format } from "date-fns";
import { ROUTES } from "@/lib/constants/routes";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";

export function MyShiftView() {
  const {
    activeShift,
    historicalShifts,
    isLoading,
    error,
    getStationName,
    refetch,
  } = useAttendantShiftHistory();

  if (isLoading) {
    return (
      <div className="space-y-4 max-w-2xl mx-auto animate-pulse">
        <div className="h-40 bg-card rounded-lg border border-border"></div>
        <div className="h-64 bg-card rounded-lg border border-border"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-destructive/10 text-destructive rounded-md border border-destructive/20 flex flex-col items-center justify-center space-y-4 max-w-2xl mx-auto">
        <AlertTriangle className="h-8 w-8" />
        <p className="text-sm font-semibold">{error}</p>
        <Button variant="outline" onClick={() => refetch()}>Retry</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto select-none pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">My Shift</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Active forecourt duties and historical shift activity.
          </p>
        </div>
        {activeShift && <ShiftStatusBadge status={activeShift.status} size="default" />}
      </div>

      {/* 1. CURRENT SHIFT SECTION */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Current Shift
          </span>
          {activeShift && (
            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Active on Duty
            </span>
          )}
        </div>

        {activeShift ? (
          <>
            <MyShiftPrimaryCard shift={activeShift} stationName={getStationName(activeShift.stationId)} />
            {activeShift.status === "Open" && <MyShiftProgress />}
            {activeShift.status === "Scheduled" && (
              <Card className="bg-muted/30 border-muted">
                <CardContent className="p-4 text-center">
                  <p className="text-sm text-muted-foreground mb-4">
                    Your shift is scheduled to begin at {activeShift.startTime}.
                  </p>
                  <Button disabled className="w-full">
                    <PlayCircle className="mr-2 h-4 w-4" />
                    Start Shift (Pending Manager)
                  </Button>
                </CardContent>
              </Card>
            )}
            {activeShift.notes && activeShift.notes.includes("Revision") && (
              <Card className="bg-destructive/10 border-destructive/20">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-destructive flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4" />
                    Returned for Correction
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-destructive/90">{activeShift.notes}</p>
                </CardContent>
              </Card>
            )}
          </>
        ) : (
          <Card className="border-border bg-card shadow-2xs">
            <CardHeader className="text-center pb-2 pt-6">
              <AlertCircle className="h-9 w-9 text-muted-foreground mx-auto mb-2 opacity-70" />
              <CardTitle className="text-base font-semibold">No Active Shift</CardTitle>
              <CardDescription className="text-xs">
                You are not currently assigned to an active shift for today.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center pb-6">
              <p className="text-xs text-muted-foreground">
                You can browse your completed historical shifts below to inspect past readings, sales, and verification status.
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* 2. PREVIOUS SHIFTS / HISTORICAL SHIFT ACTIVITY */}
      <div className="space-y-3 pt-4 border-t border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-muted-foreground" />
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Previous Shifts ({historicalShifts.length})
            </span>
          </div>
          <span className="text-[11px] text-muted-foreground">Historical Completed Records</span>
        </div>

        {historicalShifts.length === 0 ? (
          <p className="text-xs text-muted-foreground italic text-center py-4 bg-muted/20 rounded-lg">
            No previous shift activity found.
          </p>
        ) : (
          <div className="space-y-3">
            {historicalShifts.map((histShift) => {
              const formattedDate = format(new Date(histShift.shiftDate), "EEEE, MMM dd, yyyy");
              const stationName = getStationName(histShift.stationId);
              return (
                <Card key={histShift.id} className="border-border bg-card shadow-2xs">
                  <CardHeader className="p-4 pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <CardTitle className="text-sm font-semibold text-foreground">
                            {histShift.name}
                          </CardTitle>
                          <span className="text-xs font-mono text-muted-foreground">
                            ({histShift.shiftCode})
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">{formattedDate}</p>
                      </div>
                      <ShiftStatusBadge status={histShift.status} size="sm" />
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 pt-1 space-y-3">
                    <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-border/60">
                      <div>
                        <span className="text-muted-foreground">Station: </span>
                        <span className="font-medium text-foreground">{stationName}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Window: </span>
                        <span className="font-mono text-foreground">{histShift.startTime} - {histShift.endTime}</span>
                      </div>
                    </div>
                    {histShift.notes && (
                      <p className="text-[11px] text-muted-foreground bg-muted/40 p-2 rounded border border-border/50">
                        {histShift.notes}
                      </p>
                    )}
                    {/* Module Deep Links for Historical Inspection */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <Button variant="outline" size="sm" asChild className="h-7 text-xs px-2 gap-1">
                        <Link href={ROUTES.ATTENDANT.METER_READINGS}>
                          <Gauge className="h-3 w-3" />
                          <span>Meter Readings</span>
                        </Link>
                      </Button>
                      <Button variant="outline" size="sm" asChild className="h-7 text-xs px-2 gap-1">
                        <Link href={ROUTES.ATTENDANT.FUEL_DISPENSING}>
                          <Droplet className="h-3 w-3" />
                          <span>Dispensing</span>
                        </Link>
                      </Button>
                      <Button variant="outline" size="sm" asChild className="h-7 text-xs px-2 gap-1">
                        <Link href={ROUTES.ATTENDANT.SALES}>
                          <Receipt className="h-3 w-3" />
                          <span>Sales</span>
                        </Link>
                      </Button>
                      <Button variant="outline" size="sm" asChild className="h-7 text-xs px-2 gap-1">
                        <Link href={ROUTES.ATTENDANT.VERIFICATION}>
                          <UserCheck className="h-3 w-3" />
                          <span>Verification</span>
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function MyShiftPrimaryCard({ shift, stationName }: { shift: Shift; stationName: string }) {
  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-lg">{shift.name}</CardTitle>
            <CardDescription className="font-mono mt-1">{shift.shiftCode}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-y-4 gap-x-2 text-sm">
          <div>
            <p className="text-xs text-muted-foreground uppercase mb-1">Station</p>
            <p className="font-medium truncate">{stationName}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase mb-1">Date</p>
            <p className="font-medium">{format(new Date(shift.shiftDate), "MMM dd, yyyy")}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase mb-1">Timing</p>
            <p className="font-medium flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-muted-foreground" />
              {shift.startTime} - {shift.endTime}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase mb-1">Started At</p>
            <p className="font-medium font-mono text-xs">
              {shift.startedAt ? format(new Date(shift.startedAt), "HH:mm:ss") : "--:--"}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function MyShiftProgress() {
  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-md">Operational Actions</CardTitle>
        <CardDescription>Recommended next steps for your active shift.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Link href={ROUTES.ATTENDANT.METER_READINGS} className="block group">
          <div className="p-3 border rounded-lg bg-card hover:bg-accent/50 transition-colors flex items-center gap-3">
            <div className="bg-blue-100 dark:bg-blue-900/50 p-2 rounded-full text-blue-600 dark:text-blue-400">
              <ClipboardCheck className="h-4 w-4" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">Meter Readings</p>
              <p className="text-xs text-muted-foreground">Record opening/closing meters</p>
            </div>
          </div>
        </Link>
        <Link href={`${ROUTES.ATTENDANT.METER_READINGS}?work=lubricants`} className="block group">
          <div className="p-3 border rounded-lg bg-card hover:bg-accent/50 transition-colors flex items-center gap-3">
            <div className="bg-violet-100 dark:bg-violet-900/50 p-2 rounded-full text-violet-600 dark:text-violet-400">
              <Package className="h-4 w-4" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">Lubricants Sales</p>
              <p className="text-xs text-muted-foreground">Record opening/closing stock</p>
            </div>
          </div>
        </Link>
        <Link href={ROUTES.ATTENDANT.FUEL_DISPENSING} className="block group">
          <div className="p-3 border rounded-lg bg-card hover:bg-accent/50 transition-colors flex items-center gap-3">
            <div className="bg-amber-100 dark:bg-amber-900/50 p-2 rounded-full text-amber-600 dark:text-amber-400">
              <Droplet className="h-4 w-4" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">Fuel Dispensing</p>
              <p className="text-xs text-muted-foreground">Monitor bay activity</p>
            </div>
          </div>
        </Link>
        <Link href={ROUTES.ATTENDANT.SALES} className="block group">
          <div className="p-3 border rounded-lg bg-card hover:bg-accent/50 transition-colors flex items-center gap-3">
            <div className="bg-emerald-100 dark:bg-emerald-900/50 p-2 rounded-full text-emerald-600 dark:text-emerald-400">
              <Receipt className="h-4 w-4" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">Sales & Receipts</p>
              <p className="text-xs text-muted-foreground">Log collections and slips</p>
            </div>
          </div>
        </Link>
      </CardContent>
    </Card>
  );
}
