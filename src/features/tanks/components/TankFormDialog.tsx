"use client";

import * as React from "react";
import { Loader2, Database, AlertCircle } from "lucide-react";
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
import { FuelTank, TankFormData, FuelTypeRef } from "@/types/tank";
import { NozzleBadge } from "@/features/dispensers/components/NozzleBadge";

interface TankFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tank: FuelTank | null; // null for Add, FuelTank for Edit
  stationName: string;
  fuelTypes: FuelTypeRef[];
  onSubmit: (data: TankFormData) => Promise<void>;
}

interface FormErrors {
  tankNumber?: string;
  name?: string;
  capacity?: string;
  fuelTypeId?: string;
}

interface TankFormFieldsProps {
  initialData: TankFormData;
  isEditing: boolean;
  fuelTypes: FuelTypeRef[];
  onClose: () => void;
  onSubmit: (data: TankFormData) => Promise<void>;
}

function TankFormFields({
  initialData,
  isEditing,
  fuelTypes,
  onClose,
  onSubmit,
}: TankFormFieldsProps) {
  const [formData, setFormData] = React.useState<TankFormData>(initialData);
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};

    if (!formData.tankNumber.trim()) {
      nextErrors.tankNumber = "Tank identifier is required (e.g. TK-01).";
    }

    if (!formData.name.trim()) {
      nextErrors.name = "Tank name / label is required.";
    }

    if (!formData.capacity || Number(formData.capacity) <= 0) {
      nextErrors.capacity = "Enter a valid safe filling capacity in litres.";
    } else if (Number(formData.capacity) < 500) {
      nextErrors.capacity = "Minimum tank capacity must be at least 500 litres.";
    }

    if (!formData.fuelTypeId) {
      nextErrors.fuelTypeId = "Please select a fuel grade for this tank.";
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
      await onSubmit({
        ...formData,
        capacity: Number(formData.capacity),
      });
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "An error occurred while saving tank.";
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
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Tank Identifier */}
          <div className="space-y-1.5">
            <Label htmlFor="tank-number" className="text-xs font-medium">
              Tank Identifier <span className="text-destructive">*</span>
            </Label>
            <Input
              id="tank-number"
              placeholder="e.g. TK-01 or Tank 1"
              value={formData.tankNumber}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  tankNumber: e.target.value.toUpperCase(),
                }))
              }
              error={Boolean(errors.tankNumber)}
              className="h-9 text-sm font-mono uppercase"
            />
            {errors.tankNumber && (
              <p className="text-xs text-destructive">{errors.tankNumber}</p>
            )}
          </div>

          {/* Operating State */}
          <div className="space-y-1.5">
            <Label htmlFor="operating-status" className="text-xs font-medium">
              Operating State
            </Label>
            <Select
              value={formData.operatingStatus}
              onValueChange={(val) =>
                setFormData((prev) => ({
                  ...prev,
                  operatingStatus: val as "Open" | "Closed" | "Maintenance",
                }))
              }
            >
              <SelectTrigger id="operating-status" className="h-9 text-xs">
                <SelectValue placeholder="Select operating state" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Open">Open (Active Feeding)</SelectItem>
                <SelectItem value="Closed">Closed</SelectItem>
                <SelectItem value="Maintenance">Maintenance / Ullage Test</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Tank Name / Label */}
        <div className="space-y-1.5">
          <Label htmlFor="tank-name" className="text-xs font-medium">
            Tank Label / Description <span className="text-destructive">*</span>
          </Label>
          <Input
            id="tank-name"
            placeholder="e.g. Underground Tank 01 (MS Petrol - Forecourt A)"
            value={formData.name}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, name: e.target.value }))
            }
            error={Boolean(errors.name)}
            className="h-9 text-sm"
          />
          {errors.name && (
            <p className="text-xs text-destructive">{errors.name}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Fuel Grade Association */}
          <div className="space-y-1.5">
            <Label htmlFor="fuel-type" className="text-xs font-medium">
              Fuel Grade Stored <span className="text-destructive">*</span>
            </Label>
            <Select
              value={formData.fuelTypeId}
              onValueChange={(val) =>
                setFormData((prev) => ({ ...prev, fuelTypeId: val }))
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
              <p className="text-xs text-destructive">{errors.fuelTypeId}</p>
            )}
          </div>

          {/* Safe Capacity in Litres */}
          <div className="space-y-1.5">
            <Label htmlFor="tank-capacity" className="text-xs font-medium">
              Safe Capacity (Litres) <span className="text-destructive">*</span>
            </Label>
            <Input
              id="tank-capacity"
              type="number"
              min={500}
              step={500}
              placeholder="e.g. 20000"
              value={formData.capacity || ""}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  capacity: Number(e.target.value),
                }))
              }
              error={Boolean(errors.capacity)}
              className="h-9 text-sm font-mono"
            />
            {errors.capacity && (
              <p className="text-xs text-destructive">{errors.capacity}</p>
            )}
          </div>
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
              "Create Tank"
            )}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}

export function TankFormDialog({
  open,
  onOpenChange,
  tank,
  stationName,
  fuelTypes,
  onSubmit,
}: TankFormDialogProps) {
  const isEditing = Boolean(tank);

  const initialData: TankFormData = React.useMemo(() => {
    if (tank) {
      return {
        tankNumber: tank.tankNumber,
        name: tank.name,
        capacity: tank.capacity,
        fuelTypeId: tank.fuelType.id,
        operatingStatus: tank.operatingStatus,
        status: tank.status,
      };
    }
    return {
      tankNumber: "",
      name: "",
      capacity: 20000,
      fuelTypeId: fuelTypes[0]?.id || "",
      operatingStatus: "Open",
      status: "Active",
    };
  }, [tank, fuelTypes]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary">
              <Database className="h-4 w-4" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold">
                {isEditing ? "Edit Fuel Storage Tank" : "Add Fuel Storage Tank"}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {isEditing
                  ? `Update capacity and fuel association for ${tank?.tankNumber} at ${stationName}.`
                  : `Configure a new underground or aboveground fuel tank at ${stationName}.`}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {open && (
          <TankFormFields
            key={tank ? tank.id : "new-tank"}
            initialData={initialData}
            isEditing={isEditing}
            fuelTypes={fuelTypes}
            onClose={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
