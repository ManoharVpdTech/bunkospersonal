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
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, ShieldCheck, RotateCcw, Loader2, Truck, Fuel, Package } from "lucide-react";
import { FuelReceipt, FuelReceiptVerificationData } from "@/types/fuel-receipt";
import { FuelStation } from "@/types/station";
import { FuelTank } from "@/types/tank";
import { FuelReceiptStatusBadge } from "./FuelReceiptStatusBadge";

interface FuelReceiptVerificationDialogProps {
  receipt: FuelReceipt | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (id: string, data: FuelReceiptVerificationData) => Promise<void>;
  stationMap: Map<string, FuelStation>;
  tankMap: Map<string, FuelTank>;
  isMutating: boolean;
}

function InnerForm({
  receipt,
  onSubmit,
  stationMap,
  tankMap,
  isMutating,
  onCancel,
}: Omit<FuelReceiptVerificationDialogProps, "open" | "onOpenChange"> & { onCancel: () => void }) {
  const [returnReason, setReturnReason] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);
  const [showReturnForm, setShowReturnForm] = React.useState(false);

  if (!receipt) return null;

  const station = stationMap.get(receipt.stationId);
  const tank = tankMap.get(receipt.receivingTankId);

  const varianceColor =
    receipt.variance < 0
      ? "text-rose-600 dark:text-rose-400"
      : receipt.variance > 0
      ? "text-emerald-600 dark:text-emerald-400"
      : "text-muted-foreground";
  const varianceSign = receipt.variance > 0 ? "+" : "";

  const handleVerify = async () => {
    setFormError(null);
    try {
      await onSubmit(receipt.id, { action: "verify" });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to verify receipt.");
    }
  };

  const handleReturn = async () => {
    setFormError(null);
    if (!returnReason.trim()) {
      setFormError("Return reason is mandatory.");
      return;
    }
    try {
      await onSubmit(receipt.id, {
        action: "return",
        returnReason: returnReason.trim(),
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to return receipt.");
    }
  };

  return (
    <>
      <div className="space-y-4">
        {formError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          {/* Current Status */}
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Current Status</span>
            <FuelReceiptStatusBadge status={receipt.status} />
          </div>

          <Separator />

          {/* Delivery Details */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-blue-500" />
              <span className="text-xs font-semibold tracking-normal text-muted-foreground">
                Delivery Details
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <p className="text-muted-foreground text-xs">Supplier</p>
                <p className="font-medium">{receipt.supplierCode}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Tanker</p>
                <p className="font-medium font-mono">{receipt.tankerNumber}</p>
              </div>
            </div>
          </div>

          {/* Station & Tank */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Fuel className="h-4 w-4 text-cyan-500" />
              <span className="text-xs font-semibold tracking-normal text-muted-foreground">
                Station & Tank
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <p className="text-muted-foreground text-xs">Station</p>
                <p className="font-medium">{station?.name || receipt.stationId}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Receiving Tank</p>
                <p className="font-medium">
                  {tank?.tankNumber || receipt.receivingTankId} — {receipt.fuelType.code}
                </p>
              </div>
            </div>
          </div>

          {/* Quantity */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-amber-500" />
              <span className="text-xs font-semibold tracking-normal text-muted-foreground">
                Quantity
              </span>
            </div>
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
          </div>

          {/* Discrepancy Reason (if any) */}
          {receipt.discrepancyReason && (
            <div className="bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-lg p-3">
              <p className="text-xs font-medium text-rose-700 dark:text-rose-300 mb-1">
                Discrepancy Reason
              </p>
              <p className="text-sm text-rose-600 dark:text-rose-400">
                {receipt.discrepancyReason}
              </p>
            </div>
          )}

          <Separator />

          {/* Return for Correction Form */}
          {showReturnForm && (
            <div className="space-y-2 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg p-3">
              <Label htmlFor="return-reason" className="text-sm font-medium">
                Return Reason *
              </Label>
              <Textarea
                id="return-reason"
                placeholder="Explain why this delivery is being returned..."
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                rows={3}
                className="resize-none"
              />
            </div>
          )}
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          {!showReturnForm ? (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowReturnForm(true)}
                disabled={isMutating}
                className="text-orange-600 border-orange-300 hover:bg-orange-50"
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                Return for Correction
              </Button>
              <Button
                type="button"
                onClick={handleVerify}
                disabled={isMutating}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                {isMutating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                <ShieldCheck className="h-4 w-4 mr-2" />
                Verify Delivery
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowReturnForm(false)}
                disabled={isMutating}
              >
                Cancel Return
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={handleReturn}
                disabled={isMutating}
              >
                {isMutating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                <RotateCcw className="h-4 w-4 mr-2" />
                Confirm Return
              </Button>
            </>
          )}
        </DialogFooter>
    </>
  );
}

export function FuelReceiptVerificationDialog({
  receipt,
  open,
  onOpenChange,
  ...props
}: FuelReceiptVerificationDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px] max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-500" />
            Verify Delivery
          </DialogTitle>
          <DialogDescription>
            Review and verify delivery{" "}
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
