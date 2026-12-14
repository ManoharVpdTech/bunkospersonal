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
  MeterReading,
  MeterReadingType,
  ShiftMeterReadingsFormData,
  NozzleReadingEntry,
} from "@/types/meter-reading";
import { FuelStation } from "@/types/station";
import { Shift } from "@/types/shift";
import { FuelDispenser } from "@/types/dispenser";

interface MeterReadingFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stations: FuelStation[];
  shifts: Shift[];
  existingReadings: MeterReading[];
  getDispensersForStation: (stationId: string) => FuelDispenser[];
  currentUserId?: string;
  onSave: (data: ShiftMeterReadingsFormData) => Promise<unknown>;
  preselectedShiftId?: string;
  preselectedReadingType?: MeterReadingType;
}

interface InnerFormProps {
  initialStationId: string;
  initialShiftId: string;
  initialReadingType: MeterReadingType;
  stations: FuelStation[];
  shifts: Shift[];
  existingReadings: MeterReading[];
  getDispensersForStation: (stationId: string) => FuelDispenser[];
  currentUserId?: string;
  onSave: (data: ShiftMeterReadingsFormData) => Promise<unknown>;
  onClose: () => void;
}

interface NozzleInputsProps {
  dispensers: FuelDispenser[];
  readingType: MeterReadingType;
  shiftOpeningReadings: Map<string, number>;
  entries: Record<string, { value: string; notes: string }>;
  onValueChange: (nozzleId: string, val: string) => void;
  onNotesChange: (nozzleId: string, notes: string) => void;
}

