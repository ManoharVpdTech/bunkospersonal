"use client";

import * as React from "react";
import { Loader2, Building2, AlertCircle } from "lucide-react";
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
import { FuelStation, StationFormData } from "@/types/station";

interface StationFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  station: FuelStation | null; // null for Add, FuelStation for Edit
  onSubmit: (data: StationFormData) => Promise<void>;
}

interface FormErrors {
  name?: string;
  code?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  phone?: string;
  email?: string;
}

interface StationFormFieldsProps {
  initialData: StationFormData;
  isEditing: boolean;
  onClose: () => void;
  onSubmit: (data: StationFormData) => Promise<void>;
}

function StationFormFields({
  initialData,
  isEditing,
  onClose,
  onSubmit,
}: StationFormFieldsProps) {
  const [formData, setFormData] = React.useState<StationFormData>(initialData);
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};

    if (!formData.name.trim()) {
      nextErrors.name = "Station name is required.";
    } else if (formData.name.trim().length < 3) {
      nextErrors.name = "Station name must be at least 3 characters.";
    }

    if (!formData.code.trim()) {
      nextErrors.code = "Station code is required.";
    } else if (!/^[A-Za-z0-9-_]+$/.test(formData.code.trim())) {
      nextErrors.code = "Station code can only contain letters, numbers, and dashes.";
    }

    if (!formData.address.trim()) {
      nextErrors.address = "Street address is required.";
    }

    if (!formData.city.trim()) {
      nextErrors.city = "City is required.";
    }

    if (!formData.state.trim()) {
      nextErrors.state = "State is required.";
    }

    if (!formData.postalCode.trim()) {
      nextErrors.postalCode = "PIN / Postal code is required.";
    } else if (!/^\d{6}$/.test(formData.postalCode.trim())) {
      nextErrors.postalCode = "Enter a valid 6-digit postal code.";
    }

    if (!formData.phone.trim()) {
      nextErrors.phone = "Contact phone number is required.";
    } else if (formData.phone.trim().length < 10) {
      nextErrors.phone = "Enter a valid contact number.";
    }

    if (formData.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      nextErrors.email = "Enter a valid email address.";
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
        {/* Station Identity Section */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="station-name" className="text-xs font-medium">
              Station Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="station-name"
              placeholder="e.g. Highway Super Fuels"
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
            <Label htmlFor="station-code" className="text-xs font-medium">
              Station Code <span className="text-destructive">*</span>
            </Label>
            <Input
              id="station-code"
              placeholder="e.g. STN-HYD-04"
              value={formData.code}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  code: e.target.value.toUpperCase(),
                }))
              }
              error={Boolean(errors.code)}
              className="h-9 text-sm font-mono uppercase"
            />
            {errors.code && (
              <p className="text-xs text-destructive">{errors.code}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="operating-status" className="text-xs font-medium">
              Operating Status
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
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Open">Open (Active Dispensing)</SelectItem>
                <SelectItem value="Closed">Closed</SelectItem>
                <SelectItem value="Maintenance">Maintenance</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Location Details */}
        <div className="space-y-3 pt-2 border-t border-border">
          <h4 className="text-xs font-semibold text-muted-foreground tracking-normal">
            Location & Address
          </h4>

          <div className="space-y-1.5">
            <Label htmlFor="station-address" className="text-xs font-medium">
              Street / Highway Address <span className="text-destructive">*</span>
            </Label>
            <Input
              id="station-address"
              placeholder="e.g. Plot 14, NH 44, Medchal Highway"
              value={formData.address}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, address: e.target.value }))
              }
              error={Boolean(errors.address)}
              className="h-9 text-sm"
            />
            {errors.address && (
              <p className="text-xs text-destructive">{errors.address}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="space-y-1.5">
              <Label htmlFor="station-city" className="text-xs font-medium">
                City <span className="text-destructive">*</span>
              </Label>
              <Input
                id="station-city"
                placeholder="e.g. Hyderabad"
                value={formData.city}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, city: e.target.value }))
                }
                error={Boolean(errors.city)}
                className="h-9 text-sm"
              />
              {errors.city && (
                <p className="text-xs text-destructive">{errors.city}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="station-state" className="text-xs font-medium">
                State <span className="text-destructive">*</span>
              </Label>
              <Input
                id="station-state"
                placeholder="e.g. Telangana"
                value={formData.state}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, state: e.target.value }))
                }
                error={Boolean(errors.state)}
                className="h-9 text-sm"
              />
              {errors.state && (
                <p className="text-xs text-destructive">{errors.state}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="station-postal" className="text-xs font-medium">
                Postal Code <span className="text-destructive">*</span>
              </Label>
              <Input
                id="station-postal"
                placeholder="e.g. 500072"
                value={formData.postalCode}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, postalCode: e.target.value }))
                }
                error={Boolean(errors.postalCode)}
                className="h-9 text-sm font-mono"
                maxLength={6}
              />
              {errors.postalCode && (
                <p className="text-xs text-destructive">{errors.postalCode}</p>
              )}
            </div>
          </div>
        </div>

        {/* Contact Details */}
        <div className="space-y-3 pt-2 border-t border-border">
          <h4 className="text-xs font-semibold text-muted-foreground tracking-normal">
            Contact Information
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1.5">
              <Label htmlFor="station-phone" className="text-xs font-medium">
                Contact Phone <span className="text-destructive">*</span>
              </Label>
              <Input
                id="station-phone"
                placeholder="e.g. +91 98490 12345"
                value={formData.phone}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, phone: e.target.value }))
                }
                error={Boolean(errors.phone)}
                className="h-9 text-sm font-mono"
              />
              {errors.phone && (
                <p className="text-xs text-destructive">{errors.phone}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="station-email" className="text-xs font-medium">
                Operational Email (Optional)
              </Label>
              <Input
                id="station-email"
                type="email"
                placeholder="e.g. station@highwayfuels.com"
                value={formData.email}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, email: e.target.value }))
                }
                error={Boolean(errors.email)}
                className="h-9 text-sm"
              />
              {errors.email && (
                <p className="text-xs text-destructive">{errors.email}</p>
              )}
            </div>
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
              "Create Station"
            )}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}

export function StationFormDialog({
  open,
  onOpenChange,
  station,
  onSubmit,
}: StationFormDialogProps) {
  const isEditing = Boolean(station);

  const initialData: StationFormData = React.useMemo(() => {
    if (station) {
      return {
        name: station.name,
        code: station.code,
        address: station.address,
        city: station.city,
        state: station.state,
        postalCode: station.postalCode,
        phone: station.phone,
        email: station.email || "",
        operatingStatus: station.operatingStatus,
        status: station.status,
      };
    }
    return {
      name: "",
      code: "",
      address: "",
      city: "",
      state: "",
      postalCode: "",
      phone: "",
      email: "",
      operatingStatus: "Open",
      status: "Active",
    };
  }, [station]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary">
              <Building2 className="h-4 w-4" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold">
                {isEditing ? "Edit Fuel Station" : "Add Fuel Station"}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {isEditing
                  ? `Update configuration and contact details for ${station?.name}.`
                  : "Register a new retail fuel outlet location in your dealer network."}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {open && (
          <StationFormFields
            key={station ? station.id : "new-station"}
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
