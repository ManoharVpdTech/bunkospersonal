"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ManagedUser, UserFormData } from "@/types/user";
import { WebRole } from "@/types/common";
import { FuelStation } from "@/types/station";
import { AlertCircle, Building2, Check, Globe, Loader2, User } from "lucide-react";

interface UserFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: ManagedUser | null;
  stations: FuelStation[];
  onSubmit: (data: UserFormData) => Promise<void>;
}

interface UserFormFieldsProps {
  user: ManagedUser | null;
  stations: FuelStation[];
  onClose: () => void;
  onSubmit: (data: UserFormData) => Promise<void>;
}

function UserFormFields({
  user,
  stations,
  onClose,
  onSubmit,
}: UserFormFieldsProps) {
  const isEditing = Boolean(user);

  // Default active station if creating new
  const defaultStation = stations.find((s) => s.status === "Active")?.id || (stations[0]?.id ? stations[0].id : "");

  // Form states initialized directly from props
  const [name, setName] = React.useState(user ? user.name : "");
  const [email, setEmail] = React.useState(user ? user.email : "");
  const [phone, setPhone] = React.useState(user ? user.phone : "");
  const [role, setRole] = React.useState<WebRole>(user ? user.role : "STATION_MANAGER");
  const [selectedStationIds, setSelectedStationIds] = React.useState<string[]>(
    user ? (user.stationIds || []) : (defaultStation ? [defaultStation] : [])
  );
  const [status, setStatus] = React.useState<"Active" | "Inactive">(user ? user.status : "Active");

  // Validation & Submission states
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};

    if (!name.trim()) {
      nextErrors.name = "Full name is required.";
    } else if (name.trim().length < 2) {
      nextErrors.name = "Name must be at least 2 characters.";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim()) {
      nextErrors.email = "Email address is required.";
    } else if (!emailRegex.test(email.trim())) {
      nextErrors.email = "Please enter a valid email address.";
    }

    if (!phone.trim()) {
      nextErrors.phone = "Phone number is required.";
    } else if (phone.trim().length < 7) {
      nextErrors.phone = "Please enter a valid phone number.";
    }

    if (!role) {
      nextErrors.role = "Operational role is required.";
    }

    if ((role === "STATION_MANAGER" || role === "PUMP_OPERATOR") && selectedStationIds.length === 0) {
      nextErrors.stations = "Select at least one fuel station for this user.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleStationToggle = (stationId: string) => {
    setSelectedStationIds((prev) =>
      prev.includes(stationId)
        ? prev.filter((id) => id !== stationId)
        : [...prev, stationId]
    );
    if (errors.stations) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy.stations;
        return copy;
      });
    }
  };

  const handleSelectAllStations = () => {
    setSelectedStationIds(stations.map((s) => s.id));
    if (errors.stations) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy.stations;
        return copy;
      });
    }
  };

  const handleClearStationSelection = () => {
    setSelectedStationIds([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await onSubmit({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        role,
        stationIds: role === "DEALER_OWNER" ? selectedStationIds : selectedStationIds,
        status,
      });
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save user. Please try again.";
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-lg">
          <User className="h-5 w-5 text-primary" />
          <span>{isEditing ? "Edit Operational User" : "Add Operational User"}</span>
        </DialogTitle>
        <DialogDescription className="text-xs">
          {isEditing
            ? "Update user details, role assignment, and station access."
            : "Register a new user to your organization and grant appropriate BunkOS station access."}
        </DialogDescription>
      </DialogHeader>

      {submitError && (
        <Alert variant="destructive" className="py-2.5 px-3">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-xs font-medium">{submitError}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 pt-1">
        {/* Full Name */}
        <div className="space-y-1.5">
          <Label htmlFor="user-name" className="text-xs font-medium">
            Full Name <span className="text-destructive">*</span>
          </Label>
          <Input
            id="user-name"
            placeholder="e.g. Ramesh Kumar"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
            }}
            className="h-9 text-sm"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "name-error" : undefined}
          />
          {errors.name && (
            <p id="name-error" className="text-xs text-destructive font-medium">
              {errors.name}
            </p>
          )}
        </div>

        {/* Email & Phone Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Email Address */}
          <div className="space-y-1.5">
            <Label htmlFor="user-email" className="text-xs font-medium">
              Email Address <span className="text-destructive">*</span>
            </Label>
            <Input
              id="user-email"
              type="email"
              placeholder="user@highwayfuels.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
              }}
              className="h-9 text-sm"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "email-error" : undefined}
            />
            {errors.email && (
              <p id="email-error" className="text-xs text-destructive font-medium">
                {errors.email}
              </p>
            )}
          </div>

          {/* Phone Number */}
          <div className="space-y-1.5">
            <Label htmlFor="user-phone" className="text-xs font-medium">
              Phone Number <span className="text-destructive">*</span>
            </Label>
            <Input
              id="user-phone"
              type="tel"
              placeholder="+91 98480 12345"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (errors.phone) setErrors((prev) => ({ ...prev, phone: "" }));
              }}
              className="h-9 text-sm"
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? "phone-error" : undefined}
            />
            {errors.phone && (
              <p id="phone-error" className="text-xs text-destructive font-medium">
                {errors.phone}
              </p>
            )}
          </div>
        </div>

        {/* Role & Status Selection */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Role */}
          <div className="space-y-1.5">
            <Label htmlFor="user-role" className="text-xs font-medium">
              Operational Role <span className="text-destructive">*</span>
            </Label>
            <Select
              value={role}
              onValueChange={(val) => {
                setRole(val as WebRole);
                if (errors.role) setErrors((prev) => ({ ...prev, role: "" }));
                if (errors.stations) setErrors((prev) => ({ ...prev, stations: "" }));
              }}
            >
              <SelectTrigger id="user-role" className="h-9 text-xs">
                <SelectValue placeholder="Select Role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="DEALER_OWNER">Dealer / Owner</SelectItem>
                <SelectItem value="STATION_MANAGER">Station Manager</SelectItem>
                <SelectItem value="PUMP_OPERATOR">Pump Attendant / Operator</SelectItem>
              </SelectContent>
            </Select>
            {errors.role && (
              <p className="text-xs text-destructive font-medium">{errors.role}</p>
            )}
          </div>

          {/* Status */}
          <div className="space-y-1.5">
            <Label htmlFor="user-status" className="text-xs font-medium">
              Account Status
            </Label>
            <Select
              value={status}
              onValueChange={(val) => setStatus(val as "Active" | "Inactive")}
            >
              <SelectTrigger id="user-status" className="h-9 text-xs">
                <SelectValue placeholder="Select Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Station Assignment Section */}
        <div className="space-y-2 pt-2 border-t border-border/60">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-medium">
              Station Assignment(s) {role !== "DEALER_OWNER" && <span className="text-destructive">*</span>}
            </Label>
            {role !== "DEALER_OWNER" && stations.length > 1 && (
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={handleSelectAllStations}
                  className="text-primary hover:underline font-medium cursor-pointer"
                >
                  Select All
                </button>
                <span className="text-muted-foreground">·</span>
                <button
                  type="button"
                  onClick={handleClearStationSelection}
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  Clear
                </button>
              </div>
            )}
          </div>

          {role === "DEALER_OWNER" ? (
            <div className="rounded-md border border-purple-200/60 bg-purple-50/50 dark:bg-purple-950/20 dark:border-purple-900/50 p-3 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-purple-900 dark:text-purple-300">
                <Globe className="h-4 w-4 text-purple-600 dark:text-purple-400 shrink-0" />
                <span>Organization-Wide Access</span>
              </div>
              <p className="text-xs text-purple-700/80 dark:text-purple-400">
                Dealer / Owners automatically have executive oversight and management access across all fuel stations within this organization.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="max-h-48 overflow-y-auto rounded-md border border-border bg-muted/20 p-2 space-y-1 divide-y divide-border/40">
                {stations.length === 0 ? (
                  <p className="text-xs text-muted-foreground p-2 text-center">
                    No fuel stations found. Please configure a fuel station first.
                  </p>
                ) : (
                  stations.map((stn) => {
                    const isChecked = selectedStationIds.includes(stn.id);
                    return (
                      <div
                        key={stn.id}
                        className="flex items-center justify-between py-1.5 px-2 hover:bg-muted/40 rounded transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Checkbox
                            id={`stn-assign-${stn.id}`}
                            checked={isChecked}
                            onCheckedChange={() => handleStationToggle(stn.id)}
                          />
                          <Label
                            htmlFor={`stn-assign-${stn.id}`}
                            className="text-xs font-medium cursor-pointer text-foreground flex items-center gap-1.5 truncate"
                          >
                            <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                            <span className="truncate">{stn.name}</span>
                            <span className="text-xs text-muted-foreground font-mono">
                              ({stn.code})
                            </span>
                          </Label>
                        </div>
                        <span className="text-xs text-muted-foreground shrink-0 pl-2">
                          {stn.city}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              {errors.stations && (
                <p className="text-xs text-destructive font-medium">{errors.stations}</p>
              )}
              <p className="text-xs text-muted-foreground">
                {role === "STATION_MANAGER"
                  ? "Managers can be assigned to one or multiple stations for operational oversight."
                  : "Pump attendants must be assigned to their primary operating station(s)."}
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="pt-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isSubmitting}
            className="text-xs"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={isSubmitting}
            className="gap-1.5 text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-medium shadow-2xs"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>{isEditing ? "Update User" : "Create User"}</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}

export function UserFormDialog({
  open,
  onOpenChange,
  user,
  stations,
  onSubmit,
}: UserFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md sm:max-w-lg max-h-[90vh] overflow-y-auto">
        {open && (
          <UserFormFields
            key={user ? user.id : "new-user"}
            user={user}
            stations={stations}
            onClose={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
