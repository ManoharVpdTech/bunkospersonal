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
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  DipReadingType,
  DipReadingFormEntry,
  DailyDipBatchFormData,
} from "@/types/dip-reading";
import { FuelTank } from "@/types/tank";
import { FuelInventory } from "@/types/inventory";
import { estimateDipVolumeLitres } from "../services/dipReadingService";
import { calculateDipVarianceStatus } from "@/mocks/dip-readings/dipReadingMockData";
import { Ruler, Calculator, AlertCircle, Loader2, Droplets } from "lucide-react";

interface DipReadingFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tanks: FuelTank[];
  inventoryByTankMap: Map<string, FuelInventory>;
  preselectedTankId?: string | null;
  defaultDate: string;
  onSubmit: (
    data: Omit<DailyDipBatchFormData, "stationId" | "recordedBy" | "recordedByName">
  ) => Promise<void>;
  isMutating?: boolean;
}

interface TankFormRowState {
  included: boolean;
  dipLevelCm: string;
  waterLevelMm: string;
  temperatureC: string;
  densityObserved: string;
  measuredVolumeLitres: string;
  notes: string;
}

function InnerDipForm({
  tanks,
  inventoryByTankMap,
  preselectedTankId,
  defaultDate,
  onSubmit,
  onCancel,
  isMutating,
}: {
  tanks: FuelTank[];
  inventoryByTankMap: Map<string, FuelInventory>;
  preselectedTankId?: string | null;
  defaultDate: string;
  onSubmit: (
    data: Omit<DailyDipBatchFormData, "stationId" | "recordedBy" | "recordedByName">
  ) => Promise<void>;
  onCancel: () => void;
  isMutating: boolean;
}) {
  const [readingDate, setReadingDate] = React.useState(defaultDate);
  const [readingType, setReadingType] = React.useState<DipReadingType>("OPENING");
  const [formError, setFormError] = React.useState<string | null>(null);

  const [rows, setRows] = React.useState<Record<string, TankFormRowState>>(() => {
    const initial: Record<string, TankFormRowState> = {};
    tanks.forEach((tank) => {
      const includeByDefault = preselectedTankId
        ? tank.id === preselectedTankId
        : true;
      initial[tank.id] = {
        included: includeByDefault,
        dipLevelCm: "",
        waterLevelMm: "0",
        temperatureC: "28.0",
        densityObserved: "",
        measuredVolumeLitres: "",
        notes: "",
      };
    });
    return initial;
  });

  const targetTanks = React.useMemo(() => {
    if (preselectedTankId) {
      return tanks.filter((t) => t.id === preselectedTankId);
    }
    return tanks;
  }, [tanks, preselectedTankId]);

  const updateRow = (
    tankId: string,
    field: keyof TankFormRowState,
    value: string | boolean
  ) => {
    setFormError(null);
    setRows((prev) => ({
      ...prev,
      [tankId]: {
        ...prev[tankId],
        [field]: value,
      },
    }));
  };

  const handleAutoEstimate = (tank: FuelTank) => {
    const row = rows[tank.id];
    const dipCm = parseFloat(row?.dipLevelCm || "");
    if (isNaN(dipCm) || dipCm <= 0) return;
    const est = estimateDipVolumeLitres(dipCm, tank.capacity);
    updateRow(tank.id, "measuredVolumeLitres", String(est));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!readingDate) {
      setFormError("Please select a reading date.");
      return;
    }

    const entries: DipReadingFormEntry[] = [];

    for (const tank of targetTanks) {
      const row = rows[tank.id];
      if (!row || !row.included) continue;

      // Skip completely blank rows when logging in batch mode unless it's the only tank
      const hasAnyInput =
        row.dipLevelCm.trim() !== "" || row.measuredVolumeLitres.trim() !== "";
      if (!hasAnyInput && !preselectedTankId && targetTanks.length > 1) {
        continue;
      }

      const dipCm = parseFloat(row.dipLevelCm);
      const waterMm = parseFloat(row.waterLevelMm || "0");
      const volLitres = parseFloat(row.measuredVolumeLitres);
      const tempC = row.temperatureC.trim()
        ? parseFloat(row.temperatureC)
        : undefined;
      const density = row.densityObserved.trim()
        ? parseFloat(row.densityObserved)
        : undefined;

      if (isNaN(dipCm) || dipCm < 0 || dipCm > 500) {
        setFormError(
          `Invalid dip rod height for ${tank.tankNumber} (must be between 0 and 500 cm).`
        );
        return;
      }

      if (isNaN(waterMm) || waterMm < 0) {
        setFormError(
          `Invalid water dip level for ${tank.tankNumber} (must be 0 or greater).`
        );
        return;
      }

      if (isNaN(volLitres) || volLitres < 0 || volLitres > tank.capacity) {
        setFormError(
          `Invalid calibrated volume for ${tank.tankNumber} (must be between 0 and ${tank.capacity.toLocaleString("en-IN")} L).`
        );
        return;
      }

      if (tempC !== undefined && isNaN(tempC)) {
        setFormError(`Invalid temperature value for ${tank.tankNumber}.`);
        return;
      }

      if (density !== undefined && isNaN(density)) {
        setFormError(`Invalid density value for ${tank.tankNumber}.`);
        return;
      }

      entries.push({
        tankId: tank.id,
        dipLevelCm: Math.round(dipCm * 10) / 10,
        waterLevelMm: Math.round(waterMm * 10) / 10,
        temperatureC: tempC,
        densityObserved: density,
        measuredVolumeLitres: Math.round(volLitres * 100) / 100,
        notes: row.notes,
      });
    }

    if (entries.length === 0) {
      setFormError(
        "Enter dip rod height (cm) and measured volume (L) for at least one tank."
      );
      return;
    }

    try {
      await onSubmit({
        readingDate,
        readingType,
        entries,
      });
      onCancel();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save dip readings."
      );
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg bg-muted/40 border border-border">
        <div className="space-y-1.5">
          <Label htmlFor="dip-date" required>
            Reading Date
          </Label>
          <Input
            id="dip-date"
            type="date"
            value={readingDate}
            onChange={(e) => setReadingDate(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="dip-type" required>
            Reading Session Type
          </Label>
          <Select
            value={readingType}
            onValueChange={(val) => setReadingType(val as DipReadingType)}
          >
            <SelectTrigger id="dip-type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="OPENING">Morning Opening Dip</SelectItem>
              <SelectItem value="CLOSING">End-of-Day Closing Dip</SelectItem>
              <SelectItem value="INTERMEDIATE">
                Intermediate / Pre-Decantation Dip
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {formError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-xs">{formError}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-3 max-h-[52vh] overflow-y-auto pr-1">
        {targetTanks.map((tank) => {
          const row = rows[tank.id];
          if (!row) return null;

          const inv = inventoryByTankMap.get(tank.id);
          const bookStock = inv?.closingStock ?? 0;
          const parsedVol = parseFloat(row.measuredVolumeLitres);
          const hasVol = !isNaN(parsedVol);
          const variance = hasVol ? parsedVol - bookStock : null;
          const varStatus =
            variance !== null
              ? calculateDipVarianceStatus(variance, bookStock)
              : null;

          return (
            <div
              key={tank.id}
              className="rounded-lg border border-border bg-card p-3.5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-muted text-foreground">
                      {tank.tankNumber}
                    </span>
                    <span className="text-sm font-semibold text-foreground">
                      {tank.name}
                    </span>
                    <Badge variant="outline" size="sm">
                      {tank.fuelType.code}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Capacity: {tank.capacity.toLocaleString("en-IN")} L &bull; System
                    Book Stock:{" "}
                    <span className="font-mono font-semibold text-foreground">
                      {bookStock.toLocaleString("en-IN")} L
                    </span>
                  </p>
                </div>

                {variance !== null && varStatus && (
                  <Badge
                    variant={
                      varStatus === "Critical"
                        ? "destructive"
                        : varStatus === "Warning"
                        ? "warning"
                        : "success"
                    }
                    size="sm"
                  >
                    Variance: {variance >= 0 ? "+" : ""}
                    {variance.toLocaleString("en-IN", {
                      maximumFractionDigits: 2,
                    })}{" "}
                    L
                  </Badge>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <Label htmlFor={`dip-cm-${tank.id}`} required>
                    Dip Level (cm)
                  </Label>
                  <Input
                    id={`dip-cm-${tank.id}`}
                    type="number"
                    step="0.1"
                    min="0"
                    max="500"
                    placeholder="e.g. 184.2"
                    value={row.dipLevelCm}
                    onChange={(e) =>
                      updateRow(tank.id, "dipLevelCm", e.target.value)
                    }
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <Label htmlFor={`vol-l-${tank.id}`} required>
                      Volume (Litres)
                    </Label>
                    {row.dipLevelCm && (
                      <button
                        type="button"
                        onClick={() => handleAutoEstimate(tank)}
                        className="text-xs text-primary hover:underline inline-flex items-center gap-0.5 font-medium"
                        title="Estimate calibrated volume from dip cm"
                      >
                        <Calculator className="h-2.5 w-2.5" />
                        Est.
                      </button>
                    )}
                  </div>
                  <Input
                    id={`vol-l-${tank.id}`}
                    type="number"
                    step="0.01"
                    min="0"
                    max={tank.capacity}
                    placeholder="e.g. 15285"
                    value={row.measuredVolumeLitres}
                    onChange={(e) =>
                      updateRow(tank.id, "measuredVolumeLitres", e.target.value)
                    }
                  />
                </div>

                <div className="space-y-1">
                  <Label
                    htmlFor={`water-mm-${tank.id}`}
                    className="inline-flex items-center gap-1"
                  >
                    <Droplets className="h-3 w-3 text-sky-500" />
                    Water Dip (mm)
                  </Label>
                  <Input
                    id={`water-mm-${tank.id}`}
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="0.0"
                    value={row.waterLevelMm}
                    onChange={(e) =>
                      updateRow(tank.id, "waterLevelMm", e.target.value)
                    }
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor={`temp-${tank.id}`}>Temp (°C)</Label>
                    <Input
                      id={`temp-${tank.id}`}
                      type="number"
                      step="0.1"
                      placeholder="28.0"
                      value={row.temperatureC}
                      onChange={(e) =>
                        updateRow(tank.id, "temperatureC", e.target.value)
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`dens-${tank.id}`}>Density</Label>
                    <Input
                      id={`dens-${tank.id}`}
                      type="number"
                      step="0.1"
                      placeholder="745"
                      value={row.densityObserved}
                      onChange={(e) =>
                        updateRow(tank.id, "densityObserved", e.target.value)
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor={`notes-${tank.id}`}>Notes (Optional)</Label>
                <Textarea
                  id={`notes-${tank.id}`}
                  rows={1}
                  placeholder="Water-finding paste check, temperature or calibration remarks..."
                  value={row.notes}
                  onChange={(e) => updateRow(tank.id, "notes", e.target.value)}
                />
              </div>
            </div>
          );
        })}
      </div>

      <DialogFooter className="pt-2">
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
          Save Dip Reading{targetTanks.length > 1 ? "s" : ""}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function DipReadingFormDialog({
  open,
  onOpenChange,
  tanks,
  inventoryByTankMap,
  preselectedTankId,
  defaultDate,
  onSubmit,
  isMutating = false,
}: DipReadingFormDialogProps) {
  const formKey = `${open}-${preselectedTankId || "all"}-${defaultDate}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Ruler className="h-5 w-5 text-primary" />
            {preselectedTankId
              ? "Log Tank Dip Meter Reading"
              : "Log Tank dip readings"}
          </DialogTitle>
          <DialogDescription>
            Record calibrated dip rod measurements (cm), water finder level (mm),
            and measured fuel volume (Litres) to reconcile against system book stock.
          </DialogDescription>
        </DialogHeader>

        {open && (
          <InnerDipForm
            key={formKey}
            tanks={tanks}
            inventoryByTankMap={inventoryByTankMap}
            preselectedTankId={preselectedTankId}
            defaultDate={defaultDate}
            onSubmit={onSubmit}
            onCancel={() => onOpenChange(false)}
            isMutating={isMutating}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
