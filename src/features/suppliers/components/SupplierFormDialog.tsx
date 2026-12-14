"use client";

import * as React from "react";
import { Loader2, Truck, AlertCircle } from "lucide-react";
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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FuelSupplier, SupplierFormData } from "@/types/supplier";

interface SupplierFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplier: FuelSupplier | null; // null for Add, FuelSupplier for Edit
  onSubmit: (data: SupplierFormData) => Promise<void>;
}

interface FormErrors {
  name?: string;
  code?: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
}

interface SupplierFormFieldsProps {
  initialData: SupplierFormData;
  isEditing: boolean;
  onClose: () => void;
  onSubmit: (data: SupplierFormData) => Promise<void>;
}

function SupplierFormFields({
  initialData,
  isEditing,
  onClose,
  onSubmit,
}: SupplierFormFieldsProps) {
  const [formData, setFormData] = React.useState<SupplierFormData>(initialData);
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};

    if (!formData.name.trim()) {
      nextErrors.name = "Supplier / OMC name is required.";
    } else if (formData.name.trim().length < 3) {
      nextErrors.name = "Name must be at least 3 characters.";
    }

    if (!formData.code.trim()) {
      nextErrors.code = "Supplier code is required (e.g. SUP-IOCL-01).";
    } else if (!/^[A-Za-z0-9-_]+$/.test(formData.code.trim())) {
      nextErrors.code = "Code can only contain letters, numbers, and dashes.";
    }

    if (!formData.contactPerson.trim()) {
      nextErrors.contactPerson = "Contact person name is required.";
    }

    if (!formData.phone.trim()) {
      nextErrors.phone = "Contact phone number is required.";
    } else if (formData.phone.trim().length < 10) {
      nextErrors.phone = "Enter a valid contact phone number.";
    }

    if (formData.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (!formData.address.trim()) {
      nextErrors.address = "Terminal / depot address is required.";
    }

    if (!formData.city.trim()) {
      nextErrors.city = "City is required.";
    }

    if (!formData.state.trim()) {
      nextErrors.state = "State is required.";
    }

    if (!formData.postalCode.trim()) {
      nextErrors.postalCode = "Postal code is required.";
    } else if (!/^\d{6}$/.test(formData.postalCode.trim())) {
      nextErrors.postalCode = "Enter a valid 6-digit postal code.";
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
      const msg = err instanceof Error ? err.message : "An error occurred while saving supplier.";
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
        {/* Supplier Identity */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="supplier-name" className="text-xs font-medium">
              Supplier / OMC Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="supplier-name"
              placeholder="e.g. Indian Oil Corporation Ltd (IOCL)"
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
            <Label htmlFor="supplier-code" className="text-xs font-medium">
              Supplier Code <span className="text-destructive">*</span>
            </Label>
            <Input
              id="supplier-code"
              placeholder="e.g. SUP-IOCL-01"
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
            <Label htmlFor="contact-person" className="text-xs font-medium">
              Contact Person <span className="text-destructive">*</span>
            </Label>
            <Input
              id="contact-person"
              placeholder="e.g. Ramesh Sharma"
              value={formData.contactPerson}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, contactPerson: e.target.value }))
              }
              error={Boolean(errors.contactPerson)}
              className="h-9 text-sm"
            />
            {errors.contactPerson && (
              <p className="text-xs text-destructive">{errors.contactPerson}</p>
            )}
          </div>
        </div>

        {/* Contact Information */}
        <div className="space-y-3 pt-2 border-t border-border">
          <h4 className="text-xs font-semibold text-muted-foreground tracking-normal">
            Contact & Communication
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1.5">
              <Label htmlFor="supplier-phone" className="text-xs font-medium">
                Contact Phone <span className="text-destructive">*</span>
              </Label>
              <Input
                id="supplier-phone"
                placeholder="e.g. +91 98490 11223"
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
              <Label htmlFor="supplier-email" className="text-xs font-medium">
                Operational Email (Optional)
              </Label>
              <Input
                id="supplier-email"
                type="email"
                placeholder="e.g. supply.hyd@iocl.co.in"
                value={formData.email || ""}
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

        {/* Dispatch Terminal / Location */}
        <div className="space-y-3 pt-2 border-t border-border">
          <h4 className="text-xs font-semibold text-muted-foreground tracking-normal">
            Terminal / Depot Location
          </h4>

          <div className="space-y-1.5">
            <Label htmlFor="supplier-address" className="text-xs font-medium">
              Terminal / Depot Address <span className="text-destructive">*</span>
            </Label>
            <Input
              id="supplier-address"
              placeholder="e.g. Plot 10, Bulk Petroleum Depot, Sanathnagar Industrial Area"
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
              <Label htmlFor="supplier-city" className="text-xs font-medium">
                City <span className="text-destructive">*</span>
              </Label>
              <Input
                id="supplier-city"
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
              <Label htmlFor="supplier-state" className="text-xs font-medium">
                State <span className="text-destructive">*</span>
              </Label>
              <Input
                id="supplier-state"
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
              <Label htmlFor="supplier-postal" className="text-xs font-medium">
                Postal Code <span className="text-destructive">*</span>
              </Label>
              <Input
                id="supplier-postal"
                placeholder="e.g. 500018"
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
              "Create Supplier"
            )}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}

export function SupplierFormDialog({
  open,
  onOpenChange,
  supplier,
  onSubmit,
}: SupplierFormDialogProps) {
  const isEditing = Boolean(supplier);

  const initialData: SupplierFormData = React.useMemo(() => {
    if (supplier) {
      return {
        name: supplier.name,
        code: supplier.code,
        contactPerson: supplier.contactPerson,
        phone: supplier.phone,
        email: supplier.email || "",
        address: supplier.address,
        city: supplier.city,
        state: supplier.state,
        postalCode: supplier.postalCode,
        status: supplier.status,
      };
    }
    return {
      name: "",
      code: "",
      contactPerson: "",
      phone: "",
      email: "",
      address: "",
      city: "",
      state: "",
      postalCode: "",
      status: "Active",
    };
  }, [supplier]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[540px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary">
              <Truck className="h-4 w-4" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold">
                {isEditing ? "Edit Fuel Supplier" : "Add Fuel Supplier"}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {isEditing
                  ? `Update vendor details and terminal location for ${supplier?.name}.`
                  : "Register an oil marketing company (OMC) or bulk petroleum terminal supplier."}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {open && (
          <SupplierFormFields
            key={supplier ? supplier.id : "new-supplier"}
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
