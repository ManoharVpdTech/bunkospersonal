import * as React from "react";
import { Clock, CheckCheck, FileText, Droplets } from "lucide-react";
import { MetricCard } from "@/components/common/MetricCard";
import { Skeleton } from "@/components/ui/skeleton";
import { FuelDispensingSummaryMetrics } from "@/types/fuel-dispensing";
import { UserRole } from "@/types/common";

interface FuelDispensingSummaryCardsProps {
  summary: FuelDispensingSummaryMetrics;
  isLoading: boolean;
  role: UserRole | null;
}

export function FuelDispensingSummaryCards({
  summary,
  isLoading,
  role,
}: FuelDispensingSummaryCardsProps) {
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
  const formattedVolume = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(summary.totalDispensedVolume);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <MetricCard
        title={isAttendant ? "My Shift Records" : "Total Dispensing Records"}
        value={summary.totalRecords}
        secondaryValue={`${formattedVolume} Units Dispensed`}
        icon={<Droplets className="h-4 w-4 text-primary" />}
        badge={{
          text: "Nozzle Sales Logs",
          variant: "neutral",
        }}
      />

      <MetricCard
        title="Submitted Records"
        value={summary.submitted}
        secondaryValue="Awaiting manager review"
        icon={<Clock className="h-4 w-4 text-primary dark:text-primary" />}
        badge={{
          text: summary.submitted > 0 ? "Submitted" : "Up to Date",
          variant: summary.submitted > 0 ? "info" : "neutral",
        }}
      />

      <MetricCard
        title="Under Review"
        value={summary.underReview}
        secondaryValue="In operational inspection"
        icon={<FileText className="h-4 w-4 text-amber-600 dark:text-amber-400" />}
        badge={{
          text: summary.underReview > 0 ? "Under Review" : "Clear",
          variant: summary.underReview > 0 ? "warning" : "neutral",
        }}
      />

      <MetricCard
        title="Reviewed Records"
        value={summary.reviewed}
        secondaryValue={`of ${summary.totalRecords} total`}
        icon={<CheckCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
        badge={{
          text: "Ready for Reconciliation",
          variant: "success",
        }}
      />
    </div>
  );
}
