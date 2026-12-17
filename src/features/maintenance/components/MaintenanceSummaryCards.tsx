import { MetricSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import { MetricCard } from "@/components/common/MetricCard";
import { MaintenanceSummaryMetrics } from "@/types/maintenance";
import { AlertCircle, Clock, Wrench, CheckCircle2, ShieldCheck, CheckSquare } from "lucide-react";

interface MaintenanceSummaryCardsProps {
  summary: MaintenanceSummaryMetrics | null;
  loading?: boolean;
}

export function MaintenanceSummaryCards({ summary, loading }: MaintenanceSummaryCardsProps) {
  if (!loading && !summary) return null;
  if (!summary) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[1, 2, 3, 4, 5].map((i) => (
          <MetricSkeleton key={i} index={i} />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <MetricCard
        title="Open Issues"
        value={summary.totalOpen}
        icon={<AlertCircle className="h-4 w-4 text-muted-foreground" />}
      />
      <MetricCard
        title="Reported (New)"
        value={summary.reported}
        icon={<AlertCircle className="h-4 w-4 text-rose-500" />}
        badge={
          summary.reported > 0
            ? { text: "Requires Assignment", variant: "error" }
            : undefined
        }
      />
      <MetricCard
        title="In Progress"
        value={summary.inProgress}
        icon={<Wrench className="h-4 w-4 text-primary" />}
      />
      <MetricCard
        title="Pending Verification"
        value={summary.pendingVerification}
        icon={<CheckCircle2 className="h-4 w-4 text-primary" />}
        badge={
          summary.pendingVerification > 0
            ? { text: "Action Needed", variant: "info" }
            : undefined
        }
      />
      <MetricCard
        title="Critical / High"
        value={summary.criticalHigh}
        icon={<AlertCircle className="h-4 w-4 text-amber-500" />}
        badge={
          summary.criticalHigh > 0
            ? { text: "Urgent", variant: "warning" }
            : undefined
        }
      />
    </div>
  );
}
