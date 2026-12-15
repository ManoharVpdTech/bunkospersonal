"use client";

import * as React from "react";
import { useShifts } from "../hooks/useShifts";
import { useAttendantShiftHistory } from "../hooks/useAttendantShiftHistory";
import { AttendantShiftHistorySelector } from "../components/AttendantShiftHistorySelector";
import { useMeterReadings } from "@/features/meter-readings/hooks/useMeterReadings";
import { useSales } from "@/features/sales/hooks/useSales";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status/StatusBadge";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Clock,
  ClipboardCheck,
  Gauge,
  IndianRupee,
  ShieldAlert,
  Send,
  XCircle,
  CircleDot,
} from "lucide-react";
import { ROUTES } from "@/lib/constants/routes";
import Link from "next/link";

type ChecklistItemStatus = "complete" | "pending" | "warning" | "unavailable";

interface ChecklistItem {
  label: string;
  detail: string;
  status: ChecklistItemStatus;
  href: string;
  icon: React.ElementType;
}

export function AttendantShiftSubmissionView() {
  const {
    activeShift,
    historicalShifts,
    selectedShift,
    selectedShiftId,
    setSelectedShiftId,
    isHistorical,
    isLoading: historyLoading,
  } = useAttendantShiftHistory();

  const {
    submitShift,
    canSubmitShift,
    getStationName,
    isMutating,
    error: shiftsError,
  } = useShifts();

  const { readings, isLoading: readingsLoading } = useMeterReadings();
  const { allReconciliations, isLoading: salesLoading } = useSales();

  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [submitNotes, setSubmitNotes] = React.useState("");
  const [saveSuccess, setSaveSuccess] = React.useState(false);
  const [localError, setLocalError] = React.useState<string | null>(null);
  const [localSubmitted, setLocalSubmitted] = React.useState(false);

  const isLoading = historyLoading || readingsLoading || salesLoading;
  const currentShift = selectedShift || activeShift;

  // Shift readings for checklist
  const shiftOpeningReadings = React.useMemo(() => {
    if (!currentShift) return [];
    return readings.filter((r) => r.shiftId === currentShift.id && r.readingType === "OPENING");
  }, [readings, currentShift]);

  const shiftClosingReadings = React.useMemo(() => {
    if (!currentShift) return [];
    return readings.filter((r) => r.shiftId === currentShift.id && r.readingType === "CLOSING");
  }, [readings, currentShift]);

  const shiftReconciliation = React.useMemo(() => {
    if (!currentShift) return null;
    return allReconciliations.find((r) => r.shiftId === currentShift.id) || null;
  }, [allReconciliations, currentShift]);

  // Readiness checklist derived from real data
  const checklist = React.useMemo<ChecklistItem[]>(() => {
    if (!currentShift) return [];

    const items: ChecklistItem[] = [];

    // 1. Opening readings
    const openingSubmitted = shiftOpeningReadings.filter(
      (r) => r.status === "Submitted" || r.status === "Under Verification" || r.status === "Verified"
    ).length;
    const openingTotal = shiftOpeningReadings.length;
    const openingDraft = shiftOpeningReadings.filter((r) => r.status === "Draft").length;

    if (openingTotal === 0) {
      items.push({
        label: "Opening Meter Readings",
        detail: "No readings recorded",
        status: "pending",
        href: ROUTES.ATTENDANT.METER_READINGS,
        icon: Gauge,
      });
    } else if (openingDraft > 0) {
      items.push({
        label: "Opening Meter Readings",
        detail: `${openingSubmitted} / ${openingTotal} submitted (${openingDraft} draft)`,
        status: "warning",
        href: ROUTES.ATTENDANT.METER_READINGS,
        icon: Gauge,
      });
    } else {
      items.push({
        label: "Opening Meter Readings",
        detail: `${openingTotal} readings submitted`,
        status: "complete",
        href: ROUTES.ATTENDANT.METER_READINGS,
        icon: Gauge,
      });
    }

    // 2. Sales & Payment
    if (!shiftReconciliation) {
      items.push({
        label: "Sales & Payment",
        detail: "No collections recorded",
        status: "pending",
        href: ROUTES.ATTENDANT.SALES,
        icon: IndianRupee,
      });
    } else if (shiftReconciliation.status === "Draft") {
      items.push({
        label: "Sales & Payment",
        detail: "Draft — not yet submitted",
        status: "warning",
        href: ROUTES.ATTENDANT.SALES,
        icon: IndianRupee,
      });
    } else if (shiftReconciliation.status === "Returned") {
      items.push({
        label: "Sales & Payment",
        detail: "Returned for correction",
        status: "warning",
        href: ROUTES.ATTENDANT.SALES,
        icon: IndianRupee,
      });
    } else {
      items.push({
        label: "Sales & Payment",
        detail: `${shiftReconciliation.status}`,
        status: "complete",
        href: ROUTES.ATTENDANT.SALES,
        icon: IndianRupee,
      });
    }

    // 4. Closing readings
    const closingSubmitted = shiftClosingReadings.filter(
      (r) => r.status === "Submitted" || r.status === "Under Verification" || r.status === "Verified"
    ).length;
    const closingTotal = shiftClosingReadings.length;
    const closingDraft = shiftClosingReadings.filter((r) => r.status === "Draft").length;

    if (closingTotal === 0) {
      items.push({
        label: "Closing Meter Readings",
        detail: "No readings recorded",
        status: "pending",
        href: ROUTES.ATTENDANT.METER_READINGS + "/closing",
        icon: Gauge,
      });
    } else if (closingDraft > 0) {
      items.push({
        label: "Closing Meter Readings",
        detail: `${closingSubmitted} / ${closingTotal} submitted (${closingDraft} draft)`,
        status: "warning",
        href: ROUTES.ATTENDANT.METER_READINGS + "/closing",
        icon: Gauge,
      });
    } else {
      items.push({
        label: "Closing Meter Readings",
        detail: `${closingTotal} readings submitted`,
        status: "complete",
        href: ROUTES.ATTENDANT.METER_READINGS + "/closing",
        icon: Gauge,
      });
    }

    return items;
  }, [currentShift, shiftOpeningReadings, shiftClosingReadings, shiftReconciliation]);

  const allComplete = checklist.every((c) => c.status === "complete");
  const hasWarnings = checklist.some((c) => c.status === "warning" || c.status === "pending");

  const handleSubmit = async () => {
    if (!currentShift || isHistorical) return;
    setLocalError(null);
    try {
      await submitShift(currentShift.id, submitNotes.trim() || undefined);
      setConfirmOpen(false);
      setSubmitNotes("");
      setLocalSubmitted(true);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 5000);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to submit shift.";
      setLocalError(msg);
      setConfirmOpen(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4 max-w-lg mx-auto animate-pulse">
        <div className="h-40 bg-card rounded-lg border border-border"></div>
        <div className="h-64 bg-card rounded-lg border border-border"></div>
      </div>
    );
  }

  if (!currentShift) {
    return (
      <div className="max-w-lg mx-auto pb-20 space-y-4">
        {(activeShift || historicalShifts.length > 0) && (
          <AttendantShiftHistorySelector
            activeShift={activeShift}
            historicalShifts={historicalShifts}
            selectedShiftId={selectedShiftId}
            onSelectShift={setSelectedShiftId}
            isHistorical={isHistorical}
          />
        )}
        <Card className="border-border shadow-sm">
          <CardHeader className="text-center pb-2">
            <AlertCircle className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
            <CardTitle>No Shift Selected</CardTitle>
            <CardDescription>
              You do not have an active shift. Select a historical shift above to inspect past submission records.
            </CardDescription>
          </CardHeader>
          <CardFooter className="flex justify-center pt-4">
            <Button variant="outline" asChild>
              <Link href={ROUTES.ATTENDANT.SHIFTS}>Back to My Shift</Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  if (currentShift.status === "Scheduled") {
    return (
      <div className="max-w-lg mx-auto pb-20 space-y-4">
        <AttendantShiftHistorySelector
          activeShift={activeShift}
          historicalShifts={historicalShifts}
          selectedShiftId={selectedShiftId}
          onSelectShift={setSelectedShiftId}
          isHistorical={isHistorical}
        />
        <Card className="border-border shadow-sm">
          <CardHeader className="text-center pb-2">
            <Clock className="h-10 w-10 text-amber-500 mx-auto mb-2" />
            <CardTitle>Shift Not Started</CardTitle>
            <CardDescription>
              Your shift is scheduled to begin at {currentShift.startTime}. Submission will be available after completing your shift operations.
            </CardDescription>
          </CardHeader>
          <CardFooter className="flex justify-center pt-4">
            <Button variant="outline" asChild>
              <Link href={ROUTES.ATTENDANT.SHIFTS}>Back to My Shift</Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  const isAlreadySubmitted =
    localSubmitted ||
    isHistorical ||
    currentShift.status === "Submitted" ||
    currentShift.status === "Under Verification" ||
    currentShift.status === "Verified" ||
    currentShift.status === "Closed";

  const statusMessages: Record<string, { title: string; description: string }> = {
    Submitted: {
      title: "Shift Submitted",
      description: "Your shift has been submitted and is awaiting Manager verification.",
    },
    "Under Verification": {
      title: "Under Verification",
      description: "Your shift is currently being verified by the Station Manager.",
    },
    Verified: {
      title: "Shift Verified",
      description: "Your shift has been verified by the Station Manager.",
    },
    Closed: {
      title: "Shift Closed",
      description: "Your shift is closed. No further actions are required.",
    },
  };

  const statusMsg = statusMessages[currentShift.status];

  // Check for returned-for-revision state (returned shifts go back to "Open" with notes)
  const isReturnedForRevision =
    !isHistorical &&
    currentShift.status === "Open" &&
    currentShift.notes?.includes("Revision requested:");

  const returnReason = isReturnedForRevision
    ? currentShift.notes
        ?.split("|")
        .map((s) => s.trim())
        .find((s) => s.startsWith("Revision requested:"))
        ?.replace("Revision requested:", "")
        .trim()
    : null;

  const statusIconMap: Record<ChecklistItemStatus, React.ReactNode> = {
    complete: <CheckCircle2 className="h-5 w-5 text-emerald-600" />,
    pending: <CircleDot className="h-5 w-5 text-muted-foreground" />,
    warning: <AlertCircle className="h-5 w-5 text-amber-500" />,
    unavailable: <XCircle className="h-5 w-5 text-muted-foreground" />,
  };

  return (
    <div className="space-y-6 max-w-lg mx-auto pb-24">
      {/* Shift Selector */}
      <AttendantShiftHistorySelector
        activeShift={activeShift}
        historicalShifts={historicalShifts}
        selectedShiftId={selectedShiftId}
        onSelectShift={setSelectedShiftId}
        isHistorical={isHistorical}
      />

      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <Button variant="ghost" size="icon" asChild className="h-8 w-8 shrink-0">
          <Link href={ROUTES.ATTENDANT.SHIFTS}>
            <ChevronLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-xl font-semibold tracking-tight">Shift Submission</h1>
          <p className="text-xs text-muted-foreground">
            {currentShift.name} ({currentShift.shiftCode}) • {currentShift.shiftDate}
          </p>
        </div>
      </div>

      {(shiftsError || localError) && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{shiftsError || localError}</AlertDescription>
        </Alert>
      )}

      {saveSuccess && (
        <Alert className="bg-emerald-50 text-emerald-900 border-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <AlertTitle>Shift Submitted</AlertTitle>
          <AlertDescription>
            Your shift has been submitted for Manager verification.
          </AlertDescription>
        </Alert>
      )}

      {isReturnedForRevision && (
        <Alert variant="destructive">
          <ShieldAlert className="h-4 w-4" />
          <AlertTitle>Returned for Revision</AlertTitle>
          <AlertDescription className="text-xs mt-1">
            {returnReason || "The Manager has returned this shift for corrections. Please review and resubmit."}
          </AlertDescription>
        </Alert>
      )}

      {isAlreadySubmitted && statusMsg && (
        <Alert className="bg-blue-50 text-blue-900 border-blue-200">
          <CheckCircle2 className="h-4 w-4 text-blue-600" />
          <AlertTitle>{statusMsg.title}</AlertTitle>
          <AlertDescription>{statusMsg.description}</AlertDescription>
        </Alert>
      )}

      {/* Shift Context Card */}
      <Card className="border-border shadow-sm">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold">Shift Details</h3>
            {/* @ts-expect-error StatusBadge accepts BunkOSStatus */}
            <StatusBadge status={currentShift.status} size="sm" />
          </div>
          <div className="grid grid-cols-2 gap-y-2 text-xs">
            <div>
              <p className="text-muted-foreground">Station</p>
              <p className="font-medium">{getStationName(currentShift.stationId)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Date</p>
              <p className="font-medium">{currentShift.shiftDate}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Scheduled Time</p>
              <p className="font-medium">
                {currentShift.startTime} — {currentShift.endTime}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Started At</p>
              <p className="font-medium">
                {currentShift.startedAt
                  ? new Date(currentShift.startedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
                  : "—"}
              </p>
            </div>
            {currentShift.submittedAt && (
              <div>
                <p className="text-muted-foreground">Submitted At</p>
                <p className="font-medium">
                  {new Date(currentShift.submittedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
            )}
            {currentShift.verifiedAt && (
              <div>
                <p className="text-muted-foreground">Verified At</p>
                <p className="font-medium">
                  {new Date(currentShift.verifiedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Readiness Checklist */}
      <Card className="border-border shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-primary" />
            Submission Readiness
          </CardTitle>
          <CardDescription className="text-xs">
            {isAlreadySubmitted
              ? "All operational steps for this shift."
              : allComplete
              ? "All operational steps are complete. Ready to submit."
              : "Complete all steps before submitting your shift."}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 pt-0 space-y-2">
          {checklist.map((item) => {
            return (
              <div
                key={item.label}
                className="flex items-center gap-3 rounded-lg border p-3 bg-card hover:bg-muted/30 transition-colors"
              >
                {statusIconMap[item.status]}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{item.label}</p>
                  <p className="text-xs text-muted-foreground truncate">{item.detail}</p>
                </div>
                {!isAlreadySubmitted && (
                  <Button variant="ghost" size="icon" asChild className="h-7 w-7 shrink-0">
                    <Link href={item.href}>
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </Button>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Submit Action — only for Open shifts that are not historical */}
      {!isAlreadySubmitted && !isHistorical && currentShift.status === "Open" && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-card border-t shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-10 flex flex-col gap-2 sm:relative sm:bg-transparent sm:border-0 sm:shadow-none sm:p-0">
          {hasWarnings && (
            <p className="text-xs text-amber-600 text-center">
              Some operational steps have pending items. You may still submit if your station allows it.
            </p>
          )}
          <Button
            className="w-full"
            size="lg"
            onClick={() => setConfirmOpen(true)}
            disabled={isMutating || !canSubmitShift(currentShift)}
          >
            {isMutating ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Send className="mr-2 h-4 w-4" />
            )}
            Submit Shift for Verification
          </Button>
        </div>
      )}

      {/* Post-submission navigation */}
      {isAlreadySubmitted && (
        <div className="pt-4 flex justify-center">
          <Button variant="outline" asChild>
            <Link href={ROUTES.ATTENDANT.SHIFTS}>Return to My Shift</Link>
          </Button>
        </div>
      )}

      {/* Confirmation Dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Send className="h-5 w-5 text-primary" />
              Submit Shift
            </DialogTitle>
            <DialogDescription className="text-xs">
              This will submit your shift to the Station Manager for verification. Editing may be restricted after submission.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="submit-notes" className="text-xs font-semibold">
                Submission Notes (Optional)
              </Label>
              <Textarea
                id="submit-notes"
                placeholder="Any remarks for the Station Manager..."
                value={submitNotes}
                onChange={(e) => setSubmitNotes(e.target.value)}
                rows={2}
                className="text-xs"
              />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setConfirmOpen(false)}
              disabled={isMutating}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isMutating}
              className="text-xs gap-1.5"
            >
              {isMutating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              Confirm Submission
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
