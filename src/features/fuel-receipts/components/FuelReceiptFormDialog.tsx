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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Loader2 } from "lucide-react";
import { FuelReceiptFormData } from "@/types/fuel-receipt";
import { FuelStation } from "@/types/station";
import { FuelTank } from "@/types/tank";
import { FuelSupplier } from "@/types/supplier";

interface FuelReceiptFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: FuelReceiptFormData) => Promise<void>;
  stations: FuelStation[];
  suppliers: FuelSupplier[];
  getTanksForStation: (stationId: string) => FuelTank[];
  defaultStationId: string;
  isMutating: boolean;
}

function InnerForm({
  onSubmit,
  stations,
  suppliers,
  getTanksForStation,
  defaultStationId,
  isMutating,
  onCancel,
}: Omit<FuelReceiptFormDialogProps, "open" | "onOpenChange"> & { onCancel: () => void }) {
  const [stationId, setStationId] = React.useState(defaultStationId);
  const [supplierId, setSupplierId] = React.useState("");
  const [deliveryNumber, setDeliveryNumber] = React.useState("");
  const [tankerNumber, setTankerNumber] = React.useState("");
  const [driverName, setDriverName] = React.useState("");
  const [deliveryDate, setDeliveryDate] = React.useState(
    new Date().toISOString().slice(0, 16)
  );
  const [receivingTankId, setReceivingTankId] = React.useState("");
  const [expectedQuantity, setExpectedQuantity] = React.useState("");
  const [receivedQuantity, setReceivedQuantity] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);

  const availableTanks = React.useMemo(() => {
    return stationId ? getTanksForStation(stationId) : [];
  }, [stationId, getTanksForStation]);

  const selectedTank = React.useMemo(
    () => availableTanks.find((t) => t.id === receivingTankId),
    [availableTanks, receivingTankId]
  );

  // Compute live variance
  const expectedNum = parseFloat(expectedQuantity) || 0;
  const receivedNum = parseFloat(receivedQuantity) || 0;
  const variance = receivedNum - expectedNum;
  const showVariance = expectedNum > 0 && receivedNum > 0;

  // Reset tank when station changes
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReceivingTankId("");
  }, [stationId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Validation
    if (!stationId) return setFormError("Station is required.");
    if (!supplierId) return setFormError("Supplier is required.");
    if (!deliveryNumber.trim()) return setFormError("Delivery number is required.");
    if (!tankerNumber.trim()) return setFormError("Tanker number is required.");
    if (!receivingTankId) return setFormError("Receiving tank is required.");
    if (!expectedQuantity || expectedNum <= 0)
      return setFormError("Expected quantity must be a positive number.");
    if (receivedNum < 0)
      return setFormError("Received quantity cannot be negative.");

    try {
      await onSubmit({
        stationId,
        supplierId,
        deliveryNumber: deliveryNumber.trim(),
        tankerNumber: tankerNumber.trim(),
        driverName: driverName.trim() || undefined,
        deliveryDate: new Date(deliveryDate).toISOString(),
        receivingTankId,
        expectedQuantity: expectedNum,
        receivedQuantity: receivedNum,
        notes: notes.trim() || undefined,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to create receipt.");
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

          {/* Station + Supplier Row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="fr-station">Station *</Label>
              {stations.length === 1 ? (
                <Input
                  id="fr-station"
                  value={stations[0].name}
                  disabled
                  className="bg-muted/30"
                />
              ) : (
                <Select value={stationId} onValueChange={setStationId}>
                  <SelectTrigger id="fr-station">
                    <SelectValue placeholder="Select Station" />
                  </SelectTrigger>
                  <SelectContent>
                    {stations.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fr-supplier">Supplier *</Label>
              <Select value={supplierId} onValueChange={setSupplierId}>
                <SelectTrigger id="fr-supplier">
                  <SelectValue placeholder="Select Supplier" />
                </SelectTrigger>
                <SelectContent>
                  {suppliers.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name.length > 35 ? s.name.slice(0, 35) + "..." : s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Delivery + Tanker Row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="fr-delivery-num">Delivery Number *</Label>
              <Input
                id="fr-delivery-num"
                placeholder="DEL-2026-XXXX"
                value={deliveryNumber}
                onChange={(e) => setDeliveryNumber(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fr-tanker-num">Tanker Number *</Label>
              <Input
                id="fr-tanker-num"
                placeholder="XX-00-YY-0000"
                value={tankerNumber}
                onChange={(e) => setTankerNumber(e.target.value)}
              />
            </div>
          </div>

          {/* Driver + Date Row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="fr-driver">Driver Name</Label>
              <Input
                id="fr-driver"
                placeholder="Driver name"
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fr-date">Delivery Date *</Label>
              <Input
                id="fr-date"
                type="datetime-local"
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
              />
            </div>
          </div>

          {/* Receiving Tank */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="fr-tank">Receiving Tank *</Label>
              <Select value={receivingTankId} onValueChange={setReceivingTankId}>
                <SelectTrigger id="fr-tank">
                  <SelectValue placeholder={stationId ? "Select Tank" : "Select station first"} />
                </SelectTrigger>
                <SelectContent>
                  {availableTanks.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.tankNumber} — {t.fuelType.code} ({t.capacity.toLocaleString()} L)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Fuel Type</Label>
              <Input
                value={selectedTank ? selectedTank.fuelType.name : "Select tank first"}
                disabled
                className="bg-muted/30"
              />
            </div>
          </div>

          {/* Quantity Row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="fr-expected">Expected Quantity (L) *</Label>
              <Input
                id="fr-expected"
                type="number"
                min="1"
                step="1"
                placeholder="e.g. 12000"
                value={expectedQuantity}
                onChange={(e) => setExpectedQuantity(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fr-received">Received Quantity (L) *</Label>
              <Input
                id="fr-received"
                type="number"
                min="0"
                step="1"
                placeholder="e.g. 11850"
                value={receivedQuantity}
                onChange={(e) => setReceivedQuantity(e.target.value)}
              />
            </div>
          </div>

          {/* Live Variance Preview */}
          {showVariance && (
            <div
              className={`flex items-center justify-between rounded-lg p-3 border ${
                variance < 0
                  ? "bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800"
                  : variance > 0
                  ? "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800"
                  : "bg-muted/30 border-border"
              }`}
            >
              <span className="text-sm font-medium">Variance Preview</span>
              <span
                className={`text-sm font-semibold tabular-nums ${
                  variance < 0
                    ? "text-rose-600 dark:text-rose-400"
                    : variance > 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-muted-foreground"
                }`}
              >
                {variance > 0 ? "+" : ""}
                {variance.toLocaleString("en-IN")} L
              </span>
            </div>
          )}

          {/* Notes */}
          <div className="space-y-1.5">
            <Label htmlFor="fr-notes">Notes</Label>
            <Textarea
              id="fr-notes"
              placeholder="Additional delivery notes, seal numbers, observations..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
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
            <Button type="submit" disabled={isMutating}>
              {isMutating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Record Receipt
            </Button>
          </DialogFooter>
        </form>
  );
}

export function FuelReceiptFormDialog({
  open,
  onOpenChange,
  ...props
}: FuelReceiptFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Record Fuel Receipt</DialogTitle>
          <DialogDescription>
            Enter the tanker delivery details to record incoming fuel.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <InnerForm
            {...props}
            onCancel={() => onOpenChange(false)}
            onSubmit={async (data) => {
              await props.onSubmit(data);
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
