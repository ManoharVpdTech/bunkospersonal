import * as React from "react";
import { Clock, Play, FileCheck, CheckCircle2, Calendar } from "lucide-react";
import { MetricCard } from "@/components/common/MetricCard";
import { Skeleton } from "@/components/ui/skeleton";
import { ShiftSummaryMetrics } from "@/types/shift";
import { UserRole } from "@/types/common";

interface ShiftSummaryCardsProps {
  summary: ShiftSummaryMetrics;
  isLoading: boolean;
  role: UserRole | null;
}

export function ShiftSummaryCards({
  summary,
  isLoading,
  role,
}: ShiftSummaryCardsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="p-5 rounded-lg border border-border bg-card space-y-3">
            <div className="flex justify-between items-center">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-8 w-8 rounded-md" />
            </div>
            <Skeleton className="h-7 w-16" />
            <Skeleton className="h-3 w-32" />
          </div>
        ))}
      </div>
    );
  }

  const isAttendant = role === "PUMP_OPERATOR";
  const isManager = role === "STATION_MANAGER";

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Card 1: Total / Assigned */}
      <MetricCard
        title={isAttendant ? "My Total Shifts" : isManager ? "Station Shifts" : "Total Shifts"}
        value={summary.totalShifts}
        secondaryValue="Logged"
        icon={<Clock className="h-4 w-4" />}
        badge={{
          text: isAttendant ? "Assigned Duty" : "Operations",
          variant: "neutral",
        }}
      />

      {/* Card 2: Open / Live */}
      <MetricCard
        title={isAttendant ? "Current Active Shift" : "Live Active Shifts"}
        value={summary.openShifts}
        secondaryValue={summary.openShifts > 0 ? "Dispensing Live" : "No active shift"}
        icon={<Play className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
        badge={{
          text: summary.openShifts > 0 ? "In Progress" : "Idle",
          variant: summary.openShifts > 0 ? "success" : "neutral",
        }}
      />

      {/* Card 3: Pending Verification */}
      <MetricCard
        title="Pending Verification"
        value={summary.pendingVerification}
        secondaryValue="Submitted by attendants"
        icon={<FileCheck className="h-4 w-4 text-amber-600 dark:text-amber-400" />}
        badge={{
          text: summary.pendingVerification > 0 ? "Needs Review" : "Up to Date",
          variant: summary.pendingVerification > 0 ? "warning" : "neutral",
        }}
      />

      {/* Card 4: Scheduled or Closed */}
      {isManager ? (
        <MetricCard
          title="Scheduled Shifts"
          value={summary.scheduledShifts}
          secondaryValue="Upcoming Rosters"
          icon={<Calendar className="h-4 w-4 text-primary dark:text-primary" />}
          badge={{
            text: "Upcoming",
            variant: "info",
          }}
        />
      ) : (
        <MetricCard
          title="Closed & Reconciled"
          value={summary.closedShifts}
          secondaryValue={`of ${summary.totalShifts} total`}
          icon={<CheckCircle2 className="h-4 w-4 text-slate-600 dark:text-slate-400" />}
          badge={{
            text: "Finalized",
            variant: "neutral",
          }}
        />
      )}
    </div>
  );
}
