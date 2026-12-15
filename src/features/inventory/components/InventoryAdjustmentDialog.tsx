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
import {
  FuelInventory,
  InventoryAdjustmentFormData,
  AdjustmentReason,
} from "@/types/inventory";
import { FuelStation } from "@/types/station";
import { FuelTank } from "@/types/tank";
import { SlidersHorizontal, AlertCircle, Info, Loader2 } from "lucide-react";

interface InventoryAdjustmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedInventory?: FuelInventory | null;
  inventories: FuelInventory[];
  stations: FuelStation[];
  tanks: FuelTank[];
  stationMap: Map<string, FuelStation>;
  tankMap: Map<string, FuelTank>;
  onSubmit: (data: InventoryAdjustmentFormData) => Promise<void>;
  isMutating?: boolean;
}

interface InnerFormProps {
  initialStationId: string;
  initialTankId: string;
  inventories: FuelInventory[];
  stations: FuelStation[];
  tanks: FuelTank[];
  stationMap: Map<string, FuelStation>;
  tankMap: Map<string, FuelTank>;
  onSubmit: (data: InventoryAdjustmentFormData) => Promise<void>;
  onCancel: () => void;
  isMutating: boolean;
}

function InnerAdjustmentForm({
  initialStationId,
  initialTankId,
  inventories,
  stations,
  tanks,
  tankMap,
  onSubmit,
  onCancel,
  isMutating,
}: InnerFormProps) {
  const [stationId, setStationId] = React.useState<string>(initialStationId);
  const [tankId, setTankId] = React.useState<string>(initialTankId);
  const [adjustmentQuantity, setAdjustmentQuantity] = React.useState<string>("");
  const [reason, setReason] = React.useState<AdjustmentReason>("DENSITY_VARIATION");
  const [notes, setNotes] = React.useState<string>("");
  const [error, setError] = React.useState<string | null>(null);

  const availableTanks = React.useMemo(() => {
    return tanks.filter((t) => t.stationId === stationId);
  }, [tanks, stationId]);

  const currentInventory = React.useMemo(() => {
    return inventories.find((i) => i.tankId === tankId) || null;
  }, [inventories, tankId]);

  const selectedTank = tankMap.get(tankId);

  const parsedQty = parseFloat(adjustmentQuantity) || 0;
  const currentClosing = currentInventory?.closingStock || 0;
  const previewClosing = currentClosing + parsedQty;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!stationId) {
      setError("Please select a fuel station.");
      return;
    }
    if (!tankId) {
      setError("Please select a storage tank.");
      return;
    }
    if (parsedQty === 0) {
      setError("Adjustment quantity must be non-zero (positive for surplus, negative for deficit).");
      return;
    }
    if (!notes.trim()) {
      setError("Detailed reason notes are mandatory for stock adjustments.");
      return;
    }

    try {
      await onSubmit({
        stationId,
        tankId,
        adjustmentQuantity: parsedQty,
        reason,
        notes: notes.trim(),
      });
      onCancel();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to submit adjustment.";
      setError(msg);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && (
        <div className="flex items-center gap-2 p-3 bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs rounded-md">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Station */}
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs font-semibold">Fuel Station</Label>
          <Select
            value={stationId}
            onValueChange={(val) => {
              setStationId(val);
              const firstTank = tanks.find((t) => t.stationId === val);
              if (firstTank) setTankId(firstTank.id);
            }}
          >
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="Select station" />
            </SelectTrigger>
            <SelectContent>
              {stations.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Tank */}
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs font-semibold">Storage Tank</Label>
          <Select value={tankId} onValueChange={setTankId}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="Select tank" />
            </SelectTrigger>
            <SelectContent>
              {availableTanks.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.tankNumber} — {t.name} ({t.fuelType.code})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Current Position Banner */}
      {currentInventory && (
        <div className="p-3 bg-muted/40 rounded-lg border border-border/60 grid grid-cols-3 gap-2 text-xs">
          <div>
            <span className="text-muted-foreground">Current Stock:</span>
            <p className="font-mono font-semibold text-foreground">
              {currentInventory.closingStock.toLocaleString()} L
            </p>
          </div>
          <div>
            <span className="text-muted-foreground">Tank Capacity:</span>
            <p className="font-mono font-medium text-foreground">
              {currentInventory.tankCapacity.toLocaleString()} L
            </p>
          </div>
          <div>
            <span className="text-muted-foreground">Fuel Grade:</span>
            <p className="font-semibold text-foreground">
              {selectedTank?.fuelType.name || currentInventory.fuelType.name}
            </p>
          </div>
        </div>
      )}

      {/* Adjustment Quantity */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="adj-qty" className="text-xs font-semibold">
          Adjustment Quantity in Litres (+ for surplus gain, − for deficit shortage)
        </Label>
        <Input
          id="adj-qty"
          type="number"
          step="any"
          placeholder="e.g. -150 or +200"
          value={adjustmentQuantity}
          onChange={(e) => setAdjustmentQuantity(e.target.value)}
          className="h-9 font-mono text-sm"
          required
        />
        <span className="text-xs text-muted-foreground">
          Enter positive number for gain (e.g. thermal expansion) or negative for loss (e.g. density/calibration test).
        </span>
      </div>

      {/* Informational Preview */}
      {parsedQty !== 0 && (
        <div className="p-3 rounded-lg border border-primary/20 bg-primary/5 flex items-center justify-between text-xs font-mono">
          <span className="text-muted-foreground">Calculated Stock Preview:</span>
          <div className="flex items-center gap-1.5">
            <span>{currentClosing.toLocaleString()} L</span>
            <span className={parsedQty > 0 ? "text-emerald-500 font-semibold" : "text-rose-500 font-semibold"}>
              {parsedQty > 0 ? `+${parsedQty}` : parsedQty} L
            </span>
            <span>=</span>
            <span className="font-semibold text-foreground">{previewClosing.toLocaleString()} L</span>
          </div>
        </div>
      )}

      {/* Reason Select */}
      <div className="flex flex-col gap-1.5">
        <Label className="text-xs font-semibold">Adjustment Reason Category</Label>
        <Select
          value={reason}
          onValueChange={(val) => setReason(val as AdjustmentReason)}
        >
          <SelectTrigger className="h-9 text-xs">
            <SelectValue placeholder="Select reason category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="DENSITY_VARIATION">Density Variation</SelectItem>
            <SelectItem value="TEMPERATURE_EXPANSION">Temperature Volume Expansion</SelectItem>
            <SelectItem value="CALIBRATION_TESTING">Calibration / Weights & Measures Test</SelectItem>
            <SelectItem value="TANK_CLEANING">Tank Sludge Cleaning / Drainage</SelectItem>
            <SelectItem value="LEAKAGE_DRAIN">Spill / Line Drainage</SelectItem>
            <SelectItem value="SURVEY_AUDIT_CORRECTION">Physical Dip vs ATG Survey Audit</SelectItem>
            <SelectItem value="OTHER">Other Operational Variance</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Reason Notes */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="notes" className="text-xs font-semibold">
          Detailed Reason / Approval Notes <span className="text-destructive">*</span>
        </Label>
        <Textarea
          id="notes"
          rows={3}
          placeholder="Provide explicit operational justification, certificate/challan reference, or dip measurement evidence..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="text-xs resize-none"
          required
        />
      </div>

      <div className="flex items-start gap-1.5 p-2 bg-muted/30 rounded text-xs text-muted-foreground">
        <Info className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
        <span>
          Adjustments are recorded as Pending and will be applied to the closing stock position upon Dealer/Manager review.
        </span>
      </div>

      <DialogFooter className="pt-3 border-t border-border flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isMutating}
          className="h-9 text-xs"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="default"
          disabled={isMutating}
          className="h-9 text-xs"
        >
          {isMutating ? (
            <>
              <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
              Submitting...
            </>
          ) : (
            <>
              <SlidersHorizontal className="h-3.5 w-3.5 mr-1.5" />
              Submit Adjustment Request
            </>
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function InventoryAdjustmentDialog({
  open,
  onOpenChange,
  selectedInventory,
  inventories,
  stations,
  tanks,
  stationMap,
  tankMap,
  onSubmit,
  isMutating = false,
}: InventoryAdjustmentDialogProps) {
  const initialStationId = selectedInventory?.stationId || stations[0]?.id || "stn-01";
  const initialTankId = selectedInventory?.tankId || tanks[0]?.id || "tnk-01-01";

  const key = `${selectedInventory?.id || "new"}-${open}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <SlidersHorizontal className="h-4 w-4 text-primary" />
            Request Physical Stock Adjustment
          </DialogTitle>
          <DialogDescription className="text-xs">
            Submit a formal physical inventory adjustment for operational survey, calibration, or thermal correction.
          </DialogDescription>
        </DialogHeader>

        <InnerAdjustmentForm
          key={key}
          initialStationId={initialStationId}
          initialTankId={initialTankId}
          inventories={inventories}
          stations={stations}
          tanks={tanks}
          stationMap={stationMap}
          tankMap={tankMap}
          onSubmit={onSubmit}
          onCancel={() => onOpenChange(false)}
          isMutating={isMutating}
        />
      </DialogContent>
    </Dialog>
  );
}
