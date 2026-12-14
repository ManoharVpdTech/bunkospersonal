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
  Fuel,
  AlertCircle,
  AlertTriangle,
  Info,
  Loader2,
  CheckCircle2,
  Save,
} from "lucide-react";
import {
  FuelDispensingRecord,
  FuelDispensingFormData,
} from "@/types/fuel-dispensing";
import { FuelStation } from "@/types/station";
import { Shift } from "@/types/shift";
import { FuelDispenser } from "@/types/dispenser";

interface FuelDispensingFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stations: FuelStation[];
  shifts: Shift[];
  getDispensersForStation: (stationId: string) => FuelDispenser[];
  editingRecord: FuelDispensingRecord | null;
  onSave: (data: FuelDispensingFormData) => Promise<unknown>;
}

interface InnerFormProps {
  initialStationId: string;
  initialShiftId: string;
  initialDispenserId: string;
  initialNozzleId: string;
  initialOpeningValue: string;
  initialClosingValue: string;
  initialQuantity: string;
  initialRate: string;
  initialNotes: string;
  stations: FuelStation[];
  shifts: Shift[];
  getDispensersForStation: (stationId: string) => FuelDispenser[];
  onSave: (data: FuelDispensingFormData) => Promise<unknown>;
  onClose: () => void;
}

