import { MetricSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import { MetricCard } from "@/components/common/MetricCard";
import { CreditSummaryMetrics } from "@/types/credit";
import { Users, Banknote, AlertTriangle, Scale, WalletCards } from "lucide-react";

interface CreditSummaryCardsProps {
  summary: CreditSummaryMetrics | null;
  loading?: boolean;
}

export function CreditSummaryCards({ summary, loading }: CreditSummaryCardsProps) {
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

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <MetricCard
        title="Total Credit Limit"
        value={formatCurrency(summary.totalCreditLimit)}
        icon={<Scale className="h-4 w-4 text-muted-foreground" />}
      />
      <MetricCard
        title="Total Outstanding"
        value={formatCurrency(summary.totalOutstanding)}
        icon={<Banknote className="h-4 w-4 text-muted-foreground" />}
        badge={{
          text: `${((summary.totalOutstanding / summary.totalCreditLimit) * 100).toFixed(1)}% Used`,
          variant: "warning",
        }}
      />
      <MetricCard
        title="Available Credit"
        value={formatCurrency(summary.totalAvailableCredit)}
        icon={<WalletCards className="h-4 w-4 text-muted-foreground" />}
        badge={{
          text: "Safe",
          variant: "success",
        }}
      />
      <MetricCard
        title="Overdue Amount"
        value={formatCurrency(summary.overdueAmount)}
        icon={<AlertTriangle className="h-4 w-4 text-rose-500" />}
        badge={
          summary.overdueAmount > 0
            ? { text: "Action Needed", variant: "error" }
            : undefined
        }
      />
      <MetricCard
        title="Credit Customers"
        value={summary.totalCustomers}
        secondaryValue={`${summary.activeCustomers} Active`}
        icon={<Users className="h-4 w-4 text-muted-foreground" />}
        badge={
          summary.suspendedCustomers > 0
            ? { text: `${summary.suspendedCustomers} Suspended`, variant: "error" }
            : undefined
        }
      />
    </div>
  );
}
