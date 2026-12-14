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
  Building2,
  Clock,
  User,
  Scale,
  Fuel,
  Droplets,
} from "lucide-react";
import { PaymentReconciliation, ShiftReconciliationGroup } from "@/types/sales";
import { FuelStation } from "@/types/station";
import { Shift } from "@/types/shift";
import { ManagedUser } from "@/types/user";
import { PaymentBreakdown } from "./PaymentBreakdown";
import { ReconciliationStatusBadge, ShiftStreamPills } from "./ReconciliationStatusBadge";
import { combinePaymentBreakdowns } from "../services/salesService";

type ActionTarget = "BOTH" | "FUEL" | "LUBRICANTS";

interface ReconciliationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  group: ShiftReconciliationGroup | null;
  stationMap: Map<string, FuelStation>;
  shiftMap: Map<string, Shift>;
  userMap: Map<string, ManagedUser>;
  onReconcileBatch: (shiftId: string, reconciliationIds: string[], notes?: string) => Promise<unknown>;
  onReturnBatch: (shiftId: string, reconciliationIds: string[], reason: string) => Promise<unknown>;
}

interface InnerReconciliationContentProps {
  group: ShiftReconciliationGroup;
  stationMap: Map<string, FuelStation>;
  shiftMap: Map<string, Shift>;
  userMap: Map<string, ManagedUser>;
  onReconcileBatch: (shiftId: string, reconciliationIds: string[], notes?: string) => Promise<unknown>;
  onReturnBatch: (shiftId: string, reconciliationIds: string[], reason: string) => Promise<unknown>;
  onClose: () => void;
}

