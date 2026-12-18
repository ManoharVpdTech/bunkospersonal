"use client";

import { MetricsSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import { MetricCard } from "@/components/common/MetricCard";
import { DipReadingSummaryMetrics } from "@/types/dip-reading";
import {
  Ruler,
  Fuel,
  Scale,
  Droplets,
} from "lucide-react";

interface DipReadingSummaryCardsProps {
  summary: DipReadingSummaryMetrics;
  loading?: boolean;
}

export function DipReadingSummaryCards({
  summary,
  loading = false,
}: DipReadingSummaryCardsProps) {
  if (loading) return <MetricsSkeleton />;

  const formatVol = (litres: number) =>
    `${litres.toLocaleString("en-IN", { maximumFractionDigits: 2 })} L`;

  const allLogged =
    summary.totalTanksCount > 0 &&
    summary.todayLoggedCount >= summary.totalTanksCount;

  const variancePrefix = summary.netVarianceLitres > 0 ? "+" : "";
  const absVar = Math.abs(summary.netVarianceLitres);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <MetricCard
        title="Today's Dips Logged"
        value={
          loading
            ? "..."
            : `${summary.todayLoggedCount} / ${summary.totalTanksCount} Tanks`
        }
        secondaryValue={
          allLogged
            ? "All active tanks measured today"
            : `${Math.max(summary.totalTanksCount - summary.todayLoggedCount, 0)} tank(s) pending today`
        }
        icon={<Ruler className="h-4 w-4 text-primary" />}
        badge={
          summary.totalTanksCount > 0
            ? {
                text: allLogged ? "Complete" : "Pending",
                variant: allLogged ? "success" : "warning",
              }
            : undefined
        }
      />

      <MetricCard
        title="Measured Dip Stock"
        value={formatVol(summary.totalMeasuredVolume)}
        secondaryValue="Latest physical dip across tanks"
        icon={<Fuel className="h-4 w-4 text-emerald-600" />}
      />

      <MetricCard
        title="Net Dip vs Book Variance"
        value={
          loading
            ? "..."
            : `${variancePrefix}${summary.netVarianceLitres.toLocaleString("en-IN", {
                maximumFractionDigits: 2,
              })} L`
        }
        secondaryValue="Physical dip minus system stock"
        icon={<Scale className="h-4 w-4 text-amber-500" />}
        badge={{
          text: absVar > 150 ? "Review" : absVar > 50 ? "Watch" : "Normal",
          variant: absVar > 150 ? "error" : absVar > 50 ? "warning" : "success",
        }}
      />

      <MetricCard
        title="Water Contamination"
        value={`${summary.waterAlertCount} Tanks`}
        secondaryValue={
          summary.waterAlertCount > 0
            ? "Water trace detected (> 0 mm)"
            : "0 mm water across all tanks"
        }
        icon={<Droplets className="h-4 w-4 text-primary" />}
        badge={{
          text: summary.waterAlertCount > 0 ? "Alert" : "Clean",
          variant: summary.waterAlertCount > 0 ? "warning" : "success",
        }}
      />
    </div>
  );
}