function InnerFuelDispensingForm({
  initialStationId,
  initialShiftId,
  initialDispenserId,
  initialNozzleId,
  initialOpeningValue,
  initialClosingValue,
  initialQuantity,
  initialRate,
  initialNotes,
  stations,
  shifts,
  getDispensersForStation,
  onSave,
  onClose,
}: InnerFormProps) {
  const [stationId, setStationId] = React.useState<string>(initialStationId);
  const [shiftId, setShiftId] = React.useState<string>(initialShiftId);
  const [dispenserId, setDispenserId] = React.useState<string>(initialDispenserId);
  const [nozzleId, setNozzleId] = React.useState<string>(initialNozzleId);

  const [openingValue, setOpeningValue] = React.useState<string>(initialOpeningValue);
  const [closingValue, setClosingValue] = React.useState<string>(initialClosingValue);
  const [quantity, setQuantity] = React.useState<string>(initialQuantity);
  const [rate, setRate] = React.useState<string>(initialRate);
  const [notes, setNotes] = React.useState<string>(initialNotes);

  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  // Shifts for selected station
  const stationShifts = React.useMemo(() => {
    if (!stationId) return [];
    return shifts.filter((s) => s.stationId === stationId);
  }, [shifts, stationId]);

  // Dispensers for selected station
  const stationDispensers = React.useMemo(() => {
    if (!stationId) return [];
    return getDispensersForStation(stationId);
  }, [stationId, getDispensersForStation]);

  // Selected dispenser
  const selectedDispenser = React.useMemo(() => {
    return stationDispensers.find((d) => d.id === dispenserId);
  }, [stationDispensers, dispenserId]);

  // Available nozzles for selected dispenser
  const availableNozzles = React.useMemo(() => {
    return selectedDispenser ? selectedDispenser.nozzles : [];
  }, [selectedDispenser]);

  // Selected nozzle
  const selectedNozzle = React.useMemo(() => {
    return availableNozzles.find((n) => n.id === nozzleId);
  }, [availableNozzles, nozzleId]);

  // Calculations & warnings
  const numOpening = parseFloat(openingValue);
  const numClosing = parseFloat(closingValue);
  const numQty = parseFloat(quantity);
  const numRate = parseFloat(rate);

  const hasOpeningAndClosing = !isNaN(numOpening) && !isNaN(numClosing);
  const isClosingLower = hasOpeningAndClosing && numClosing < numOpening;

  // Auto-suggest quantity if opening & closing changed and user hasn't typed custom quantity
  const computedDispensed = hasOpeningAndClosing ? Math.max(0, numClosing - numOpening) : null;

  const grossPreview =
    !isNaN(numQty) && !isNaN(numRate) ? numQty * numRate : computedDispensed !== null && !isNaN(numRate) ? computedDispensed * numRate : null;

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
    if (!dispenserId) {
      setFormError("Please select a fuel dispenser.");
      return;
    }
    if (!nozzleId || !selectedNozzle) {
      setFormError("Please select a nozzle.");
      return;
    }

    const finalQty = !isNaN(numQty) ? numQty : computedDispensed !== null ? computedDispensed : undefined;

    if (finalQty !== undefined && finalQty < 0) {
      setFormError("Dispensed quantity cannot be negative.");
      return;
    }

    const payload: FuelDispensingFormData = {
      stationId,
      shiftId,
      dispenserId,
      nozzleId,
      fuelTypeId: selectedNozzle.fuelType.id,
      openingReadingValue: !isNaN(numOpening) ? numOpening : undefined,
      closingReadingValue: !isNaN(numClosing) ? numClosing : undefined,
      dispensedQuantity: finalQty,
      unit: selectedNozzle.fuelType.code === "CNG" ? "KG" : "Litres",
      ratePerUnit: !isNaN(numRate) ? numRate : undefined,
      notes: notes.trim() || undefined,
      status: targetStatus,
    };

    setIsSubmitting(true);
    try {
      await onSave(payload);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save record.";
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
              const dsps = getDispensersForStation(val);
              setDispenserId(dsps.length > 0 ? dsps[0].id : "");
              setNozzleId(dsps.length > 0 && dsps[0].nozzles.length > 0 ? dsps[0].nozzles[0].id : "");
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

      {/* Dispenser & Nozzle Dependent Selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">Fuel Dispenser</Label>
          <Select
            value={dispenserId}
            onValueChange={(val) => {
              setDispenserId(val);
              const dsp = stationDispensers.find((d) => d.id === val);
              setNozzleId(dsp && dsp.nozzles.length > 0 ? dsp.nozzles[0].id : "");
            }}
          >
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="Select Dispenser" />
            </SelectTrigger>
            <SelectContent>
              {stationDispensers.map((d) => (
                <SelectItem key={d.id} value={d.id} className="text-xs">
                  {d.name} ({d.nozzles.length} Nozzles)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">Nozzle</Label>
          <Select value={nozzleId} onValueChange={(val) => setNozzleId(val)}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="Select Nozzle" />
            </SelectTrigger>
            <SelectContent>
              {availableNozzles.map((n) => (
                <SelectItem key={n.id} value={n.id} className="text-xs">
                  Nozzle {n.nozzleNumber} — {n.fuelType.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Fuel Type Badge Banner */}
      {selectedNozzle && (
        <div className="rounded-lg bg-primary/5 border border-primary/20 p-2.5 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <Fuel className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">
              Fuel Type: {selectedNozzle.fuelType.name}
            </span>
          </div>
          <span className="rounded bg-background px-2 py-0.5 font-mono text-xs font-semibold text-primary border">
            Code: {selectedNozzle.fuelType.code}
          </span>
        </div>
      )}

      {/* Form Error */}
      {formError && (
        <div className="flex items-center gap-2 rounded-lg bg-destructive/10 border border-destructive/20 p-2.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {/* Meter Reading References & Quantity */}
      <div className="rounded-lg border bg-card/60 p-3.5 space-y-3">
        <h4 className="font-semibold text-xs text-foreground tracking-normal">
          Meter Readings & Quantity
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label htmlFor="opening-val" className="text-xs text-muted-foreground">
              Opening Meter Reading
            </Label>
            <Input
              id="opening-val"
              type="number"
              step="0.01"
              min="0"
              placeholder="e.g. 125430.25"
              value={openingValue}
              onChange={(e) => setOpeningValue(e.target.value)}
              className="h-9 font-mono text-xs"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <Label htmlFor="closing-val" className="text-xs text-muted-foreground">
                Closing Meter Reading
              </Label>
              {isClosingLower && (
                <span className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-0.5">
                  <AlertTriangle className="h-3 w-3" /> Lower than opening
                </span>
              )}
            </div>
            <Input
              id="closing-val"
              type="number"
              step="0.01"
              min="0"
              placeholder="e.g. 125782.45"
              value={closingValue}
              onChange={(e) => setClosingValue(e.target.value)}
              className={`h-9 font-mono text-xs ${
                isClosingLower ? "border-amber-500 focus-visible:ring-amber-500" : ""
              }`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="space-y-1">
            <Label htmlFor="qty-val" className="text-xs text-muted-foreground">
              Dispensed Quantity ({selectedNozzle?.fuelType.code === "CNG" ? "KG" : "Litres"})
            </Label>
            <Input
              id="qty-val"
              type="number"
              step="0.01"
              min="0"
              placeholder={computedDispensed !== null ? String(computedDispensed.toFixed(2)) : "0.00"}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="h-9 font-mono text-xs font-semibold"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="rate-val" className="text-xs text-muted-foreground">
              Reference Rate / Unit (INR)
            </Label>
            <Input
              id="rate-val"
              type="number"
              step="0.01"
              min="0"
              placeholder="e.g. 96.72"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              className="h-9 font-mono text-xs"
            />
          </div>
        </div>

        {grossPreview !== null && (
          <div className="rounded bg-muted/40 p-2 text-xs flex items-center justify-between border">
            <span className="text-muted-foreground">Calculated Gross Reference Value:</span>
            <span className="font-mono font-semibold text-foreground">
              INR {grossPreview.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        )}
      </div>

      {/* Notes */}
      <div className="space-y-1.5">
        <Label htmlFor="form-notes" className="text-xs font-semibold">
          Operational Notes (Optional)
        </Label>
        <Textarea
          id="form-notes"
          placeholder="Enter any shift observations or calibration remarks..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          className="text-xs"
        />
      </div>

      {/* Informational notice */}
      <div className="rounded-md bg-muted/40 p-2.5 text-xs text-muted-foreground flex items-center gap-2 border">
        <Info className="h-4 w-4 text-primary shrink-0" />
        <span>
          Fuel dispensing records establish the operational sales record. Final sales & payment
          reconciliation will be processed in subsequent modules.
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
            Submit Record
          </Button>
        </div>
      </DialogFooter>
    </div>
  );
}

export function FuelDispensingFormDialog({
  open,
  onOpenChange,
  stations,
  shifts,
  getDispensersForStation,
  editingRecord,
  onSave,
}: FuelDispensingFormDialogProps) {
  const initialStation = editingRecord ? editingRecord.stationId : stations.length > 0 ? stations[0].id : "";
  const initialShift = editingRecord ? editingRecord.shiftId : shifts.length > 0 ? shifts[0].id : "";
  const initialDispenser = editingRecord ? editingRecord.dispenserId : "";
  const initialNozzle = editingRecord ? editingRecord.nozzleId : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            <Fuel className="h-5 w-5 text-primary" />
            {editingRecord ? "Edit Fuel Dispensing Record" : "Record Fuel Dispensing Operation"}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Log shift dispensing operations per nozzle. Values are calibrated against shift meter
            readings.
          </DialogDescription>
        </DialogHeader>

        {open && (
          <InnerFuelDispensingForm
            key={editingRecord ? editingRecord.id : `${initialStation}-${initialShift}`}
            initialStationId={initialStation}
            initialShiftId={initialShift}
            initialDispenserId={initialDispenser}
            initialNozzleId={initialNozzle}
            initialOpeningValue={editingRecord?.openingReadingValue !== undefined ? String(editingRecord.openingReadingValue) : ""}
            initialClosingValue={editingRecord?.closingReadingValue !== undefined ? String(editingRecord.closingReadingValue) : ""}
            initialQuantity={editingRecord?.dispensedQuantity !== undefined ? String(editingRecord.dispensedQuantity) : ""}
            initialRate={editingRecord?.ratePerUnit !== undefined ? String(editingRecord.ratePerUnit) : ""}
            initialNotes={editingRecord?.notes || ""}
            stations={stations}
            shifts={shifts}
            getDispensersForStation={getDispensersForStation}
            onSave={onSave}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