function InnerReconciliationContent({
  group,
  stationMap,
  shiftMap,
  userMap,
  onReconcileBatch,
  onReturnBatch,
  onClose,
}: InnerReconciliationContentProps) {
  const isPending = (r: PaymentReconciliation | null): r is PaymentReconciliation =>
    !!r && (r.status === "Submitted" || r.status === "Under Reconciliation");

  const pendingFuel = isPending(group.fuelRec) ? group.fuelRec : null;
  const pendingLubs = isPending(group.lubricantsRec) ? group.lubricantsRec : null;

  const [actionType, setActionType] = React.useState<"RECONCILE" | "RETURN">("RECONCILE");
  const [target, setTarget] = React.useState<ActionTarget>(() => {
    if (pendingFuel && pendingLubs) return "BOTH";
    if (pendingLubs && !pendingFuel) return "LUBRICANTS";
    if (pendingFuel && !pendingLubs) return "FUEL";
    return "BOTH";
  });
  const [notes, setNotes] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const station = stationMap.get(group.stationId);
  const shift = shiftMap.get(group.shiftId);
  const uniqueAttendants = Array.from(
    new Set(group.records.map((r) => userMap.get(r.recordedBy)?.name || r.recordedBy))
  );

  const actionableFuel = pendingFuel || group.fuelRec;
  const actionableLubs = pendingLubs || group.lubricantsRec;
  const hasBothStreams = !!actionableFuel && !!actionableLubs;
  const hasBothPending = !!pendingFuel && !!pendingLubs;

  const targetRecords: PaymentReconciliation[] = React.useMemo(() => {
    if (target === "FUEL") return actionableFuel ? [actionableFuel] : [];
    if (target === "LUBRICANTS") return actionableLubs ? [actionableLubs] : [];
    const pendingList = [pendingFuel, pendingLubs].filter(
      (r): r is PaymentReconciliation => r !== null
    );
    return pendingList.length > 0 ? pendingList : group.records;
  }, [target, actionableFuel, actionableLubs, pendingFuel, pendingLubs, group.records]);

  const targetExpected = targetRecords.reduce((s, r) => s + r.expectedAmount, 0);
  const targetCollected = targetRecords.reduce((s, r) => s + r.recordedAmount, 0);
  const targetVariance = targetRecords.reduce((s, r) => s + r.variance, 0);
  const combinedBreakdown = combinePaymentBreakdowns(targetRecords);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);
  };

  const hasVariance = Math.abs(targetVariance) > 0.01;
  const isShortage = targetVariance < -0.01;

  const handleAction = async () => {
    setError(null);
    if (actionType === "RETURN" && !notes.trim()) {
      setError("Please specify a correction reason before returning to the attendant.");
      return;
    }

    const ids = targetRecords.map((r) => r.id);
    if (ids.length === 0) {
      setError("No reconciliation records selected for this action.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (actionType === "RECONCILE") {
        await onReconcileBatch(group.shiftId, ids, notes.trim() || undefined);
      } else {
        await onReturnBatch(group.shiftId, ids, notes.trim());
      }
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Action failed. Please try again.";
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const streamSummaries = [
    group.fuelRec
      ? { key: "fuel", label: "Fuel", icon: Fuel, color: "text-sky-600", rec: group.fuelRec }
      : null,
    group.lubricantsRec
      ? { key: "lubs", label: "Lubricants", icon: Droplets, color: "text-amber-600", rec: group.lubricantsRec }
      : null,
  ].filter((s): s is NonNullable<typeof s> => s !== null);

  return (
    <div className="space-y-4">
      {/* Shift Overview */}
      <div className="rounded-lg border bg-muted/30 p-3.5 space-y-2.5 text-xs">
        <div className="flex items-center justify-between border-b pb-2">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">
              {station?.name || group.stationId}
            </span>
          </div>
          <span className="font-mono font-bold text-primary">
            {shift?.shiftCode || group.shiftId}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <ShiftStreamPills fuelRec={group.fuelRec} lubricantsRec={group.lubricantsRec} />
        </div>

        <div className="grid grid-cols-2 gap-2 text-muted-foreground">
          <div className="flex items-center gap-1.5 truncate">
            <User className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{uniqueAttendants.join(", ")}</span>
          </div>
          <div className="flex items-center gap-1.5 truncate">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <span>Date: {shift?.shiftDate || "Today"}</span>
          </div>
        </div>

        {/* Per-Stream Cards (Fuel & Lubricants side by side) */}
        <div className={`grid gap-2 ${streamSummaries.length > 1 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`}>
          {streamSummaries.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.key} className="rounded bg-background p-2.5 space-y-1 border">
                <div className="flex items-center justify-between pb-1 border-b">
                  <span className="flex items-center gap-1 font-semibold text-foreground">
                    <Icon className={`h-3.5 w-3.5 ${s.color}`} />
                    {s.label}
                  </span>
                  <ReconciliationStatusBadge status={s.rec.status} className="text-[10px] px-1.5 py-0" />
                </div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-muted-foreground">Expected:</span>
                  <span className="font-mono font-semibold">{formatCurrency(s.rec.expectedAmount)}</span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-muted-foreground">Collected:</span>
                  <span className="font-mono font-semibold">{formatCurrency(s.rec.recordedAmount)}</span>
                </div>
                <div className="flex justify-between text-[11px] font-semibold">
                  <span className="text-muted-foreground">Variance:</span>
                  <span
                    className={`font-mono ${
                      Math.abs(s.rec.variance) > 0.01
                        ? s.rec.variance < 0
                          ? "text-rose-600"
                          : "text-amber-600"
                        : "text-emerald-600"
                    }`}
                  >
                    {formatCurrency(s.rec.variance)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Target Financial Highlights */}
        <div className="rounded bg-background p-2.5 space-y-1.5 border">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Selected Expected:</span>
            <span className="font-mono font-bold text-foreground">
              {formatCurrency(targetExpected)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Selected Collected:</span>
            <span className="font-mono font-bold text-foreground">
              {formatCurrency(targetCollected)}
            </span>
          </div>
          <div className="flex items-center justify-between pt-1 border-t font-semibold">
            <span>Net Variance:</span>
            <span
              className={`font-mono font-bold ${
                hasVariance
                  ? isShortage
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-amber-600 dark:text-amber-400"
                  : "text-emerald-600 dark:text-emerald-400"
              }`}
            >
              {formatCurrency(targetVariance)}
            </span>
          </div>
        </div>
      </div>

      {/* Payment Tender Breakdown */}
      <PaymentBreakdown
        breakdown={combinedBreakdown}
        totalCollected={targetCollected}
      />

      {/* Error Message */}
      {error && (
        <div className="flex items-center gap-2 rounded-md bg-destructive/10 border border-destructive/20 p-2.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Action Toggle */}
      <div className="flex items-center gap-2 pt-1">
        <Button
          type="button"
          size="sm"
          variant={actionType === "RECONCILE" ? "default" : "outline"}
          onClick={() => setActionType("RECONCILE")}
          className={`text-xs flex-1 ${
            actionType === "RECONCILE"
              ? "bg-emerald-600 hover:bg-emerald-700 text-white"
              : ""
          }`}
        >
          <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
          Reconcile
        </Button>
        <Button
          type="button"
          size="sm"
          variant={actionType === "RETURN" ? "destructive" : "outline"}
          onClick={() => setActionType("RETURN")}
          className="text-xs flex-1"
        >
          <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
          Return for Correction
        </Button>
      </div>

      {/* Scope Target Picker when both Fuel & Lubricants exist */}
      {(hasBothPending || (actionType === "RETURN" && hasBothStreams)) && (
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">
            {actionType === "RECONCILE" ? "Apply Verification To" : "Return Which Section?"}
          </Label>
          <div className="grid grid-cols-3 gap-1.5 rounded-lg border bg-muted/40 p-1">
            {(
              [
                { value: "BOTH", label: "Both (Fuel & Lubs)" },
                { value: "FUEL", label: "Fuel Only" },
                { value: "LUBRICANTS", label: "Lubs Only" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTarget(opt.value)}
                className={`py-1.5 px-2 rounded-md text-[11px] font-semibold transition-colors ${
                  target === opt.value
                    ? actionType === "RETURN"
                      ? "bg-destructive text-destructive-foreground shadow-xs"
                      : "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Manager Notes / Reason Input */}
      <div className="space-y-1.5">
        <Label htmlFor="reconcile-notes" className="text-xs font-semibold">
          {actionType === "RECONCILE"
            ? "Manager Verification Remarks (Optional)"
            : "Reason for Return (Required)"}
        </Label>
        <Textarea
          id="reconcile-notes"
          placeholder={
            actionType === "RECONCILE"
              ? "Enter verification notes or shift sign-off observations..."
              : "Specify what discrepancies need correction by the attendant..."
          }
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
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

        {actionType === "RECONCILE" ? (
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
            {targetRecords.length > 1
              ? "Confirm Reconcile Shift (Both)"
              : target === "LUBRICANTS"
              ? "Confirm Reconcile Lubricants"
              : "Confirm Reconcile Fuel"}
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
            {targetRecords.length > 1
              ? "Return Both for Correction"
              : target === "LUBRICANTS"
              ? "Return Lubricants Only"
              : "Return Fuel Only"}
          </Button>
        )}
      </DialogFooter>
    </div>
  );
}

export function ReconciliationDialog({
  open,
  onOpenChange,
  group,
  stationMap,
  shiftMap,
  userMap,
  onReconcileBatch,
  onReturnBatch,
}: ReconciliationDialogProps) {
  if (!group) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold">
            <Scale className="h-5 w-5 text-primary" />
            Shift Reconciliation Sign-off
          </DialogTitle>
          <DialogDescription className="text-xs">
            Review Fuel and Lubricant sales &amp; tender collections for this shift. Reconcile together or return Fuel, Lubricants, or both for correction.
          </DialogDescription>
        </DialogHeader>

        {open && (
          <InnerReconciliationContent
            key={group.shiftId}
            group={group}
            stationMap={stationMap}
            shiftMap={shiftMap}
            userMap={userMap}
            onReconcileBatch={onReconcileBatch}
            onReturnBatch={onReturnBatch}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
