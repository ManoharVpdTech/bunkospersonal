"use client";

import * as React from "react";
import { Building2, CheckCircle2, PowerOff, Fuel } from "lucide-react";
import { MetricCard } from "@/components/common/MetricCard";
import { Skeleton } from "@/components/ui/skeleton";
import { StationSummaryMetrics } from "@/types/station";

interface StationSummaryCardsProps {
  summary: StationSummaryMetrics | null;
  isLoading: boolean;
}

export function StationSummaryCards({
  summary,
  isLoading,
}: StationSummaryCardsProps) {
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
        title="Total Stations"
        value={summary.totalStations}
        secondaryValue="Registered"
        icon={<Building2 className="text-primary" />}
        footer={
          <span className="text-xs text-muted-foreground">
            Network locations under dealer ownership
          </span>
        }
      />
      <MetricCard
        title="Active Stations"
        value={summary.activeStations}
        secondaryValue="Operational"
        icon={<CheckCircle2 className="text-emerald-600" />}
        badge={{
          text: "Live Ops",
          variant: "success",
        }}
        footer={
          <span className="text-xs text-muted-foreground">
            Actively dispensing & recording shifts
          </span>
        }
      />
      <MetricCard
        title="Inactive Stations"
        value={summary.inactiveStations}
        secondaryValue="Paused / Maint"
        icon={<PowerOff className="text-slate-500" />}
        badge={{
          text: summary.inactiveStations > 0 ? "Standby" : "None",
          variant: summary.inactiveStations > 0 ? "neutral" : "success",
        }}
        footer={
          <span className="text-xs text-muted-foreground">
            Operations temporarily deactivated
          </span>
        }
      />
      <MetricCard
        title="Fuel Dispensers"
        value={summary.totalDispensers}
        secondaryValue="Installed Units"
        icon={<Fuel className="text-primary" />}
        footer={
          <span className="text-xs text-muted-foreground">
            Across active and standby stations
          </span>
        }
      />
    </div>
  );
}
