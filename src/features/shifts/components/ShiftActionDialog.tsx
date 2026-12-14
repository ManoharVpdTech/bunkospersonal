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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Shift } from "@/types/shift";
import {
  Play,
  ArrowUpRight,
  Search,
  CheckCheck,
  Lock,
  XCircle,
  RotateCcw,
  Loader2,
  AlertTriangle,
} from "lucide-react";

export type ShiftActionType =
  | "START"
  | "SUBMIT"
  | "BEGIN_VERIFY"
  | "VERIFY"
  | "RETURN_REVISION"
  | "CLOSE"
  | "CANCEL";

interface ShiftActionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shift: Shift | null;
  actionType: ShiftActionType | null;
  onConfirm: (notes?: string) => Promise<void>;
  isProcessing: boolean;
}

interface ShiftActionFieldsProps {
  shift: Shift;
  actionType: ShiftActionType;
  onClose: () => void;
  onConfirm: (notes?: string) => Promise<void>;
  isProcessing: boolean;
}

function ShiftActionFields({
  shift,
  actionType,
  onClose,
  onConfirm,
  isProcessing,
}: ShiftActionFieldsProps) {
  const [notes, setNotes] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const getActionConfig = () => {
    switch (actionType) {
      case "START":
        return {
          title: "Start Operational Shift",
          description: `Activate ${shift.name} (${shift.shiftCode}) to begin forecourt dispensing duties.`,
          icon: Play,
          iconBg: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
          btnText: "Start Shift",
          btnVariant: "default" as const,
          requiresNotes: false,
          notesLabel: "Initial Shift Notes (Optional)",
          notice: "Starting this shift marks it as Live and prepares attendants for dispensing activities.",
        };

      case "SUBMIT":
        return {
          title: "Submit Shift for Verification",
          description: `Submit ${shift.name} (${shift.shiftCode}) to the Station Manager for review.`,
          icon: ArrowUpRight,
          iconBg: "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300",
          btnText: "Submit Shift",
          btnVariant: "default" as const,
          requiresNotes: false,
          notesLabel: "Handover Notes / Discrepancy Summary (Optional)",
          notice: "Once submitted, the shift will transition to Manager Verification queue.",
        };

      case "BEGIN_VERIFY":
        return {
          title: "Begin Shift Verification",
          description: `Start verification of submitted records for ${shift.shiftCode}.`,
          icon: Search,
          iconBg: "bg-purple-100 text-purple-800 dark:bg-purple-950/50 dark:text-purple-300",
          btnText: "Begin Verification",
          btnVariant: "default" as const,
          requiresNotes: false,
          notice: "Locks shift under manager audit before final approval.",
        };

      case "VERIFY":
        return {
          title: "Verify Shift Operations",
          description: `Verify operations and staff reconciliations for ${shift.shiftCode}.`,
          icon: CheckCheck,
          iconBg: "bg-teal-100 text-teal-800 dark:bg-teal-950/50 dark:text-teal-300",
          btnText: "Confirm Verification",
          btnVariant: "default" as const,
          requiresNotes: false,
          notesLabel: "Manager Verification Notes (Optional)",
          notice: "Verifying confirms that cash, payment slips, and operational handovers are reconciled.",
        };

      case "RETURN_REVISION":
        return {
          title: "Return Shift for Correction",
          description: `Return ${shift.shiftCode} back to Open status for staff revision.`,
          icon: RotateCcw,
          iconBg: "bg-orange-100 text-orange-800 dark:bg-orange-950/50 dark:text-orange-300",
          btnText: "Return for Revision",
          btnVariant: "default" as const,
          requiresNotes: true,
          notesLabel: "Reason for Revision (Required)",
          notice: "Please detail any discrepancies or missing logs so attendants can address them.",
        };

      case "CLOSE":
        return {
          title: "Close Operational Shift",
          description: `Formally close and seal ${shift.name} (${shift.shiftCode}).`,
          icon: Lock,
          iconBg: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200",
          btnText: "Close Shift",
          btnVariant: "default" as const,
          requiresNotes: false,
          notesLabel: "Final Closing Remarks (Optional)",
          notice: "Closing seals all shift records into historical archives.",
        };

      case "CANCEL":
        return {
          title: "Cancel Scheduled Shift",
          description: `Cancel scheduled shift ${shift.shiftCode}.`,
          icon: XCircle,
          iconBg: "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300",
          btnText: "Confirm Cancellation",
          btnVariant: "destructive" as const,
          requiresNotes: false,
          notesLabel: "Cancellation Reason (Optional)",
          notice: "Cancelled shifts cannot be restarted. Only unstarted scheduled shifts can be cancelled.",
        };
    }
  };

  const config = getActionConfig();
  const Icon = config.icon;

  const handleConfirm = async () => {
    if (config.requiresNotes && !notes.trim()) {
      setError("Please provide a reason to continue.");
      return;
    }
    setError(null);
    await onConfirm(notes.trim() || undefined);
  };

  return (
    <>
      <DialogHeader className="space-y-2">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${config.iconBg}`}
          >
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <DialogTitle className="text-base font-semibold text-foreground">
              {config.title}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {config.description}
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <div className="space-y-3.5 py-2 text-xs">
        {config.notice && (
          <div className="rounded-md border border-border bg-muted/40 p-3 space-y-1 text-muted-foreground">
            <div className="flex items-center gap-1.5 font-semibold text-foreground text-xs">
              <AlertTriangle className="h-3.5 w-3.5 text-primary" />
              <span>Operational Notice</span>
            </div>
            <p className="text-xs leading-relaxed">{config.notice}</p>
          </div>
        )}

        {config.notesLabel && (
          <div className="space-y-1.5">
            <Label htmlFor="action-notes" className="text-xs font-medium">
              {config.notesLabel}
            </Label>
            <Textarea
              id="action-notes"
              placeholder="Enter remarks or instructions..."
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                if (error) setError(null);
              }}
              rows={3}
              className="text-xs resize-none"
            />
            {error && <p className="text-xs text-destructive font-medium">{error}</p>}
          </div>
        )}
      </div>

      <DialogFooter className="pt-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onClose}
          disabled={isProcessing}
          className="text-xs"
        >
          Cancel
        </Button>

        <Button
          type="button"
          variant={config.btnVariant}
          size="sm"
          onClick={handleConfirm}
          disabled={isProcessing}
          className="gap-1.5 text-xs font-medium shadow-2xs"
        >
          {isProcessing ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Processing...</span>
            </>
          ) : (
            <>
              <Icon className="h-3.5 w-3.5" />
              <span>{config.btnText}</span>
            </>
          )}
        </Button>
      </DialogFooter>
    </>
  );
}

export function ShiftActionDialog({
  open,
  onOpenChange,
  shift,
  actionType,
  onConfirm,
  isProcessing,
}: ShiftActionDialogProps) {
  if (!shift || !actionType) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        {open && (
          <ShiftActionFields
            key={`${shift.id}-${actionType}`}
            shift={shift}
            actionType={actionType}
            onClose={() => onOpenChange(false)}
            onConfirm={onConfirm}
            isProcessing={isProcessing}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
