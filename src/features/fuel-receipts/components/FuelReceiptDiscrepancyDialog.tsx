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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, AlertTriangle, Loader2 } from "lucide-react";
import { FuelReceipt, FuelReceiptDiscrepancyData } from "@/types/fuel-receipt";

interface FuelReceiptDiscrepancyDialogProps {
  receipt: FuelReceipt | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (id: string, data: FuelReceiptDiscrepancyData) => Promise<void>;
  isMutating: boolean;
}

function InnerForm({
  receipt,
  onSubmit,
  isMutating,
  onCancel,
}: Omit<FuelReceiptDiscrepancyDialogProps, "open" | "onOpenChange"> & { onCancel: () => void }) {
  const [reason, setReason] = React.useState(receipt?.discrepancyReason || "");
  const [notes, setNotes] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);

  if (!receipt) return null;

  const varianceColor =
    receipt.variance < 0
      ? "text-rose-600 dark:text-rose-400"
      : "text-emerald-600 dark:text-emerald-400";
  const varianceSign = receipt.variance > 0 ? "+" : "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!reason.trim()) {
      setFormError("Discrepancy reason is required.");
      return;
    }

    try {
      await onSubmit(receipt.id, {
        discrepancyReason: reason.trim(),
        notes: notes.trim() || undefined,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to record discrepancy.");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          {/* Quantity Summary */}
          <div className="grid grid-cols-3 gap-3 bg-muted/30 rounded-xl p-4">
            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-1">Expected</p>
              <p className="text-lg font-semibold tabular-nums">
                {receipt.expectedQuantity.toLocaleString("en-IN")}
              </p>
              <p className="text-xs text-muted-foreground">Litres</p>
            </div>
            <div className="text-center border-x border-border">
              <p className="text-xs text-muted-foreground mb-1">Received</p>
              <p className="text-lg font-semibold tabular-nums">
                {receipt.receivedQuantity.toLocaleString("en-IN")}
              </p>
              <p className="text-xs text-muted-foreground">Litres</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-1">Variance</p>
              <p className={`text-lg font-semibold tabular-nums ${varianceColor}`}>
                {varianceSign}{receipt.variance.toLocaleString("en-IN")}
              </p>
              <p className="text-xs text-muted-foreground">Litres</p>
            </div>
          </div>

          {/* Discrepancy Reason */}
          <div className="space-y-1.5">
            <Label htmlFor="disc-reason">Discrepancy Reason *</Label>
            <Textarea
              id="disc-reason"
              placeholder="Describe the discrepancy: short delivery, broken seal, transit loss..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              className="resize-none"
            />
          </div>

          {/* Additional Notes */}
          <div className="space-y-1.5">
            <Label htmlFor="disc-notes">Additional Notes</Label>
            <Textarea
              id="disc-notes"
              placeholder="Any additional observations..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="resize-none"
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isMutating}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={isMutating}
            >
              {isMutating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Record Discrepancy
            </Button>
          </DialogFooter>
        </form>
  );
}

export function FuelReceiptDiscrepancyDialog({
  receipt,
  open,
  onOpenChange,
  ...props
}: FuelReceiptDiscrepancyDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-rose-500" />
            Record Discrepancy
          </DialogTitle>
          <DialogDescription>
            Record a quantity discrepancy for delivery{" "}
            <span className="font-mono font-semibold">{receipt?.deliveryNumber}</span>.
          </DialogDescription>
        </DialogHeader>
        {open && receipt && (
          <InnerForm
            {...props}
            receipt={receipt}
            onCancel={() => onOpenChange(false)}
            onSubmit={async (id, data) => {
              await props.onSubmit(id, data);
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
