"use client";

import * as React from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { MeterReadingStatusBadge } from "./MeterReadingStatusBadge";
import { MeterReading } from "@/types/meter-reading";
import { FuelStation } from "@/types/station";
import { Shift } from "@/types/shift";
import { ManagedUser } from "@/types/user";
import { FuelDispenser } from "@/types/dispenser";
import {
  Fuel,
  Building2,
  Clock,
  User,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  Edit3,
  Calendar,
} from "lucide-react";

interface MeterReadingDetailsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reading: MeterReading | null;
  stationMap: Map<string, FuelStation>;
  shiftMap: Map<string, Shift>;
  userMap: Map<string, ManagedUser>;
  getDispensersForStation: (stationId: string) => FuelDispenser[];
  onOpenVerification?: (reading: MeterReading, action: "VERIFY" | "RETURN") => void;
  onEditReading?: (reading: MeterReading) => void;
  userRole?: string | null;
}

export function MeterReadingDetailsSheet({
  open,
  onOpenChange,
  reading,
  stationMap,
  shiftMap,
  userMap,
  getDispensersForStation,
  onOpenVerification,
  onEditReading,
  userRole,
}: MeterReadingDetailsSheetProps) {
  if (!reading) return null;

  const station = stationMap.get(reading.stationId);
  const shift = shiftMap.get(reading.shiftId);
  const recorder = userMap.get(reading.recordedBy);
  const verifier = reading.verifiedBy ? userMap.get(reading.verifiedBy) : null;
  const dispensers = getDispensersForStation(reading.stationId);
  const dispenser = dispensers.find((d) => d.id === reading.dispenserId);
  const nozzle = dispenser?.nozzles.find((n) => n.id === reading.nozzleId);

  const isOpening = reading.readingType === "OPENING";
  const isManager = userRole === "STATION_MANAGER" || userRole === "DEALER_OWNER";
  const isAttendant = userRole === "PUMP_OPERATOR";
  const canVerify =
    isManager && (reading.status === "Submitted" || reading.status === "Under Verification");
  const canEdit =
    isAttendant && (reading.status === "Draft" || reading.status === "Returned");

  const formatDateTime = (isoStr?: string) => {
    if (!isoStr) return "—";
    try {
      return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      }).format(new Date(isoStr));
    } catch {
      return isoStr;
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader className="pb-4 border-b">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-muted-foreground">
              ID: {reading.id}
            </span>
            <MeterReadingStatusBadge status={reading.status} />
          </div>
          <SheetTitle className="text-lg font-semibold flex items-center gap-2">
            <Fuel className="h-5 w-5 text-primary" />
            Nozzle Meter Reading
          </SheetTitle>
          <SheetDescription className="text-xs">
            Detailed inspection of nozzle calibration, recorded value, and verification status.
          </SheetDescription>
        </SheetHeader>

        <div className="py-5 space-y-5">
          {/* Main Reading Value Card */}
          <div className="rounded-xl border bg-muted/50 p-4 space-y-2 shadow-sm">
            <div className="flex items-center justify-between">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-normal ${
                  isOpening
                    ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20"
                    : "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border border-indigo-500/20"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isOpening ? "bg-amber-500" : "bg-indigo-500"
                  }`}
                />
                {reading.readingType} METER READING
              </span>
              <span className="text-xs text-muted-foreground font-mono">
                {nozzle?.fuelType?.name || "Fuel"}
              </span>
            </div>

            <div className="pt-2">
              <div className="font-mono font-semibold text-3xl text-foreground tracking-tight">
                {reading.readingValue.toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
              <span className="text-xs text-muted-foreground">Calibrated Litres / Units</span>
            </div>
          </div>

          {/* Returned Reason Banner */}
          {reading.status === "Returned" && reading.returnReason && (
            <div className="rounded-lg bg-destructive/10 border border-destructive/25 p-3.5 space-y-1.5 text-xs text-destructive">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>Manager Return Reason</span>
              </div>
              <p className="text-destructive/90 pl-6">{reading.returnReason}</p>
            </div>
          )}

          {/* Dispenser & Nozzle Configuration Details */}
          <div className="rounded-lg border bg-card p-3.5 space-y-3">
            <h4 className="font-semibold text-xs text-foreground tracking-normal flex items-center gap-1.5">
              <Fuel className="h-3.5 w-3.5 text-primary" />
              Dispenser & Nozzle
            </h4>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-muted-foreground text-xs block">Dispenser</span>
                <span className="font-semibold text-foreground">
                  {dispenser?.name || reading.dispenserId}
                </span>
                {dispenser?.makeModel && (
                  <span className="text-xs text-muted-foreground block font-mono">
                    Model: {dispenser.makeModel}
                  </span>
                )}
              </div>
              <div>
                <span className="text-muted-foreground text-xs block">Nozzle</span>
                <span className="font-semibold text-foreground">
                  Nozzle {nozzle?.nozzleNumber || reading.nozzleId}
                </span>
                <span className="text-xs text-primary block font-medium">
                  {nozzle?.fuelType?.name || "Fuel"} ({nozzle?.fuelType?.code || "FUEL"})
                </span>
              </div>
            </div>
          </div>

          {/* Station & Shift Details */}
          <div className="rounded-lg border bg-card p-3.5 space-y-3">
            <h4 className="font-semibold text-xs text-foreground tracking-normal flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-primary" />
              Station & Shift Association
            </h4>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-muted-foreground text-xs block">Station</span>
                <span className="font-semibold text-foreground">
                  {station?.name || reading.stationId}
                </span>
                {station?.city && (
                  <span className="text-xs text-muted-foreground block">
                    {station.city}, {station.state}
                  </span>
                )}
              </div>
              <div>
                <span className="text-muted-foreground text-xs block">Shift</span>
                <span className="font-mono font-semibold text-primary block">
                  {shift?.shiftCode || reading.shiftId}
                </span>
                {shift?.name && (
                  <span className="text-xs text-muted-foreground block">
                    {shift.name} ({shift.startTime} - {shift.endTime})
                  </span>
                )}
              </div>
              {shift?.shiftDate && (
                <div className="col-span-2 flex items-center gap-1.5 text-xs text-muted-foreground pt-1 border-t">
                  <Calendar className="h-3.5 w-3.5 shrink-0" />
                  <span>Shift Date: {shift.shiftDate}</span>
                </div>
              )}
            </div>
          </div>

          {/* Audit & Lifecycle Timeline */}
          <div className="rounded-lg border bg-card p-3.5 space-y-3">
            <h4 className="font-semibold text-xs text-foreground tracking-normal flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-primary" />
              Recording & Verification Timeline
            </h4>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-start justify-between border-b pb-2">
                <div className="space-y-0.5">
                  <span className="text-muted-foreground text-xs block">Recorded By</span>
                  <div className="flex items-center gap-1 font-semibold text-foreground">
                    <User className="h-3 w-3 text-muted-foreground" />
                    <span>{recorder?.name || reading.recordedBy}</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-muted-foreground text-xs block">Recorded At</span>
                  <span className="font-mono text-xs text-foreground">
                    {formatDateTime(reading.recordedAt)}
                  </span>
                </div>
              </div>

              {reading.verifiedBy && (
                <div className="flex items-start justify-between border-b pb-2">
                  <div className="space-y-0.5">
                    <span className="text-muted-foreground text-xs block">Verified By</span>
                    <div className="flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>{verifier?.name || reading.verifiedBy}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-muted-foreground text-xs block">Verified At</span>
                    <span className="font-mono text-xs text-foreground">
                      {formatDateTime(reading.verifiedAt)}
                    </span>
                  </div>
                </div>
              )}

              {reading.notes && (
                <div className="pt-1">
                  <span className="text-muted-foreground text-xs block">Notes</span>
                  <p className="text-foreground text-xs italic bg-muted/30 rounded p-2 mt-0.5">
                    &quot;{reading.notes}&quot;
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="pt-4 border-t flex items-center justify-end gap-2">
          {canEdit && onEditReading && (
            <Button
              variant="default"
              size="sm"
              className="text-xs gap-1.5"
              onClick={() => {
                onOpenChange(false);
                onEditReading(reading);
              }}
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit / Resubmit
            </Button>
          )}

          {canVerify && onOpenVerification && (
            <>
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1.5 text-destructive hover:bg-destructive/10"
                onClick={() => {
                  onOpenChange(false);
                  onOpenVerification(reading, "RETURN");
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Return for Revision
              </Button>
              <Button
                variant="default"
                size="sm"
                className="text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
                onClick={() => {
                  onOpenChange(false);
                  onOpenVerification(reading, "VERIFY");
                }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Verify Reading
              </Button>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