function MeterReadingNozzleInputs({
  dispensers,
  readingType,
  shiftOpeningReadings,
  entries,
  onValueChange,
  onNotesChange,
}: NozzleInputsProps) {
  if (dispensers.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
        No dispensers configured for this station.
      </div>
    );
  }

  return (
    <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
      {dispensers.map((dispenser) => (
        <div
          key={dispenser.id}
          className="rounded-lg border bg-card/60 p-4 space-y-3 transition-colors"
        >
          {/* Dispenser Header */}
          <div className="flex items-center justify-between border-b pb-2">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Fuel className="h-4 w-4" />
              </div>
              <div>
                <h4 className="font-semibold text-sm text-foreground">
                  {dispenser.name}
                </h4>
                <p className="text-xs text-muted-foreground">
                  {dispenser.makeModel ? `Model: ${dispenser.makeModel} • ` : ""}
                  {dispenser.nozzles.length} Nozzles
                </p>
              </div>
            </div>
            <span className="rounded bg-muted px-2 py-0.5 text-xs font-mono text-muted-foreground">
              Dispenser ID: {dispenser.id}
            </span>
          </div>

          {/* Nozzle Input Table */}
          <div className="space-y-2">
            {dispenser.nozzles.map((nozzle) => {
              const val = entries[nozzle.id]?.value ?? "";
              const notes = entries[nozzle.id]?.notes ?? "";
              const openingVal = shiftOpeningReadings.get(nozzle.id);
              const numVal = parseFloat(val);
              const isClosing = readingType === "CLOSING";
              const isLowerThanOpening =
                isClosing &&
                !isNaN(numVal) &&
                openingVal !== undefined &&
                numVal < openingVal;

              // Informational preview quantity
              const previewDispensed =
                isClosing && !isNaN(numVal) && openingVal !== undefined
                  ? numVal - openingVal
                  : null;

              return (
                <div
                  key={nozzle.id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center rounded-md bg-background p-2.5 border text-xs"
                >
                  {/* Nozzle Info */}
                  <div className="md:col-span-3 flex items-center gap-2">
                    <div className="flex h-6 w-6 items-center justify-center rounded bg-primary/10 font-semibold font-mono text-primary text-xs">
                      {nozzle.nozzleNumber}
                    </div>
                    <div>
                      <div className="font-semibold text-foreground">
                        Nozzle {nozzle.nozzleNumber}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-muted px-1.5 py-0.2 font-mono text-xs text-muted-foreground">
                          {nozzle.fuelType?.name || "Fuel"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Opening Reading Reference for Closing workflow */}
                  {isClosing && (
                    <div className="md:col-span-3 bg-muted/40 rounded p-1.5 text-xs flex flex-col justify-center">
                      <span className="text-muted-foreground font-medium">Opening Reading:</span>
                      <span className="font-mono font-semibold text-foreground">
                        {openingVal !== undefined
                          ? openingVal.toLocaleString("en-IN", { minimumFractionDigits: 2 })
                          : "Not recorded"}
                      </span>
                    </div>
                  )}

                  {/* Reading Input */}
                  <div className={isClosing ? "md:col-span-3" : "md:col-span-5"}>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <Label
                          htmlFor={`reading-${nozzle.id}`}
                          className="text-xs text-muted-foreground font-medium"
                        >
                          {readingType === "OPENING" ? "Opening" : "Closing"} Reading
                        </Label>
                        {isLowerThanOpening && (
                          <span className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-0.5">
                            <AlertTriangle className="h-3 w-3" /> Lower than opening
                          </span>
                        )}
                      </div>
                      <Input
                        id={`reading-${nozzle.id}`}
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        value={val}
                        onChange={(e) => onValueChange(nozzle.id, e.target.value)}
                        className={`h-9 font-mono text-sm font-semibold ${
                          isLowerThanOpening
                            ? "border-amber-500 focus-visible:ring-amber-500"
                            : ""
                        }`}
                      />
                    </div>
                  </div>

                  {/* Informational preview or Notes */}
                  <div className={isClosing ? "md:col-span-3" : "md:col-span-4"}>
                    {isClosing && previewDispensed !== null && (
                      <div className="rounded bg-primary/5 border border-primary/20 p-1.5 text-xs space-y-0.5">
                        <div className="flex items-center justify-between text-muted-foreground">
                          <span>Future Dispensed:</span>
                          <Info className="h-3 w-3 text-primary" />
                        </div>
                        <div className="font-mono font-semibold text-primary text-xs">
                          {previewDispensed >= 0
                            ? previewDispensed.toLocaleString("en-IN", {
                                minimumFractionDigits: 2,
                              }) + " Ltr"
                            : "Check value"}
                        </div>
                      </div>
                    )}
                    {(!isClosing || previewDispensed === null) && (
                      <Input
                        placeholder="Optional notes..."
                        value={notes}
                        onChange={(e) => onNotesChange(nozzle.id, e.target.value)}
                        className="h-9 text-xs"
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function InnerMeterReadingForm({
  initialStationId,
  initialShiftId,
  initialReadingType,
  stations,
  shifts,
  existingReadings,
  getDispensersForStation,
  currentUserId,
  onSave,
  onClose,
}: InnerFormProps) {
  const [stationId, setStationId] = React.useState<string>(initialStationId);
  const [shiftId, setShiftId] = React.useState<string>(initialShiftId);
  const [readingType, setReadingType] = React.useState<MeterReadingType>(initialReadingType);
  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  // Filter available shifts for selected station
  const stationShifts = React.useMemo(() => {
    if (!stationId) return [];
    return shifts.filter((s) => s.stationId === stationId);
  }, [shifts, stationId]);

  // Dispensers for station
  const dispensers = React.useMemo(() => {
    if (!stationId) return [];
    return getDispensersForStation(stationId);
  }, [stationId, getDispensersForStation]);

  // Previous Opening Readings for this shift (used when recording CLOSING)
  const shiftOpeningReadings = React.useMemo(() => {
    if (!shiftId) return new Map<string, number>();
    const map = new Map<string, number>();
    existingReadings
      .filter((r) => r.shiftId === shiftId && r.readingType === "OPENING")
      .forEach((r) => map.set(r.nozzleId, r.readingValue));
    return map;
  }, [existingReadings, shiftId]);

  // Existing readings for current shift + readingType
  const existingForCurrentType = React.useMemo(() => {
    if (!shiftId) return new Map<string, MeterReading>();
    const map = new Map<string, MeterReading>();
    existingReadings
      .filter((r) => r.shiftId === shiftId && r.readingType === readingType)
      .forEach((r) => map.set(r.nozzleId, r));
    return map;
  }, [existingReadings, shiftId, readingType]);

  // Form entries state initialized based on dispensers and existing readings
  const [entries, setEntries] = React.useState<Record<string, { value: string; notes: string }>>(() => {
    const initialMap: Record<string, { value: string; notes: string }> = {};
    dispensers.forEach((dispenser) => {
      dispenser.nozzles.forEach((nozzle) => {
        const existing = existingForCurrentType.get(nozzle.id);
        initialMap[nozzle.id] = {
          value: existing ? String(existing.readingValue) : "",
          notes: existing?.notes || "",
        };
      });
    });
    return initialMap;
  });

  const handleValueChange = (nozzleId: string, val: string) => {
    setEntries((prev) => ({
      ...prev,
      [nozzleId]: {
        value: val,
        notes: prev[nozzleId]?.notes ?? "",
      },
    }));
  };

  const handleNotesChange = (nozzleId: string, notes: string) => {
    setEntries((prev) => ({
      ...prev,
      [nozzleId]: {
        value: prev[nozzleId]?.value ?? "",
        notes,
      },
    }));
  };

  // Check if any returned reading exists
  const returnedReadings = React.useMemo(() => {
    return Array.from(existingForCurrentType.values()).filter((r) => r.status === "Returned");
  }, [existingForCurrentType]);

  const handleSubmitForm = async (targetStatus: "Draft" | "Submitted") => {
    setFormError(null);

    if (!stationId) {
      setFormError("Please select a station.");
      return;
    }
    if (!shiftId) {
      setFormError("Please select an active shift.");
      return;
    }
    if (dispensers.length === 0) {
      setFormError("No dispensers configured for this station.");
      return;
    }

    // Build payload entries
    const payloadEntries: NozzleReadingEntry[] = [];
    const emptyNozzles: string[] = [];
    const invalidNumbers: string[] = [];
    const negativeValues: string[] = [];

    for (const dispenser of dispensers) {
      for (const nozzle of dispenser.nozzles) {
        const entry = entries[nozzle.id];
        const rawVal = entry ? entry.value.trim() : "";

        if (targetStatus === "Submitted" && (!rawVal || rawVal === "")) {
          emptyNozzles.push(`${dispenser.name} Nozzle ${nozzle.nozzleNumber}`);
          continue;
        }

        if (rawVal !== "") {
          const num = parseFloat(rawVal);
          if (isNaN(num)) {
            invalidNumbers.push(`${dispenser.name} Nozzle ${nozzle.nozzleNumber}`);
          } else if (num < 0) {
            negativeValues.push(`${dispenser.name} Nozzle ${nozzle.nozzleNumber}`);
          } else {
            payloadEntries.push({
              dispenserId: dispenser.id,
              nozzleId: nozzle.id,
              nozzleNumber: nozzle.nozzleNumber,
              fuelTypeCode: nozzle.fuelType?.code || "FUEL",
              fuelTypeName: nozzle.fuelType?.name || "Fuel",
              readingValue: num,
              notes: entry?.notes?.trim() || undefined,
            });
          }
        }
      }
    }

    if (emptyNozzles.length > 0) {
      setFormError(
        `All nozzle readings are required for submission. Missing: ${emptyNozzles.join(", ")}`
      );
      return;
    }
    if (invalidNumbers.length > 0) {
      setFormError(`Invalid numeric value for: ${invalidNumbers.join(", ")}`);
      return;
    }
    if (negativeValues.length > 0) {
      setFormError(`Meter readings cannot be negative: ${negativeValues.join(", ")}`);
      return;
    }
    if (payloadEntries.length === 0) {
      setFormError("Please enter at least one nozzle meter reading.");
      return;
    }

    const payload: ShiftMeterReadingsFormData = {
      stationId,
      shiftId,
      readingType,
      recordedBy: currentUserId || "usr-attendant-01",
      status: targetStatus,
      entries: payloadEntries.map((e) => ({
        dispenserId: e.dispenserId,
        nozzleId: e.nozzleId,
        readingValue: typeof e.readingValue === "number" ? e.readingValue : 0,
        notes: e.notes,
      })),
    };

    setIsSubmitting(true);
    try {
      await onSave(payload);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to record meter readings.";
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Context Info */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Station Selector */}
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground">Station</Label>
          <Select
            value={stationId}
            onValueChange={(val) => {
              setStationId(val);
              const matchingShifts = shifts.filter((s) => s.stationId === val);
              if (matchingShifts.length > 0) {
                setShiftId(matchingShifts[0].id);
              } else {
                setShiftId("");
              }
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

        {/* Shift Selector */}
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground">Shift</Label>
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

        {/* Reading Type Selector */}
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground">Reading Type</Label>
          <Select
            value={readingType}
            onValueChange={(val) => setReadingType(val as MeterReadingType)}
          >
            <SelectTrigger className="h-9 text-xs font-semibold">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="OPENING" className="text-xs font-medium text-amber-600 dark:text-amber-400">
                OPENING METER READING
              </SelectItem>
              <SelectItem value="CLOSING" className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                CLOSING METER READING
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Returned banner if any */}
      {returnedReadings.length > 0 && (
        <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive space-y-1">
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>Readings Returned for Correction</span>
          </div>
          {returnedReadings.map((r) => (
            <p key={r.id} className="text-destructive/90 pl-5">
              • {r.returnReason}
            </p>
          ))}
        </div>
      )}

      {/* Form Error */}
      {formError && (
        <div className="flex items-center gap-2 rounded-lg bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {/* Dynamic Dispenser & Nozzle List */}
      <MeterReadingNozzleInputs
        key={`${stationId}-${shiftId}-${readingType}`}
        dispensers={dispensers}
        readingType={readingType}
        shiftOpeningReadings={shiftOpeningReadings}
        entries={entries}
        onValueChange={handleValueChange}
        onNotesChange={handleNotesChange}
      />

      {/* Informational Footer notice */}
      <div className="rounded-md bg-muted/40 p-2.5 text-xs text-muted-foreground flex items-center gap-2 border">
        <Info className="h-4 w-4 text-primary shrink-0" />
        <span>
          Meter readings recorded here establish the operational baseline for shift reconciliation.
          Final dispensed quantities will be reconciled upon shift closure.
        </span>
      </div>

      {/* Actions */}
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
            onClick={() => handleSubmitForm("Draft")}
            disabled={isSubmitting || dispensers.length === 0}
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
            onClick={() => handleSubmitForm("Submitted")}
            disabled={isSubmitting || dispensers.length === 0}
            className="text-xs gap-1.5 bg-primary hover:bg-primary/90"
          >
            {isSubmitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            Submit for Verification
          </Button>
        </div>
      </DialogFooter>
    </div>
  );
}

export function MeterReadingFormDialog({
  open,
  onOpenChange,
  stations,
  shifts,
  existingReadings,
  getDispensersForStation,
  currentUserId,
  onSave,
  preselectedShiftId,
  preselectedReadingType,
}: MeterReadingFormDialogProps) {
  const initialStation = stations.length > 0 ? stations[0].id : "";
  const initialShift = preselectedShiftId || (shifts.length > 0 ? shifts[0].id : "");
  const initialType = preselectedReadingType || "OPENING";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            <Fuel className="h-5 w-5 text-primary" />
            Record Meter Readings
          </DialogTitle>
          <DialogDescription className="text-xs">
            Enter calibrated nozzle meter readings for the selected shift. Nozzle numbers and fuel
            types are loaded dynamically from station configuration.
          </DialogDescription>
        </DialogHeader>

        {open && (
          <InnerMeterReadingForm
            key={`${initialStation}-${initialShift}-${initialType}`}
            initialStationId={initialStation}
            initialShiftId={initialShift}
            initialReadingType={initialType}
            stations={stations}
            shifts={shifts}
            existingReadings={existingReadings}
            getDispensersForStation={getDispensersForStation}
            currentUserId={currentUserId}
            onSave={onSave}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
