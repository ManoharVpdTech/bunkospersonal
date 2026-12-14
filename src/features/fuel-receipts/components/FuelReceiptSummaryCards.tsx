"use client";

import * as React from "react";
import { Truck, Droplets, AlertTriangle, ShieldCheck, Clock } from "lucide-react";
import { MetricCard } from "@/components/common/MetricCard";
import { FuelReceiptSummaryMetrics } from "@/types/fuel-receipt";

interface FuelReceiptSummaryCardsProps {
  summary: FuelReceiptSummaryMetrics;
  loading?: boolean;
}

export function FuelReceiptSummaryCards({ summary, loading }: FuelReceiptSummaryCardsProps) {
  if (loading) {
    return (
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="h-[120px] rounded-xl bg-muted/50 animate-pulse"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
      <MetricCard
        title="Total Deliveries"
        value={summary.totalDeliveries}
        icon={<Truck className="h-5 w-5 text-primary" />}
      />
      <MetricCard
        title="Fuel Received"
        value={`${(summary.totalFuelReceived / 1000).toFixed(1)}K L`}
        secondaryValue={`${summary.totalFuelReceived.toLocaleString()} Litres`}
        icon={<Droplets className="h-5 w-5 text-primary" />}
      />
      <MetricCard
        title="Pending Verification"
        value={summary.pendingVerification}
        icon={<Clock className="h-5 w-5 text-amber-500" />}
        badge={
          summary.pendingVerification > 0
            ? { text: "Action Needed", variant: "warning" as const }
            : undefined
        }
      />
      <MetricCard
        title="Discrepancies"
        value={summary.discrepancyDeliveries}
        icon={<AlertTriangle className="h-5 w-5 text-rose-500" />}
        badge={
          summary.discrepancyDeliveries > 0
            ? { text: "Review", variant: "error" as const }
            : undefined
        }
      />
      <MetricCard
        title="Verified Deliveries"
        value={summary.verifiedDeliveries}
        icon={<ShieldCheck className="h-5 w-5 text-emerald-500" />}
      />
    </div>
  );
}
