"use client";

import * as React from "react";
import { Fuel, CheckCircle2, PowerOff, Zap } from "lucide-react";
import { MetricCard } from "@/components/common/MetricCard";
import { Skeleton } from "@/components/ui/skeleton";
import { DispenserSummaryMetrics } from "@/types/dispenser";

interface DispenserSummaryCardsProps {
  summary: DispenserSummaryMetrics | null;
  isLoading: boolean;
}

export function DispenserSummaryCards({
  summary,
  isLoading,
}: DispenserSummaryCardsProps) {
  if (!isLoading && !summary) return null;
  if (!summary) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-lg border border-border bg-card p-4 space-y-3"
          >
            <div className="flex justify-between items-center">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-7 w-7 rounded-md" />
            </div>
            <Skeleton className="h-7 w-12" />
            <Skeleton className="h-3 w-28" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <MetricCard
        title="Total Dispensers"
        value={summary.totalDispensers}
        secondaryValue="Installed MPDs"
        icon={<Fuel className="text-primary" />}
        footer={
          <span className="text-xs text-muted-foreground">
            Multi-product & single dispensing units
          </span>
        }
      />
      <MetricCard
        title="Active Dispensers"
        value={summary.activeDispensers}
        secondaryValue="Live Status"
        icon={<CheckCircle2 className="text-emerald-600" />}
        badge={{
          text: "Online",
          variant: "success",
        }}
        footer={
          <span className="text-xs text-muted-foreground">
            Operational bays ready for shifts
          </span>
        }
      />
      <MetricCard
        title="Total Nozzles"
        value={summary.totalNozzles}
        secondaryValue="Connected"
        icon={<Zap className="text-primary" />}
        footer={
          <span className="text-xs text-muted-foreground">
            Across all fuel grades at this station
          </span>
        }
      />
      <MetricCard
        title="Active Nozzles"
        value={summary.activeNozzles}
        secondaryValue={summary.inactiveNozzles > 0 ? `${summary.inactiveNozzles} Inactive` : "All Ready"}
        icon={summary.inactiveNozzles > 0 ? <PowerOff className="text-slate-500" /> : <CheckCircle2 className="text-emerald-600" />}
        badge={{
          text: summary.inactiveNozzles > 0 ? "Some Standby" : "100% Ready",
          variant: summary.inactiveNozzles > 0 ? "warning" : "success",
        }}
        footer={
          <span className="text-xs text-muted-foreground">
            Available for attendant shift assignment
          </span>
        }
      />
    </div>
  );
}
