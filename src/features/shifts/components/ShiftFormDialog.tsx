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
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Shift, ShiftFormData } from "@/types/shift";
import { FuelStation } from "@/types/station";
import { ManagedUser } from "@/types/user";
import { AlertCircle, Check, Clock, Loader2, User } from "lucide-react";

interface ShiftFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shift: Shift | null;
  stations: FuelStation[];
  users: ManagedUser[];
  currentUserId?: string;
  onSubmit: (data: ShiftFormData) => Promise<void>;
}

interface ShiftFormFieldsProps {
  shift: Shift | null;
  stations: FuelStation[];
  users: ManagedUser[];
  currentUserId?: string;
  onClose: () => void;
  onSubmit: (data: ShiftFormData) => Promise<void>;
}

function ShiftFormFields({
  shift,
  stations,
  users,
  currentUserId,
  onClose,
  onSubmit,
}: ShiftFormFieldsProps) {
  const isEditing = Boolean(shift);

  const defaultStationId = shift
    ? shift.stationId
    : stations[0]?.id || "";

  const [stationId, setStationId] = React.useState<string>(defaultStationId);
  const [name, setName] = React.useState<string>(shift ? shift.name : "Morning Forecourt Shift");
  const [shiftDate, setShiftDate] = React.useState<string>(
    shift ? shift.shiftDate : new Date().toISOString().split("T")[0]
  );
  const [startTime, setStartTime] = React.useState<string>(shift ? shift.startTime : "06:00");
  const [endTime, setEndTime] = React.useState<string>(shift ? shift.endTime : "14:00");

  // Station managers list
  const availableManagers = React.useMemo(() => {
    return users.filter(
      (u) =>
        u.role === "STATION_MANAGER" &&
        u.status === "Active" &&
        (u.stationIds.length === 0 || u.stationIds.includes(stationId))
    );
  }, [users, stationId]);

  // Pump attendants list for the selected station
  const availableAttendants = React.useMemo(() => {
    return users.filter(
      (u) =>
        u.role === "PUMP_OPERATOR" &&
        u.status === "Active" &&
        (u.stationIds.length === 0 || u.stationIds.includes(stationId))
    );
  }, [users, stationId]);

  const defaultManagerId = shift
    ? shift.managerId
    : (currentUserId && availableManagers.some((m) => m.id === currentUserId)
        ? currentUserId
        : availableManagers[0]?.id || "");

  const [managerId, setManagerId] = React.useState<string>(defaultManagerId);
  const [selectedAttendantIds, setSelectedAttendantIds] = React.useState<string[]>(
    shift ? shift.attendantIds : (availableAttendants[0]?.id ? [availableAttendants[0].id] : [])
  );
  const [notes, setNotes] = React.useState<string>(shift?.notes || "");

  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};

    if (!stationId) nextErrors.stationId = "Fuel station is required.";
    if (!name.trim()) nextErrors.name = "Shift name is required.";
    if (!shiftDate) nextErrors.shiftDate = "Shift date is required.";
    if (!startTime) nextErrors.startTime = "Start time is required.";
    if (!endTime) nextErrors.endTime = "End time is required.";
    if (!managerId) nextErrors.managerId = "Station Manager is required.";
    if (selectedAttendantIds.length === 0) {
      nextErrors.attendants = "Select at least one pump attendant for duty.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleAttendantToggle = (id: string) => {
    setSelectedAttendantIds((prev) =>
      prev.includes(id) ? prev.filter((aId) => aId !== id) : [...prev, id]
    );
    if (errors.attendants) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy.attendants;
        return copy;
      });
    }
  };

  const handleSelectAllAttendants = () => {
    setSelectedAttendantIds(availableAttendants.map((a) => a.id));
    if (errors.attendants) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy.attendants;
        return copy;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await onSubmit({
        stationId,
        name: name.trim(),
        shiftDate,
        startTime,
        endTime,
        managerId,
        attendantIds: selectedAttendantIds,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save shift.";
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-lg">
          <Clock className="h-5 w-5 text-primary" />
          <span>{isEditing ? "Edit Shift Schedule" : "Create Operational Shift"}</span>
        </DialogTitle>
        <DialogDescription className="text-xs">
          Schedule or configure a station operational duty shift with assigned manager and attendants.
        </DialogDescription>
      </DialogHeader>

      {submitError && (
        <Alert variant="destructive" className="py-2.5 px-3">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-xs font-medium">{submitError}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 pt-1">
        {/* Station Selection */}
        <div className="space-y-1.5">
          <Label htmlFor="shift-station" className="text-xs font-medium">
            Fuel Station <span className="text-destructive">*</span>
          </Label>
          <Select
            value={stationId}
            onValueChange={(val) => {
              setStationId(val);
              if (errors.stationId) setErrors((prev) => ({ ...prev, stationId: "" }));
            }}
          >
            <SelectTrigger id="shift-station" className="h-9 text-xs">
              <SelectValue placeholder="Select Station" />
            </SelectTrigger>
            <SelectContent>
              {stations.map((stn) => (
                <SelectItem key={stn.id} value={stn.id}>
                  {stn.name} ({stn.code}) - {stn.city}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.stationId && (
            <p className="text-xs text-destructive font-medium">{errors.stationId}</p>
          )}
        </div>

        {/* Shift Name */}
        <div className="space-y-1.5">
          <Label htmlFor="shift-name" className="text-xs font-medium">
            Shift Title / Name <span className="text-destructive">*</span>
          </Label>
          <Input
            id="shift-name"
            placeholder="e.g. Morning Forecourt Shift"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
            }}
            className="h-9 text-sm"
          />
          {errors.name && (
            <p className="text-xs text-destructive font-medium">{errors.name}</p>
          )}
        </div>

        {/* Date & Timings */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="shift-date" className="text-xs font-medium">
              Shift Date <span className="text-destructive">*</span>
            </Label>
            <Input
              id="shift-date"
              type="date"
              value={shiftDate}
              onChange={(e) => setShiftDate(e.target.value)}
              className="h-9 text-xs"
            />
            {errors.shiftDate && (
              <p className="text-xs text-destructive font-medium">{errors.shiftDate}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="start-time" className="text-xs font-medium">
              Start Time <span className="text-destructive">*</span>
            </Label>
            <Input
              id="start-time"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="h-9 text-xs"
            />
            {errors.startTime && (
              <p className="text-xs text-destructive font-medium">{errors.startTime}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="end-time" className="text-xs font-medium">
              End Time <span className="text-destructive">*</span>
            </Label>
            <Input
              id="end-time"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="h-9 text-xs"
            />
            {errors.endTime && (
              <p className="text-xs text-destructive font-medium">{errors.endTime}</p>
            )}
          </div>
        </div>

        {/* Station Manager Assignment */}
        <div className="space-y-1.5">
          <Label htmlFor="shift-manager" className="text-xs font-medium">
            Supervising Station Manager <span className="text-destructive">*</span>
          </Label>
          <Select
            value={managerId}
            onValueChange={(val) => {
              setManagerId(val);
              if (errors.managerId) setErrors((prev) => ({ ...prev, managerId: "" }));
            }}
          >
            <SelectTrigger id="shift-manager" className="h-9 text-xs">
              <SelectValue placeholder="Select Manager" />
            </SelectTrigger>
            <SelectContent>
              {availableManagers.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.name} ({m.phone})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.managerId && (
            <p className="text-xs text-destructive font-medium">{errors.managerId}</p>
          )}
        </div>

        {/* Assigned Pump Attendants */}
        <div className="space-y-2 pt-2 border-t border-border/60">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-medium">
              Assigned Pump Attendants <span className="text-destructive">*</span>
            </Label>
            {availableAttendants.length > 1 && (
              <button
                type="button"
                onClick={handleSelectAllAttendants}
                className="text-xs text-primary hover:underline font-medium cursor-pointer"
              >
                Select All
              </button>
            )}
          </div>

          <div className="max-h-36 overflow-y-auto rounded-md border border-border bg-muted/20 p-2 space-y-1 divide-y divide-border/40">
            {availableAttendants.length === 0 ? (
              <p className="text-xs text-muted-foreground p-2 text-center">
                No active pump attendants assigned to this fuel station.
              </p>
            ) : (
              availableAttendants.map((att) => {
                const isChecked = selectedAttendantIds.includes(att.id);
                return (
                  <div
                    key={att.id}
                    className="flex items-center justify-between py-1.5 px-2 hover:bg-muted/40 rounded transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <Checkbox
                        id={`att-chk-${att.id}`}
                        checked={isChecked}
                        onCheckedChange={() => handleAttendantToggle(att.id)}
                      />
                      <Label
                        htmlFor={`att-chk-${att.id}`}
                        className="text-xs font-medium cursor-pointer text-foreground flex items-center gap-1.5"
                      >
                        <User className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>{att.name}</span>
                      </Label>
                    </div>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {att.phone}
                    </span>
                  </div>
                );
              })
            )}
          </div>
          {errors.attendants && (
            <p className="text-xs text-destructive font-medium">{errors.attendants}</p>
          )}
        </div>

        {/* Shift Notes */}
        <div className="space-y-1.5 pt-1">
          <Label htmlFor="shift-notes" className="text-xs font-medium">
            Operational Remarks (Optional)
          </Label>
          <Textarea
            id="shift-notes"
            placeholder="Special forecourt instructions, expected tanker decantations, or fuel dip notes..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="text-xs resize-none"
          />
        </div>

        <DialogFooter className="pt-2">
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
                <span>{isEditing ? "Update Shift" : "Schedule Shift"}</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}

export function ShiftFormDialog({
  open,
  onOpenChange,
  shift,
  stations,
  users,
  currentUserId,
  onSubmit,
}: ShiftFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md sm:max-w-lg max-h-[90vh] overflow-y-auto">
        {open && (
          <ShiftFormFields
            key={shift ? shift.id : "new-shift"}
            shift={shift}
            stations={stations}
            users={users}
            currentUserId={currentUserId}
            onClose={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
