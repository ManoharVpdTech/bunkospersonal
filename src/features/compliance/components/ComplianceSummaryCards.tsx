import { MetricSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import { MetricCard } from "@/components/common/MetricCard";
import { ComplianceSummaryMetrics } from "@/types/compliance";
import { FileCheck2, AlertTriangle, FileWarning, Clock, Files } from "lucide-react";

interface ComplianceSummaryCardsProps {
  summary: ComplianceSummaryMetrics | null;
  loading?: boolean;
}

export function ComplianceSummaryCards({ summary, loading }: ComplianceSummaryCardsProps) {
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
        title="Total Documents"
        value={summary.totalDocuments}
        icon={<Files className="h-4 w-4 text-muted-foreground" />}
      />
      <MetricCard
        title="Active"
        value={summary.active}
        icon={<FileCheck2 className="h-4 w-4 text-emerald-500" />}
        badge={{
          text: "Compliant",
          variant: "success",
        }}
      />
      <MetricCard
        title="Expiring Soon"
        value={summary.expiringSoon}
        icon={<AlertTriangle className="h-4 w-4 text-amber-500" />}
        badge={
          summary.expiringSoon > 0
            ? { text: "Action Needed", variant: "warning" }
            : undefined
        }
      />
      <MetricCard
        title="Expired"
        value={summary.expired}
        icon={<FileWarning className="h-4 w-4 text-rose-500" />}
        badge={
          summary.expired > 0
            ? { text: "Critical", variant: "error" }
            : undefined
        }
      />
      <MetricCard
        title="Pending Renewal"
        value={summary.pendingRenewal}
        icon={<Clock className="h-4 w-4 text-primary" />}
        badge={
          summary.pendingRenewal > 0
            ? { text: "In Progress", variant: "info" }
            : undefined
        }
      />
    </div>
  );
}
