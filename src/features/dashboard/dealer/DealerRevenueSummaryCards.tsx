"use client";

import * as React from "react";
import { MetricCard } from "@/components/common/MetricCard";
import { DealerRevenueMetrics, DealerSalesMetrics } from "@/types/dashboard";

interface DealerRevenueSummaryCardsProps {
  metrics?: DealerRevenueMetrics;
  sales?: DealerSalesMetrics;
  className?: string;
}

export function DealerRevenueSummaryCards({
  metrics,
  sales,
  className,
}: DealerRevenueSummaryCardsProps) {
  if (!metrics) return null;

  const items = sales
    ? [metrics.todayRevenue, metrics.monthRevenue, sales.netCollections, sales.transactionCount]
    : [metrics.todayRevenue, metrics.monthRevenue, metrics.totalRevenue, metrics.revenueGrowth];

  return (
    <section aria-label="Sales summary" className={className}>

      <div className="grid grid-cols-2 rounded-[14px] border bg-card py-4 xl:grid-cols-4 xl:py-5">
        {items.map((metric, index) => (
          <MetricCard
            key={metric.id}
            title={metric.title}
            value={metric.value}
            secondaryValue={metric.secondaryValue}
            change={metric.trend}
            badge={metric.badge}
            className={index === 0 ? "summary-cell text-primary" : "summary-cell"}
          />
        ))}
      </div>
    </section>
  );
}
