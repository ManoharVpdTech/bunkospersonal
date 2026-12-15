"use client";

import * as React from "react";
import { MetricCard } from "@/components/common/MetricCard";
import { DealerRevenueMetrics, DealerSalesMetrics } from "@/types/dashboard";

interface DealerSalesPerformanceCardsProps {
  metrics?: DealerSalesMetrics;
  revenue?: DealerRevenueMetrics;
  className?: string;
}

export function DealerSalesPerformanceCards({
  metrics,
  revenue,
  className,
}: DealerSalesPerformanceCardsProps) {
  if (!metrics) return null;

  const items = revenue
    ? [metrics.grossSales, metrics.averageSale, revenue.totalRevenue, revenue.revenueGrowth]
    : [metrics.grossSales, metrics.netCollections, metrics.transactionCount, metrics.averageSale];

  return (
    <section aria-label="Sales details" className={className}>
      <h2 className="mb-3 text-lg font-semibold">Sales details</h2>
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
