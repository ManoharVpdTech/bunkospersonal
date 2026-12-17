import { MetricSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import { MetricCard } from "@/components/common/MetricCard";
import { AuditSummaryMetrics } from "@/types/audit";
import { Activity, AlertTriangle, FileWarning, CheckCircle2, ListChecks } from "lucide-react";

interface AuditSummaryCardsProps {
  summary: AuditSummaryMetrics | null;
  loading?: boolean;
}

export function AuditSummaryCards({ summary, loading }: AuditSummaryCardsProps) {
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
        title="Total Events"
        value={summary.totalEvents}
        icon={<Activity className="h-4 w-4 text-muted-foreground" />}
        secondaryValue={`${summary.todayEvents} today`}
      />
      <MetricCard
        title="Open Reconciliations"
        value={summary.openReconciliations}
        icon={<AlertTriangle className="h-4 w-4 text-rose-500" />}
        badge={
          summary.openReconciliations > 0
            ? { text: "Action Needed", variant: "error" }
            : undefined
        }
      />
      <MetricCard
        title="Under Review"
        value={summary.underReviewReconciliations}
        icon={<FileWarning className="h-4 w-4 text-amber-500" />}
      />
      <MetricCard
        title="Resolved & Dismissed"
        value={summary.resolvedReconciliations}
        icon={<CheckCircle2 className="h-4 w-4 text-emerald-500" />}
      />
      <MetricCard
        title="High/Critical Issues"
        value={summary.highCriticalIssues}
        icon={<ListChecks className="h-4 w-4 text-primary" />}
        badge={
          summary.highCriticalIssues > 0
            ? { text: "Review Priority", variant: "warning" }
            : undefined
        }
      />
    </div>
  );
}
