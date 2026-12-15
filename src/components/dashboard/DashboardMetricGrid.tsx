"use client";

import * as React from "react";
import { MetricCard } from "@/components/common/MetricCard";
import { DashboardMetric } from "@/types/dashboard";
import {
  Fuel,
  TrendingUp,
  Gauge,
  Clock,
  Coins,
  CheckCircle2,
  DollarSign,
  Users,
  ShieldCheck,
  Building2,
  Layers,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardMetricGridProps {
  metrics: DashboardMetric[];
  columns?: 2 | 3 | 4 | 6;
  className?: string;
}

const iconRegistry: Record<string, React.ReactNode> = {
  sales: <TrendingUp className="h-4 w-4 text-emerald-600" />,
  fuel: <Fuel className="h-4 w-4 text-primary" />,
  gauge: <Gauge className="h-4 w-4 text-amber-600" />,
  clock: <Clock className="h-4 w-4 text-primary" />,
  cash: <Coins className="h-4 w-4 text-amber-600" />,
  check: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
  dollar: <DollarSign className="h-4 w-4 text-primary" />,
  users: <Users className="h-4 w-4 text-primary" />,
  shield: <ShieldCheck className="h-4 w-4 text-emerald-600" />,
  building: <Building2 className="h-4 w-4 text-primary" />,
  layers: <Layers className="h-4 w-4 text-primary" />,
  alert: <AlertTriangle className="h-4 w-4 text-amber-600" />,
};

export function DashboardMetricGrid({
  metrics,
  columns = 4,
  className,
}: DashboardMetricGridProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-3 sm:gap-4",
        columns === 2 && "sm:grid-cols-2",
        columns === 3 && "sm:grid-cols-2 lg:grid-cols-3",
        columns === 4 && "sm:grid-cols-2 xl:grid-cols-4",
        columns === 6 && "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6",
        className
      )}
    >
      {metrics.map((m) => {
        let icon: React.ReactNode = undefined;
        if (m.iconName && iconRegistry[m.iconName]) {
          icon = iconRegistry[m.iconName];
        } else if (m.title.toLowerCase().includes("sale") || m.title.toLowerCase().includes("revenue")) {
          icon = <TrendingUp className="h-4 w-4 text-emerald-600" />;
        } else if (m.title.toLowerCase().includes("volume") || m.title.toLowerCase().includes("fuel") || m.title.toLowerCase().includes("tank")) {
          icon = <Fuel className="h-4 w-4 text-primary" />;
        } else if (m.title.toLowerCase().includes("variance") || m.title.toLowerCase().includes("dip") || m.title.toLowerCase().includes("meter")) {
          icon = <Gauge className="h-4 w-4 text-amber-600" />;
        } else if (m.title.toLowerCase().includes("cash")) {
          icon = <Coins className="h-4 w-4 text-amber-600" />;
        } else if (m.title.toLowerCase().includes("user") || m.title.toLowerCase().includes("attendant") || m.title.toLowerCase().includes("staff")) {
          icon = <Users className="h-4 w-4 text-primary" />;
        } else if (m.title.toLowerCase().includes("dealer") || m.title.toLowerCase().includes("station") || m.title.toLowerCase().includes("org")) {
          icon = <Building2 className="h-4 w-4 text-primary" />;
        }

        return (
          <MetricCard
            key={m.id}
            title={m.title}
            value={m.value}
            secondaryValue={m.secondaryValue}
            change={m.trend}
            badge={m.badge}
            icon={icon}
          />
        );
      })}
    </div>
  );
}
