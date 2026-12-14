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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  IndianRupee,
  AlertCircle,
  Info,
  Loader2,
  CheckCircle2,
  Save,
  Banknote,
  QrCode,
  CreditCard,
  Layers,
} from "lucide-react";
import {
  PaymentReconciliation,
  SalesFormData,
} from "@/types/sales";
import { FuelStation } from "@/types/station";
import { Shift } from "@/types/shift";

interface SalesFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stations: FuelStation[];
  shifts: Shift[];
  editingReconciliation: PaymentReconciliation | null;
  onSave: (data: SalesFormData) => Promise<unknown>;
}

interface InnerFormProps {
  initialStationId: string;
  initialShiftId: string;
  initialCash: string;
  initialUpi: string;
  initialCard: string;
  initialOther: string;
  initialNotes: string;
  initialExpected: number;
  stations: FuelStation[];
  shifts: Shift[];
  onSave: (data: SalesFormData) => Promise<unknown>;
  onClose: () => void;
}

function InnerSalesForm({
  initialStationId,
  initialShiftId,
  initialCash,
  initialUpi,
  initialCard,
  initialOther,
  initialNotes,
  initialExpected,
  stations,
  shifts,
  onSave,
  onClose,
}: InnerFormProps) {
  const [stationId, setStationId] = React.useState<string>(initialStationId);
  const [shiftId, setShiftId] = React.useState<string>(initialShiftId);

  const [cash, setCash] = React.useState<string>(initialCash);
  const [upi, setUpi] = React.useState<string>(initialUpi);
  const [card, setCard] = React.useState<string>(initialCard);
  const [other, setOther] = React.useState<string>(initialOther);
  const [notes, setNotes] = React.useState<string>(initialNotes);

  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  const stationShifts = React.useMemo(() => {
    if (!stationId) return [];
    return shifts.filter((s) => s.stationId === stationId);
  }, [shifts, stationId]);

  const numCash = parseFloat(cash) || 0;
  const numUpi = parseFloat(upi) || 0;
  const numCard = parseFloat(card) || 0;
  const numOther = parseFloat(other) || 0;

  const totalRecorded = numCash + numUpi + numCard + numOther;
  const expected = initialExpected || totalRecorded;
  const variance = totalRecorded - expected;

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);
  };

  const handleSubmit = async (targetStatus: "Draft" | "Submitted") => {
    setFormError(null);

    if (!stationId) {
      setFormError("Please select a station.");
      return;
    }
    if (!shiftId) {
      setFormError("Please select a shift.");
      return;
    }

    if (numCash < 0 || numUpi < 0 || numCard < 0 || numOther < 0) {
      setFormError("Payment collection amounts cannot be negative.");
      return;
    }

    if (totalRecorded === 0 && targetStatus === "Submitted") {
      setFormError("Please enter payment collections before submitting.");
      return;
    }

    const payload: SalesFormData = {
      stationId,
      shiftId,
      cashAmount: numCash,
      upiAmount: numUpi,
      cardAmount: numCard,
      otherAmount: numOther > 0 ? numOther : undefined,
      notes: notes.trim() || undefined,
      status: targetStatus,
    };

    setIsSubmitting(true);
    try {
      await onSave(payload);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to record collections.";
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Station & Shift Selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">Station</Label>
          <Select
            value={stationId}
            onValueChange={(val) => {
              setStationId(val);
              const matchingShifts = shifts.filter((s) => s.stationId === val);
              setShiftId(matchingShifts.length > 0 ? matchingShifts[0].id : "");
            }}
          >
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="Select Station" />
            </SelectTrigger>
            <SelectContent>
              {stations.map((s) => (
                <SelectItem key={s.id} value={s.id} className="text-xs">
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">Shift</Label>
          <Select value={shiftId} onValueChange={(val) => setShiftId(val)}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="Select Shift" />
            </SelectTrigger>
            <SelectContent>
              {stationShifts.map((s) => (
                <SelectItem key={s.id} value={s.id} className="text-xs">
                  {s.shiftCode} ({s.name})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Form Error */}
      {formError && (
        <div className="flex items-center gap-2 rounded-lg bg-destructive/10 border border-destructive/20 p-2.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {/* Payment Tender Collection Inputs */}
      <div className="rounded-lg border bg-card/60 p-3.5 space-y-3">
        <h4 className="font-semibold text-xs text-foreground tracking-normal">
          Payment Tender Collections (INR)
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label htmlFor="cash-input" className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Banknote className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              Cash Collections
            </Label>
            <Input
              id="cash-input"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={cash}
              onChange={(e) => setCash(e.target.value)}
              className="h-9 font-mono text-xs font-semibold"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="upi-input" className="text-xs text-muted-foreground flex items-center gap-1.5">
              <QrCode className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              UPI / QR Collections
            </Label>
            <Input
              id="upi-input"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={upi}
              onChange={(e) => setUpi(e.target.value)}
              className="h-9 font-mono text-xs font-semibold"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="card-input" className="text-xs text-muted-foreground flex items-center gap-1.5">
              <CreditCard className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              Card / EDC POS Collections
            </Label>
            <Input
              id="card-input"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={card}
              onChange={(e) => setCard(e.target.value)}
              className="h-9 font-mono text-xs font-semibold"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="other-input" className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" />
              Other / Vouchers (Optional)
            </Label>
            <Input
              id="other-input"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={other}
              onChange={(e) => setOther(e.target.value)}
              className="h-9 font-mono text-xs"
            />
          </div>
        </div>

        {/* Live Balance Summary */}
        <div className="rounded-md bg-muted/40 p-3 space-y-2 border text-xs">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Total Recorded Collections:</span>
            <span className="font-mono font-semibold text-foreground">{formatCurrency(totalRecorded)}</span>
          </div>
          {initialExpected > 0 && (
            <>
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Expected Sales from Fuel Dispensing:</span>
                <span className="font-mono">{formatCurrency(initialExpected)}</span>
              </div>
              <div className="flex items-center justify-between pt-1 border-t font-semibold">
                <span>Calculated Variance:</span>
                <span
                  className={`font-mono font-semibold ${
                    Math.abs(variance) > 0.01
                      ? variance < 0
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-amber-600 dark:text-amber-400"
                      : "text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  {formatCurrency(variance)}
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Operational Notes */}
      <div className="space-y-1.5">
        <Label htmlFor="sales-notes" className="text-xs font-semibold">
          Shift Handover Notes (Optional)
        </Label>
        <Textarea
          id="sales-notes"
          placeholder="e.g. Cash bag denomination breakdown or QR settlement remarks..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          className="text-xs"
        />
      </div>

      <div className="rounded-md bg-muted/40 p-2.5 text-xs text-muted-foreground flex items-center gap-2 border">
        <Info className="h-4 w-4 text-primary shrink-0" />
        <span>
          Recorded collections will be submitted for Manager Verification and Reconciliation against
          dispensed fuel totals.
        </span>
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
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => handleSubmit("Draft")}
            disabled={isSubmitting}
            className="text-xs gap-1.5"
          >
            {isSubmitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            Save Draft
          </Button>
          <Button
            type="button"
            onClick={() => handleSubmit("Submitted")}
            disabled={isSubmitting}
            className="text-xs gap-1.5 bg-primary hover:bg-primary/90"
          >
            {isSubmitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            Submit for Reconciliation
          </Button>
        </div>
      </DialogFooter>
    </div>
  );
}

export function SalesFormDialog({
  open,
  onOpenChange,
  stations,
  shifts,
  editingReconciliation,
  onSave,
}: SalesFormDialogProps) {
  const initialStation = editingReconciliation
    ? editingReconciliation.stationId
    : stations.length > 0
    ? stations[0].id
    : "";
  const initialShift = editingReconciliation
    ? editingReconciliation.shiftId
    : shifts.length > 0
    ? shifts[0].id
    : "";

  const cashItem = editingReconciliation?.paymentBreakdown.find((b) => b.method === "CASH");
  const upiItem = editingReconciliation?.paymentBreakdown.find((b) => b.method === "UPI");
  const cardItem = editingReconciliation?.paymentBreakdown.find((b) => b.method === "CARD");
  const otherItem = editingReconciliation?.paymentBreakdown.find((b) => b.method === "OTHER");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            <IndianRupee className="h-5 w-5 text-primary" />
            {editingReconciliation
              ? "Edit Shift Payment Collections"
              : "Record Shift Sales & Payment Collections"}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Log tender collection breakdown for the shift. Reconciled against total dispensed fuel.
          </DialogDescription>
        </DialogHeader>

        {open && (
          <InnerSalesForm
            key={editingReconciliation ? editingReconciliation.id : `${initialStation}-${initialShift}`}
            initialStationId={initialStation}
            initialShiftId={initialShift}
            initialCash={cashItem ? String(cashItem.amount) : ""}
            initialUpi={upiItem ? String(upiItem.amount) : ""}
            initialCard={cardItem ? String(cardItem.amount) : ""}
            initialOther={otherItem ? String(otherItem.amount) : ""}
            initialNotes={editingReconciliation?.notes || ""}
            initialExpected={editingReconciliation?.expectedAmount || 0}
            stations={stations}
            shifts={shifts}
            onSave={onSave}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
