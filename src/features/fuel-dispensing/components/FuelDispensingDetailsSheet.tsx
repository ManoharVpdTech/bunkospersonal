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
import { FuelDispensingStatusBadge } from "./FuelDispensingStatusBadge";
import { FuelDispensingRecord } from "@/types/fuel-dispensing";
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
  Edit3,
  Calendar,
  FileCheck2,
  Droplets,
} from "lucide-react";

interface FuelDispensingDetailsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record: FuelDispensingRecord | null;
  stationMap: Map<string, FuelStation>;
  shiftMap: Map<string, Shift>;
  userMap: Map<string, ManagedUser>;
  getDispensersForStation: (stationId: string) => FuelDispenser[];
  onOpenReview?: (record: FuelDispensingRecord) => void;
  onEditRecord?: (record: FuelDispensingRecord) => void;
  userRole?: string | null;
}

export function FuelDispensingDetailsSheet({
  open,
  onOpenChange,
  record,
  stationMap,
  shiftMap,
  userMap,
  getDispensersForStation,
  onOpenReview,
  onEditRecord,
  userRole,
}: FuelDispensingDetailsSheetProps) {
  if (!record) return null;

  const station = stationMap.get(record.stationId);
  const shift = shiftMap.get(record.shiftId);
  const recorder = userMap.get(record.recordedBy);
  const reviewer = record.reviewedBy ? userMap.get(record.reviewedBy) : null;
  const dispensers = getDispensersForStation(record.stationId);
  const dispenser = dispensers.find((d) => d.id === record.dispenserId);
  const nozzle = dispenser?.nozzles.find((n) => n.id === record.nozzleId);

  const isManager = userRole === "STATION_MANAGER" || userRole === "DEALER_OWNER";
  const isAttendant = userRole === "PUMP_OPERATOR";
  const canReview =
    isManager && (record.status === "Submitted" || record.status === "Under Review");
  const canEdit = isAttendant && record.status === "Draft";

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

  const formatNumber = (val?: number) => {
    if (val === undefined || isNaN(val)) return "—";
    return new Intl.NumberFormat("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader className="pb-4 border-b">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-muted-foreground">
              ID: {record.id}
            </span>
            <FuelDispensingStatusBadge status={record.status} />
          </div>
          <SheetTitle className="text-lg font-semibold flex items-center gap-2">
            <Droplets className="h-5 w-5 text-primary" />
            Fuel Dispensing Operation
          </SheetTitle>
          <SheetDescription className="text-xs">
            Operational record of fuel volume dispensed during the shift.
          </SheetDescription>
        </SheetHeader>

        <div className="py-5 space-y-5">
          {/* Main Dispensed Volume Card */}
          <div className="rounded-xl border bg-muted/50 p-4 space-y-2 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-normal bg-primary/10 text-primary border border-primary/20">
                <Fuel className="h-3 w-3" />
                {record.fuelType.name}
              </span>
              <span className="text-xs text-muted-foreground font-mono">
                Code: {record.fuelType.code}
              </span>
            </div>

            <div className="pt-2">
              <div className="font-mono font-semibold text-3xl text-foreground tracking-tight">
                {formatNumber(record.dispensedQuantity)}
              </div>
              <span className="text-xs text-muted-foreground">
                {record.unit} Dispensed (Informational Preview)
              </span>
            </div>

            {record.ratePerUnit && (
              <div className="pt-2 border-t flex items-center justify-between text-xs">
                <span className="text-muted-foreground">
                  Reference Rate: INR {formatNumber(record.ratePerUnit)} / {record.unit}
                </span>
                {record.grossAmount && (
                  <span className="font-mono font-semibold text-foreground">
                    INR {formatNumber(record.grossAmount)}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Meter Readings Calibration */}
          <div className="rounded-lg border bg-card p-3.5 space-y-3">
            <h4 className="font-semibold text-xs text-foreground tracking-normal flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-primary" />
              Meter Readings Relationship
            </h4>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded bg-muted/30 p-2 border">
                <span className="text-muted-foreground text-xs block">Opening Reading</span>
                <span className="font-mono font-semibold text-foreground">
                  {formatNumber(record.openingReadingValue)}
                </span>
              </div>
              <div className="rounded bg-muted/30 p-2 border">
                <span className="text-muted-foreground text-xs block">Closing Reading</span>
                <span className="font-mono font-semibold text-foreground">
                  {formatNumber(record.closingReadingValue)}
                </span>
              </div>
            </div>
          </div>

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
                  {dispenser?.name || record.dispenserId}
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
                  Nozzle {nozzle?.nozzleNumber || record.nozzleId}
                </span>
                <span className="text-xs text-primary block font-medium">
                  {record.fuelType.name}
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
                  {station?.name || record.stationId}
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
                  {shift?.shiftCode || record.shiftId}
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

          {/* Recording & Review Audit Timeline */}
          <div className="rounded-lg border bg-card p-3.5 space-y-3">
            <h4 className="font-semibold text-xs text-foreground tracking-normal flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-primary" />
              Recording & Review Timeline
            </h4>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-start justify-between border-b pb-2">
                <div className="space-y-0.5">
                  <span className="text-muted-foreground text-xs block">Recorded By</span>
                  <div className="flex items-center gap-1 font-semibold text-foreground">
                    <User className="h-3 w-3 text-muted-foreground" />
                    <span>{recorder?.name || record.recordedBy}</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-muted-foreground text-xs block">Recorded At</span>
                  <span className="font-mono text-xs text-foreground">
                    {formatDateTime(record.recordedAt)}
                  </span>
                </div>
              </div>

              {record.reviewedBy && (
                <div className="flex items-start justify-between border-b pb-2">
                  <div className="space-y-0.5">
                    <span className="text-muted-foreground text-xs block">Reviewed By</span>
                    <div className="flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>{reviewer?.name || record.reviewedBy}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-muted-foreground text-xs block">Reviewed At</span>
                    <span className="font-mono text-xs text-foreground">
                      {formatDateTime(record.reviewedAt)}
                    </span>
                  </div>
                </div>
              )}

              {record.notes && (
                <div className="pt-1">
                  <span className="text-muted-foreground text-xs block">Operational Notes</span>
                  <p className="text-foreground text-xs italic bg-muted/30 rounded p-2 mt-0.5">
                    &quot;{record.notes}&quot;
                  </p>
                </div>
              )}

              {record.reviewNotes && (
                <div className="pt-1">
                  <span className="text-muted-foreground text-xs block">Manager Review Remarks</span>
                  <p className="text-foreground text-xs italic bg-emerald-500/10 text-emerald-900 dark:text-emerald-300 rounded p-2 mt-0.5 border border-emerald-500/20">
                    &quot;{record.reviewNotes}&quot;
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="pt-4 border-t flex items-center justify-end gap-2">
          {canEdit && onEditRecord && (
            <Button
              variant="default"
              size="sm"
              className="text-xs gap-1.5"
              onClick={() => {
                onOpenChange(false);
                onEditRecord(record);
              }}
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Record
            </Button>
          )}

          {canReview && onOpenReview && (
            <Button
              variant="default"
              size="sm"
              className="text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={() => {
                onOpenChange(false);
                onOpenReview(record);
              }}
            >
              <FileCheck2 className="h-3.5 w-3.5" />
              Review Shift Records
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
