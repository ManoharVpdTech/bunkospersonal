"use client";

import * as React from "react";
import { Loader2, Zap, AlertCircle } from "lucide-react";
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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FuelDispenser, FuelNozzle, NozzleFormData, FuelTypeRef } from "@/types/dispenser";
import { FuelTank } from "@/types/tank";
import { NozzleBadge } from "./NozzleBadge";

interface NozzleFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dispenser: FuelDispenser | null;
  nozzle: FuelNozzle | null; // null for Add, FuelNozzle for Edit
  fuelTypes: FuelTypeRef[];
  tanks?: FuelTank[];
  onSubmit: (data: NozzleFormData) => Promise<void>;
}

interface FormErrors {
  nozzleNumber?: string;
  fuelTypeId?: string;
}

interface NozzleFormFieldsProps {
  initialData: NozzleFormData;
  isEditing: boolean;
  fuelTypes: FuelTypeRef[];
  tanks: FuelTank[];
  onClose: () => void;
  onSubmit: (data: NozzleFormData) => Promise<void>;
}

function NozzleFormFields({
  initialData,
  isEditing,
  fuelTypes,
  tanks,
  onClose,
  onSubmit,
}: NozzleFormFieldsProps) {
  const [formData, setFormData] = React.useState<NozzleFormData>(initialData);
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const selectedFuelType = React.useMemo(
    () => fuelTypes.find((f) => f.id === formData.fuelTypeId),
    [fuelTypes, formData.fuelTypeId]
  );

  const matchingTanks = React.useMemo(() => {
    const code = selectedFuelType?.code?.toUpperCase();
    return tanks.filter(
      (t) =>
        t.fuelType.id === formData.fuelTypeId ||
        (code && t.fuelType.code?.toUpperCase() === code)
    );
  }, [tanks, formData.fuelTypeId, selectedFuelType]);

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};

    if (!formData.nozzleNumber.trim()) {
      nextErrors.nozzleNumber = "Nozzle identifier is required (e.g. N-01).";
    }

    if (!formData.fuelTypeId) {
      nextErrors.fuelTypeId = "Please select a fuel grade for this nozzle.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await onSubmit(formData);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "An error occurred while saving nozzle.";
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {submitError && (
        <Alert variant="destructive" className="py-2.5">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-xs">{submitError}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 pt-1">
        <div className="space-y-1.5">
          <Label htmlFor="nozzle-number" className="text-xs font-medium">
            Nozzle Identifier <span className="text-destructive">*</span>
          </Label>
          <Input
            id="nozzle-number"
            placeholder="e.g. N-01 or Nozzle 1"
            value={formData.nozzleNumber}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                nozzleNumber: e.target.value.toUpperCase(),
              }))
            }
            error={Boolean(errors.nozzleNumber)}
            className="h-9 text-sm font-mono uppercase"
          />
          {errors.nozzleNumber && (
            <p className="text-[11px] text-destructive">{errors.nozzleNumber}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="fuel-type" className="text-xs font-medium">
            Assigned Fuel Grade <span className="text-destructive">*</span>
          </Label>
          <Select
            value={formData.fuelTypeId}
            onValueChange={(val) =>
              setFormData((prev) => {
                const nextFt = fuelTypes.find((f) => f.id === val);
                const nextMatches = tanks.filter(
                  (t) =>
                    t.fuelType.id === val ||
                    (nextFt?.code && t.fuelType.code?.toUpperCase() === nextFt.code.toUpperCase())
                );
                const stillValid = nextMatches.some((t) => t.id === prev.tankId);
                return {
                  ...prev,
                  fuelTypeId: val,
                  tankId: stillValid ? prev.tankId : nextMatches[0]?.id || null,
                };
              })
            }
          >
            <SelectTrigger id="fuel-type" className="h-9 text-xs">
              <SelectValue placeholder="Select fuel grade..." />
            </SelectTrigger>
            <SelectContent>
              {fuelTypes.map((ft) => (
                <SelectItem key={ft.id} value={ft.id}>
                  <div className="flex items-center gap-2">
                    <NozzleBadge fuelType={ft} size="sm" />
                    <span className="text-xs">{ft.name}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.fuelTypeId && (
            <p className="text-[11px] text-destructive">{errors.fuelTypeId}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="connected-tank" className="text-xs font-medium">
            Connected Underground Tank
          </Label>
          <Select
            value={formData.tankId || "__AUTO__"}
            onValueChange={(val) =>
              setFormData((prev) => ({ ...prev, tankId: val === "__AUTO__" ? null : val }))
            }
          >
            <SelectTrigger id="connected-tank" className="h-9 text-xs">
              <SelectValue placeholder="Select underground tank..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__AUTO__">
                <span className="text-xs text-muted-foreground">Auto-match by fuel grade</span>
              </SelectItem>
              {matchingTanks.map((tk) => (
                <SelectItem key={tk.id} value={tk.id}>
                  <span className="text-xs font-mono">
                    {tk.tankNumber} — {tk.name}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-[10px] text-muted-foreground">
            {matchingTanks.length === 0
              ? "No tanks found for this fuel grade at this station yet."
              : "Verified sales from this nozzle will auto-deduct from the selected tank."}
          </p>
        </div>

        <DialogFooter className="pt-3 border-t border-border flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isSubmitting}
            className="h-9 px-4"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={isSubmitting}
            className="h-9 px-4 bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                Saving...
              </>
            ) : isEditing ? (
              "Save Changes"
            ) : (
              "Add Nozzle"
            )}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}

export function NozzleFormDialog({
  open,
  onOpenChange,
  dispenser,
  nozzle,
  fuelTypes,
  tanks = [],
  onSubmit,
}: NozzleFormDialogProps) {
  const isEditing = Boolean(nozzle);

  const initialData: NozzleFormData = React.useMemo(() => {
    if (nozzle) {
      return {
        nozzleNumber: nozzle.nozzleNumber,
        fuelTypeId: nozzle.fuelType.id,
        tankId: nozzle.tankId ?? null,
        status: nozzle.status,
      };
    }
    const defaultFt = fuelTypes[0];
    const defaultTank = tanks.find(
      (t) =>
        t.fuelType.id === defaultFt?.id ||
        (defaultFt?.code && t.fuelType.code?.toUpperCase() === defaultFt.code.toUpperCase())
    );
    return {
      nozzleNumber: "",
      fuelTypeId: defaultFt?.id || "",
      tankId: defaultTank?.id || null,
      status: "Active",
    };
  }, [nozzle, fuelTypes, tanks]);

  if (!dispenser) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300">
              <Zap className="h-4 w-4" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold">
                {isEditing ? "Edit Dispensing Nozzle" : "Add Dispensing Nozzle"}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {isEditing
                  ? `Update fuel grade and configuration for nozzle on Dispenser ${dispenser.dispenserNumber}.`
                  : `Attach a new fuel nozzle to Dispenser ${dispenser.dispenserNumber}.`}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {open && (
          <NozzleFormFields
            key={nozzle ? nozzle.id : `new-nozzle-${dispenser.id}`}
            initialData={initialData}
            isEditing={isEditing}
            fuelTypes={fuelTypes}
            tanks={tanks}
            onClose={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
