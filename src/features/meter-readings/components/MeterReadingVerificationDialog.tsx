"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  CheckCircle2,
  RotateCcw,
  AlertCircle,
  Loader2,
  Fuel,
  Building2,
  Clock,
  User,
} from "lucide-react";
import { MeterReading } from "@/types/meter-reading";
import { FuelStation } from "@/types/station";
import { Shift } from "@/types/shift";
import { ManagedUser } from "@/types/user";
import { FuelDispenser } from "@/types/dispenser";
import { MeterReadingStatusBadge } from "./MeterReadingStatusBadge";

interface MeterReadingVerificationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reading: MeterReading | null;
  actionType: "VERIFY" | "RETURN";
  stationMap: Map<string, FuelStation>;
  shiftMap: Map<string, Shift>;
  userMap: Map<string, ManagedUser>;
  getDispensersForStation: (stationId: string) => FuelDispenser[];
  onVerify: (shiftId: string, readingType: MeterReading["readingType"], notes?: string) => Promise<unknown>;
  onReturn: (shiftId: string, readingType: MeterReading["readingType"], reason: string) => Promise<unknown>;
}

interface InnerVerificationContentProps {
  reading: MeterReading;
  actionType: "VERIFY" | "RETURN";
  stationMap: Map<string, FuelStation>;
  shiftMap: Map<string, Shift>;
  userMap: Map<string, ManagedUser>;
  getDispensersForStation: (stationId: string) => FuelDispenser[];
  onVerify: (shiftId: string, readingType: MeterReading["readingType"], notes?: string) => Promise<unknown>;
  onReturn: (shiftId: string, readingType: MeterReading["readingType"], reason: string) => Promise<unknown>;
  onClose: () => void;
}

function InnerVerificationContent({
  reading,
  actionType,
  stationMap,
  shiftMap,
  userMap,
  getDispensersForStation,
  onVerify,
  onReturn,
  onClose,
}: InnerVerificationContentProps) {
  const [remark, setRemark] = React.useState<string>("");
  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);

  const station = stationMap.get(reading.stationId);
  const shift = shiftMap.get(reading.shiftId);
  const recorder = userMap.get(reading.recordedBy);
  const dispensers = getDispensersForStation(reading.stationId);
  const dispenser = dispensers.find((d) => d.id === reading.dispenserId);
  const nozzle = dispenser?.nozzles.find((n) => n.id === reading.nozzleId);

  const isVerify = actionType === "VERIFY";

  const handleAction = async () => {
    setError(null);
    if (!isVerify && (!remark || !remark.trim())) {
      setError("Please provide a reason for returning the reading for revision.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (isVerify) {
        await onVerify(reading.shiftId, reading.readingType, remark.trim() || undefined);
      } else {
        await onReturn(reading.shiftId, reading.readingType, remark.trim());
      }
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Action failed. Please try again.";
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Reading Summary Details */}
      <div className="rounded-lg border bg-muted/30 p-3.5 space-y-3 text-xs">
        <div className="flex items-center justify-between border-b pb-2">
          <div className="flex items-center gap-2">
            <Fuel className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">
              {dispenser?.name || reading.dispenserId} • Nozzle {nozzle?.nozzleNumber || reading.nozzleId}
            </span>
            <span className="rounded bg-muted px-1.5 py-0.2 font-mono text-xs">
              {nozzle?.fuelType?.name || "Fuel"}
            </span>
          </div>
          <MeterReadingStatusBadge status={reading.status} />
        </div>

        <div className="grid grid-cols-2 gap-2 text-muted-foreground">
          <div className="flex items-center gap-1.5 truncate">
            <Building2 className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{station?.name || reading.stationId}</span>
          </div>
          <div className="flex items-center gap-1.5 truncate">
            <span className="font-mono font-semibold text-primary">
              {shift?.shiftCode || reading.shiftId}
            </span>
            <span>({reading.readingType})</span>
          </div>
          <div className="flex items-center gap-1.5 truncate">
            <User className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{recorder?.name || reading.recordedBy}</span>
          </div>
          <div className="flex items-center gap-1.5 truncate">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <span>{new Date(reading.recordedAt).toLocaleString("en-IN")}</span>
          </div>
        </div>

        <div className="rounded bg-background p-2.5 flex items-center justify-between border">
          <span className="text-muted-foreground font-medium">Recorded Value</span>
          <span className="font-mono font-semibold text-base text-foreground">
            {reading.readingValue.toLocaleString("en-IN", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{" "}
            Units
          </span>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="flex items-center gap-2 rounded-md bg-destructive/10 border border-destructive/20 p-2.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Remark / Reason Input */}
      <div className="space-y-1.5">
        <Label htmlFor="verification-remark" className="text-xs font-semibold">
          {isVerify ? "Manager Notes (Optional)" : "Reason for Return (Required)"}
        </Label>
        <Textarea
          id="verification-remark"
          placeholder={
            isVerify
              ? "Enter any verification notes or observations..."
              : "e.g., Nozzle 02 reading appears mismatched with previous closing reading. Please recheck."
          }
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
          rows={3}
          className="text-xs"
        />
      </div>

      <DialogFooter className="gap-2 sm:gap-0">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={isSubmitting}
          className="text-xs"
        >
          Cancel
        </Button>

        {isVerify ? (
          <Button
            type="button"
            onClick={handleAction}
            disabled={isSubmitting}
            className="text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            {isSubmitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            Confirm Verification
          </Button>
        ) : (
          <Button
            type="button"
            variant="destructive"
            onClick={handleAction}
            disabled={isSubmitting}
            className="text-xs gap-1.5"
          >
            {isSubmitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RotateCcw className="h-3.5 w-3.5" />
            )}
            Return for Revision
          </Button>
        )}
      </DialogFooter>
    </div>
  );
}

export function MeterReadingVerificationDialog({
  open,
  onOpenChange,
  reading,
  actionType,
  stationMap,
  shiftMap,
  userMap,
  getDispensersForStation,
  onVerify,
  onReturn,
}: MeterReadingVerificationDialogProps) {
  if (!reading) return null;

  const isVerify = actionType === "VERIFY";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            {isVerify ? (
              <>
                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <span>Verify Shift Meter Reading</span>
              </>
            ) : (
              <>
                <RotateCcw className="h-5 w-5 text-destructive" />
                <span>Return Meter Reading for Revision</span>
              </>
            )}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {isVerify
              ? "Review and approve the recorded meter reading values for this shift."
              : "Specify what requires correction before the attendant can resubmit."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <InnerVerificationContent
            key={`${reading.id}-${actionType}`}
            reading={reading}
            actionType={actionType}
            stationMap={stationMap}
            shiftMap={shiftMap}
            userMap={userMap}
            getDispensersForStation={getDispensersForStation}
            onVerify={onVerify}
            onReturn={onReturn}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
