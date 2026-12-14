"use client";

import * as React from "react";
import { usePumpAttendantVerificationStatus } from "../hooks/usePumpAttendantVerificationStatus";
import { VerificationStepper } from "./VerificationStepper";
import { VerificationStatusCard } from "./VerificationStatusCard";
import { ReturnedCorrectionPanel } from "./ReturnedCorrectionPanel";
import { VerificationSubmissionSummary } from "./VerificationSubmissionSummary";
import { VerificationHistoryList } from "./VerificationHistoryList";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ShiftStatusBadge } from "@/features/shifts/components/ShiftStatusBadge";
import { EmptyState } from "@/components/common/EmptyState";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import {
  RotateCw,
  Clock,
  MapPin,
  Calendar,
  AlertTriangle,
  FileCheck2,
  CheckCircle2,
  ChevronLeft,
  UserCheck,
  History,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ROUTES } from "@/lib/constants/routes";
import { format } from "date-fns";

export function PumpAttendantVerificationStatusView() {
  const router = useRouter();
  const {
    activeShift,
    verificationShifts,
    setSelectedShiftId,
    verificationStage,
    isReturned,
    returnReason,
    managerName,
    submissionSummary,
    getStationName,
    isLoading,
    error,
    refetch,
  } = usePumpAttendantVerificationStatus();

  const [isRefreshing, setIsRefreshing] = React.useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refetch();
    setIsRefreshing(false);
  };

  // 1. Loading Skeleton State
  if (isLoading && !activeShift) {
    return (
      <div className="space-y-6 pb-16">
        <PageHeader
          title="Verification Status"
          description="Check whether your manager approved your shift or asked for changes"
        />
        <div className="px-4 sm:px-6 max-w-5xl mx-auto space-y-4">
          <Skeleton className="h-16 w-full rounded-lg" />
          <Skeleton className="h-36 w-full rounded-lg" />
          <Skeleton className="h-44 w-full rounded-lg" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Skeleton className="h-28 w-full rounded-lg" />
            <Skeleton className="h-28 w-full rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  // 2. Error State with Retry
  if (error && !activeShift) {
    return (
      <div className="space-y-6 pb-16">
        <PageHeader
          title="Verification Status"
          description="Check whether your manager approved your shift or asked for changes"
        />
        <div className="px-4 sm:px-6 max-w-lg mx-auto pt-6">
          <Alert variant="destructive" className="border-destructive/30">
            <AlertTriangle className="h-5 w-5" />
            <AlertTitle>Unable to load verification status</AlertTitle>
            <AlertDescription className="mt-1 text-xs">{error}</AlertDescription>
          </Alert>
          <div className="mt-4 flex justify-center">
            <Button variant="outline" size="sm" onClick={handleRefresh}>
              <RotateCw className="mr-2 h-4 w-4" />
              Try again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // 3. No Active Submission AND no historical verification shifts — truly empty
  if (!activeShift && verificationShifts.length === 0) {
    return (
      <div className="space-y-6 pb-16">
        <PageHeader
          title="Verification Status"
          description="Check whether your manager approved your shift or asked for changes"
          actions={
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="text-xs"
            >
              <RotateCw className={`mr-2 h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          }
        />
        <div className="px-4 sm:px-6 max-w-xl mx-auto pt-8">
          <EmptyState
            icon={FileCheck2}
            title="No shift awaiting verification"
            description="Submit your current shift to see its verification status here."
            actionLabel="View My Shift"
            onAction={() => router.push(ROUTES.ATTENDANT.SHIFTS)}
          />
        </div>
      </div>
    );
  }

  // 4. No activeShift but verificationShifts exist — show history list so user can select one
  if (!activeShift && verificationShifts.length > 0) {
    return (
      <div className="space-y-6 pb-16">
        <PageHeader
          title="Verification Status"
          description="Check whether your manager approved your shift or asked for changes"
          actions={
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="text-xs h-8"
              >
                <RotateCw className={`mr-1.5 h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
                Refresh
              </Button>
              <Button variant="ghost" size="sm" asChild className="text-xs h-8">
                <Link href={ROUTES.ATTENDANT.SHIFTS}>
                  <ChevronLeft className="mr-1 h-3.5 w-3.5" />
                  My Shift
                </Link>
              </Button>
            </div>
          }
        />

        <div className="px-4 sm:px-6 max-w-5xl mx-auto space-y-5">
          <Alert className="border-border bg-muted/40 py-2.5 text-foreground">
            <History className="h-4 w-4 text-muted-foreground" />
            <AlertTitle className="text-xs font-semibold">No Currently Active Submission</AlertTitle>
            <AlertDescription className="text-xs text-muted-foreground mt-0.5">
              You don&apos;t have a shift currently awaiting verification. Select a past shift below to review its verification details.
            </AlertDescription>
          </Alert>

          <VerificationHistoryList
            shifts={verificationShifts}
            currentShiftId={null}
            onSelectShift={(id) => setSelectedShiftId(id)}
            getStationName={getStationName}
          />
        </div>
      </div>
    );
  }

  // 5. activeShift exists — render full verification status view
  const stationName = getStationName(activeShift!.stationId);
  const shift = activeShift!;
  const formattedShiftDate = format(new Date(shift.shiftDate), "EEEE, MMM dd, yyyy");

  return (
    <div className="space-y-6 pb-20 select-none">
      {/* Page Header */}
      <PageHeader
        title="Verification Status"
        description="Check whether your manager approved your shift or asked for changes"
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="text-xs h-8"
            >
              <RotateCw className={`mr-1.5 h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button variant="ghost" size="sm" asChild className="text-xs h-8">
              <Link href={ROUTES.ATTENDANT.SHIFTS}>
                <ChevronLeft className="mr-1 h-3.5 w-3.5" />
                My Shift
              </Link>
            </Button>
          </div>
        }
      />

      <div className="px-4 sm:px-6 max-w-5xl mx-auto space-y-5">
        {/* Verification Status Banner / Success notification when Verified */}
        {verificationStage === "VERIFIED" && (
          <Alert className="border-status-active-border bg-status-active-bg/60 text-foreground">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <AlertTitle className="text-sm font-semibold text-emerald-900 dark:text-emerald-300">
              Shift Verified Successfully
            </AlertTitle>
            <AlertDescription className="text-xs text-muted-foreground mt-0.5">
              Your shift has been verified by Station Manager <strong>{managerName}</strong>. No further
              action is required.
            </AlertDescription>
          </Alert>
        )}

        {/* Current Shift Context Card */}
        <Card className="border-border bg-card">
          <CardContent className="p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/70">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base sm:text-lg font-semibold tracking-tight text-foreground">
                    {shift.name}
                  </h2>
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-muted text-foreground border border-border">
                    {shift.shiftCode}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5 flex-wrap">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span className="font-medium text-foreground">{stationName}</span>
                  <span>•</span>
                  <Calendar className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span>{formattedShiftDate}</span>
                </p>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-center">
                <ShiftStatusBadge status={shift.status} />
              </div>
            </div>

            {/* Operational Timing & Verifier Details Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="text-muted-foreground uppercase text-xs tracking-wider font-semibold block mb-0.5">
                  Scheduled Window
                </span>
                <span className="font-semibold text-foreground flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  {shift.startTime} — {shift.endTime}
                </span>
              </div>

              <div>
                <span className="text-muted-foreground uppercase text-xs tracking-wider font-semibold block mb-0.5">
                  Started At
                </span>
                <span className="font-mono text-foreground">
                  {shift.startedAt
                    ? format(new Date(shift.startedAt), "HH:mm:ss")
                    : "—"}
                </span>
              </div>

              <div>
                <span className="text-muted-foreground uppercase text-xs tracking-wider font-semibold block mb-0.5">
                  Submitted At
                </span>
                <span className="font-mono text-foreground">
                  {shift.submittedAt
                    ? format(new Date(shift.submittedAt), "dd MMM, HH:mm")
                    : "—"}
                </span>
              </div>

              <div>
                <span className="text-muted-foreground uppercase text-xs tracking-wider font-semibold block mb-0.5">
                  Station Manager
                </span>
                <span className="font-medium text-foreground flex items-center gap-1 truncate">
                  <UserCheck className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="truncate">{managerName}</span>
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Verification Status Card */}
        <VerificationStatusCard
          stage={verificationStage}
          submittedAt={shift.submittedAt}
          verifiedAt={shift.verifiedAt}
          managerName={managerName}
        />

        {/* Workflow Stepper */}
        <VerificationStepper stage={verificationStage} />

        {/* Returned for Correction Panel */}
        {isReturned && returnReason && (
          <ReturnedCorrectionPanel
            reason={returnReason}
            returnedAt={shift.updatedAt}
            managerName={managerName}
          />
        )}

        {/* Submission Records Summary */}
        <VerificationSubmissionSummary items={submissionSummary} />

        {/* Recent Verification History */}
        {verificationShifts.length > 1 && (
          <VerificationHistoryList
            shifts={verificationShifts}
            currentShiftId={shift.id}
            onSelectShift={(id) => setSelectedShiftId(id)}
            getStationName={getStationName}
          />
        )}
      </div>
    </div>
  );
}
