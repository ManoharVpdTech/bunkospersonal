"use client";

import * as React from "react";
import { Truck, CheckCircle2, PowerOff, MapPin } from "lucide-react";
import { MetricCard } from "@/components/common/MetricCard";
import { Skeleton } from "@/components/ui/skeleton";
import { SupplierSummaryMetrics } from "@/types/supplier";

interface SupplierSummaryCardsProps {
  summary: SupplierSummaryMetrics | null;
  isLoading: boolean;
}

export function SupplierSummaryCards({
  summary,
  isLoading,
}: SupplierSummaryCardsProps) {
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
        title="Total Suppliers"
        value={summary.totalSuppliers}
        secondaryValue="Registered"
        icon={<Truck className="text-primary" />}
        footer={
          <span className="text-xs text-muted-foreground">
            OMCs and bulk terminal suppliers
          </span>
        }
      />
      <MetricCard
        title="Active Suppliers"
        value={summary.activeSuppliers}
        secondaryValue="Available"
        icon={<CheckCircle2 className="text-emerald-600" />}
        badge={{
          text: summary.inactiveSuppliers === 0 ? "100% Active" : "Operational",
          variant: "success",
        }}
        footer={
          <span className="text-xs text-muted-foreground">
            Active for tanker delivery receipts
          </span>
        }
      />
      <MetricCard
        title="Inactive Suppliers"
        value={summary.inactiveSuppliers}
        secondaryValue="Standby"
        icon={<PowerOff className="text-slate-500" />}
        badge={{
          text: summary.inactiveSuppliers > 0 ? "Paused" : "None",
          variant: summary.inactiveSuppliers > 0 ? "neutral" : "success",
        }}
        footer={
          <span className="text-xs text-muted-foreground">
            Temporarily paused procurement
          </span>
        }
      />
      <MetricCard
        title="Supply Locations"
        value={summary.locationsCoveredCount}
        secondaryValue="Cities / Depots"
        icon={<MapPin className="text-primary" />}
        footer={
          <span className="text-xs text-muted-foreground">
            Geographic dispatch terminal hubs
          </span>
        }
      />
    </div>
  );
}
