"use client";

import { MetricsSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import { MetricCard } from "@/components/common/MetricCard";
import { InventorySummaryMetrics } from "@/types/inventory";
import {
  Fuel,
  ArrowDownLeft,
  ArrowUpRight,
  AlertTriangle,
  SlidersHorizontal,
} from "lucide-react";

interface InventorySummaryCardsProps {
  summary: InventorySummaryMetrics;
  loading?: boolean;
}

export function InventorySummaryCards({
  summary,
  loading = false,
}: InventorySummaryCardsProps) {
  if (loading) return <MetricsSkeleton count={5} grid="sm:grid-cols-2 lg:grid-cols-5 gap-4" />;

  const formatVolume = (litres: number) => {
    return `${litres.toLocaleString("en-IN")} L`;
  };

  const utilizationRate =
    summary.totalCapacity > 0
      ? ((summary.totalFuelStock / summary.totalCapacity) * 100).toFixed(1)
      : "0";

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      <MetricCard
        title="Total Fuel Stock"
        value={formatVolume(summary.totalFuelStock)}
        secondaryValue={`${utilizationRate}% of ${formatVolume(summary.totalCapacity)} capacity`}
        icon={<Fuel className="h-4 w-4 text-primary" />}
      />

      <MetricCard
        title="Fuel Received"
        value={formatVolume(summary.totalFuelReceived)}
        secondaryValue="Tanker decantations added"
        icon={<ArrowDownLeft className="h-4 w-4 text-emerald-500" />}
        badge={
          summary.totalFuelReceived > 0
            ? { text: "Inflow", variant: "success" }
            : undefined
        }
      />

      <MetricCard
        title="Fuel Dispensed"
        value={formatVolume(summary.totalFuelDispensed)}
        secondaryValue="Dispensed nozzle sales"
        icon={<ArrowUpRight className="h-4 w-4 text-rose-500" />}
      />

      <MetricCard
        title="Low / Critical Tanks"
        value={
          loading
            ? "..."
            : `${summary.lowStockTanksCount + summary.criticalStockTanksCount} Tanks`
        }
        secondaryValue={
          summary.criticalStockTanksCount > 0
            ? `${summary.criticalStockTanksCount} critical (<10%), ${summary.lowStockTanksCount} low`
            : summary.lowStockTanksCount > 0
            ? `${summary.lowStockTanksCount} below safety buffer`
            : "All tanks healthy"
        }
        icon={
          <AlertTriangle
            className={`h-4 w-4 ${
              summary.criticalStockTanksCount > 0
                ? "text-rose-500"
                : summary.lowStockTanksCount > 0
                ? "text-amber-500"
                : "text-muted-foreground"
            }`}
          />
        }
        badge={
          summary.criticalStockTanksCount > 0
            ? { text: "Critical", variant: "error" }
            : summary.lowStockTanksCount > 0
            ? { text: "Low", variant: "warning" }
            : { text: "Healthy", variant: "success" }
        }
      />

      <MetricCard
        title="Pending Adjustments"
        value={summary.pendingAdjustmentsCount.toString()}
        secondaryValue={
          summary.pendingAdjustmentsCount > 0
            ? "Awaiting dealer approval"
            : "All adjustments reviewed"
        }
        icon={<SlidersHorizontal className="h-4 w-4 text-amber-500" />}
        badge={
          summary.pendingAdjustmentsCount > 0
            ? { text: "Action Needed", variant: "warning" }
            : { text: "Clear", variant: "neutral" }
        }
      />
    </div>
  );
}
