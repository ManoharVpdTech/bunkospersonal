"use client";

import * as React from "react";
import { Database, CheckCircle2, Droplets, Layers } from "lucide-react";
import { MetricCard } from "@/components/common/MetricCard";
import { Skeleton } from "@/components/ui/skeleton";
import { TankSummaryMetrics } from "@/types/tank";
import { formatVolume } from "@/lib/utils";

interface TankSummaryCardsProps {
  summary: TankSummaryMetrics | null;
  isLoading: boolean;
}

export function TankSummaryCards({
  summary,
  isLoading,
}: TankSummaryCardsProps) {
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
        title="Total Storage Tanks"
        value={summary.totalTanks}
        secondaryValue="Installed USTs"
        icon={<Database className="text-primary" />}
        footer={
          <span className="text-xs text-muted-foreground">
            Underground & aboveground fuel storage
          </span>
        }
      />
      <MetricCard
        title="Active Tanks"
        value={summary.activeTanks}
        secondaryValue="Operational"
        icon={<CheckCircle2 className="text-emerald-600" />}
        badge={{
          text: summary.inactiveTanks === 0 ? "100% Active" : `${summary.activeTanks} Online`,
          variant: "success",
        }}
        footer={
          <span className="text-xs text-muted-foreground">
            Receiving tanker loads & feeding pumps
          </span>
        }
      />
      <MetricCard
        title="Total Capacity"
        value={formatVolume(summary.totalCapacity)}
        secondaryValue="Nominal Volume"
        icon={<Droplets className="text-primary" />}
        footer={
          <span className="text-xs text-muted-foreground">
            Combined safe filling capacity
          </span>
        }
      />
      <MetricCard
        title="Fuel Grades Stored"
        value={summary.fuelTypesConfiguredCount}
        secondaryValue="Distinct Grades"
        icon={<Layers className="text-primary" />}
        badge={{
          text: "Configured",
          variant: "neutral",
        }}
        footer={
          <span className="text-xs text-muted-foreground">
            MS, HSD, XP95, and specialized fuels
          </span>
        }
      />
    </div>
  );
}
