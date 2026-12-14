"use client";

import * as React from "react";
import { Loader2, Fuel, AlertCircle } from "lucide-react";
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
import { FuelDispenser, DispenserFormData } from "@/types/dispenser";

interface DispenserFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dispenser: FuelDispenser | null;
  stationName: string;
  onSubmit: (data: DispenserFormData) => Promise<void>;
}

interface FormErrors {
  dispenserNumber?: string;
  name?: string;
}

interface DispenserFormFieldsProps {
  initialData: DispenserFormData;
  isEditing: boolean;
  onClose: () => void;
  onSubmit: (data: DispenserFormData) => Promise<void>;
}

function DispenserFormFields({
  initialData,
  isEditing,
  onClose,
  onSubmit,
}: DispenserFormFieldsProps) {
  const [formData, setFormData] = React.useState<DispenserFormData>(initialData);
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};

    if (!formData.dispenserNumber.trim()) {
      nextErrors.dispenserNumber = "Dispenser identifier is required (e.g. D-01).";
    }

    if (!formData.name.trim()) {
      nextErrors.name = "Dispenser name / bay label is required.";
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
      const msg = err instanceof Error ? err.message : "An error occurred while saving.";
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
          <div className="space-y-1.5">
            <Label htmlFor="dispenser-number" className="text-xs font-medium">
              Dispenser Identifier <span className="text-destructive">*</span>
            </Label>
            <Input
              id="dispenser-number"
              placeholder="e.g. D-01 or Bay 1"
              value={formData.dispenserNumber}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  dispenserNumber: e.target.value.toUpperCase(),
                }))
              }
              error={Boolean(errors.dispenserNumber)}
              className="h-9 text-sm font-mono uppercase"
            />
            {errors.dispenserNumber && (
              <p className="text-xs text-destructive">{errors.dispenserNumber}</p>
            )}
          </div>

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
                <SelectItem value="Open">Open (Active Dispensing)</SelectItem>
                <SelectItem value="Closed">Closed</SelectItem>
                <SelectItem value="Maintenance">Maintenance / Calibration</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="dispenser-name" className="text-xs font-medium">
            Dispenser Label / Description <span className="text-destructive">*</span>
          </Label>
          <Input
            id="dispenser-name"
            placeholder="e.g. Dispenser 01 (Bay A - 2-Wheeler / 4-Wheeler)"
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

        <div className="space-y-1.5">
          <Label htmlFor="dispenser-model" className="text-xs font-medium">
            Hardware Make & Model (Optional)
          </Label>
          <Input
            id="dispenser-model"
            placeholder="e.g. Tokheim Quantium 510 MPD"
            value={formData.makeModel || ""}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, makeModel: e.target.value }))
            }
            className="h-9 text-sm"
          />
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
              "Create Dispenser"
            )}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}

export function DispenserFormDialog({
  open,
  onOpenChange,
  dispenser,
  stationName,
  onSubmit,
}: DispenserFormDialogProps) {
  const isEditing = Boolean(dispenser);

  const initialData: DispenserFormData = React.useMemo(() => {
    if (dispenser) {
      return {
        dispenserNumber: dispenser.dispenserNumber,
        name: dispenser.name,
        makeModel: dispenser.makeModel || "",
        operatingStatus: dispenser.operatingStatus,
        status: dispenser.status,
      };
    }
    return {
      dispenserNumber: "",
      name: "",
      makeModel: "",
      operatingStatus: "Open",
      status: "Active",
    };
  }, [dispenser]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary">
              <Fuel className="h-4 w-4" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold">
                {isEditing ? "Edit Fuel Dispenser" : "Add Fuel Dispenser"}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {isEditing
                  ? `Update hardware and bay settings for ${dispenser?.dispenserNumber} at ${stationName}.`
                  : `Configure a new dispensing unit (MPD/DU) at ${stationName}.`}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {open && (
          <DispenserFormFields
            key={dispenser ? dispenser.id : "new-dispenser"}
            initialData={initialData}
            isEditing={isEditing}
            onClose={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
