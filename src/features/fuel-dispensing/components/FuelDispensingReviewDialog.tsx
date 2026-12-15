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
  FileCheck2,
  AlertCircle,
  Loader2,
  Fuel,
  Building2,
  Clock,
  User,
  Droplets,
} from "lucide-react";
import { FuelDispensingRecord } from "@/types/fuel-dispensing";
import { FuelStation } from "@/types/station";
import { Shift } from "@/types/shift";
import { ManagedUser } from "@/types/user";

interface FuelDispensingReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record: FuelDispensingRecord | null;
  shiftRecords: FuelDispensingRecord[];
  stationMap: Map<string, FuelStation>;
  shiftMap: Map<string, Shift>;
  userMap: Map<string, ManagedUser>;
  onReview: (shiftId: string, reviewNotes?: string) => Promise<unknown>;
}

interface InnerReviewContentProps {
  record: FuelDispensingRecord;
  shiftRecords: FuelDispensingRecord[];
  stationMap: Map<string, FuelStation>;
  shiftMap: Map<string, Shift>;
  userMap: Map<string, ManagedUser>;
  onReview: (shiftId: string, reviewNotes?: string) => Promise<unknown>;
  onClose: () => void;
}

function InnerReviewContent({
  record,
  shiftRecords,
  stationMap,
  shiftMap,
  userMap,
  onReview,
  onClose,
}: InnerReviewContentProps) {
  const [remarks, setRemarks] = React.useState<string>("");
  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);

  const station = stationMap.get(record.stationId);
  const shift = shiftMap.get(record.shiftId);
  const recorder = userMap.get(record.recordedBy);

  const recordsForShift = React.useMemo(() => {
    return shiftRecords.filter((r) => r.shiftId === record.shiftId);
  }, [shiftRecords, record.shiftId]);

  const totalShiftVolume = React.useMemo(() => {
    return recordsForShift.reduce((sum, r) => sum + (r.dispensedQuantity || 0), 0);
  }, [recordsForShift]);

  const handleConfirmReview = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await onReview(record.shiftId, remarks.trim() || undefined);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to review records.";
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Shift Overview Header */}
      <div className="rounded-lg border bg-muted/30 p-3.5 space-y-2.5 text-xs">
        <div className="flex items-center justify-between border-b pb-2">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">
              {station?.name || record.stationId}
            </span>
          </div>
          <span className="font-mono font-semibold text-primary">
            {shift?.shiftCode || record.shiftId}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-muted-foreground">
          <div className="flex items-center gap-1.5 truncate">
            <User className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Attendant: {recorder?.name || record.recordedBy}</span>
          </div>
          <div className="flex items-center gap-1.5 truncate">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <span>Shift Date: {shift?.shiftDate || "Today"}</span>
          </div>
        </div>

        <div className="rounded bg-background p-2.5 flex items-center justify-between border">
          <span className="text-muted-foreground font-medium">Total Shift Dispensed Volume</span>
          <span className="font-mono font-semibold text-base text-foreground">
            {totalShiftVolume.toLocaleString("en-IN", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{" "}
            Units
          </span>
        </div>
      </div>

      {/* Nozzle-by-Nozzle Breakdown List */}
      <div className="space-y-2 max-h-[30vh] overflow-y-auto pr-1">
        <div className="text-xs font-semibold text-muted-foreground tracking-normal">
          Shift Nozzle Records ({recordsForShift.length})
        </div>
        {recordsForShift.map((r) => (
          <div
            key={r.id}
            className="flex items-center justify-between rounded-md border bg-card p-2 text-xs"
          >
            <div className="flex items-center gap-2">
              <Fuel className="h-3.5 w-3.5 text-primary" />
              <div>
                <span className="font-semibold text-foreground">
                  Dispenser {r.dispenserId} • Nozzle {r.nozzleId}
                </span>
                <span className="ml-2 rounded bg-muted px-1.5 py-0.2 font-mono text-xs text-muted-foreground">
                  {r.fuelType.name}
                </span>
              </div>
            </div>
            <div className="font-mono font-semibold text-foreground">
              {r.dispensedQuantity !== undefined
                ? `${r.dispensedQuantity.toLocaleString("en-IN", { minimumFractionDigits: 2 })} ${r.unit}`
                : "—"}
            </div>
          </div>
        ))}
      </div>

      {/* Error alert */}
      {error && (
        <div className="flex items-center gap-2 rounded-md bg-destructive/10 border border-destructive/20 p-2.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Manager Review Notes */}
      <div className="space-y-1.5">
        <Label htmlFor="review-notes" className="text-xs font-semibold">
          Manager Verification Remarks (Optional)
        </Label>
        <Textarea
          id="review-notes"
          placeholder="e.g. All nozzle meter differences verified against totalizer logs."
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          rows={2}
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
        <Button
          type="button"
          onClick={handleConfirmReview}
          disabled={isSubmitting}
          className="text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
        >
          {isSubmitting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <FileCheck2 className="h-3.5 w-3.5" />
          )}
          Confirm Shift Review
        </Button>
      </DialogFooter>
    </div>
  );
}

export function FuelDispensingReviewDialog({
  open,
  onOpenChange,
  record,
  shiftRecords,
  stationMap,
  shiftMap,
  userMap,
  onReview,
}: FuelDispensingReviewDialogProps) {
  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            <Droplets className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            Review Shift Fuel Dispensing
          </DialogTitle>
          <DialogDescription className="text-xs">
            Inspect shift nozzle operational records and confirm review before sales reconciliation.
          </DialogDescription>
        </DialogHeader>

        {open && (
          <InnerReviewContent
            key={record.id}
            record={record}
            shiftRecords={shiftRecords}
            stationMap={stationMap}
            shiftMap={shiftMap}
            userMap={userMap}
            onReview={onReview}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
