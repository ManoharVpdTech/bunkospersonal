"use client";

import * as React from "react";
import {
  Truck,
  Receipt,
  Gauge,
  CheckCheck,
  CreditCard,
  Wrench,
  FileCheck2,
  Activity,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { StatusBadge } from "@/components/status/StatusBadge";
import { DashboardActivity } from "@/types/dashboard";
import { cn } from "@/lib/utils";

interface DashboardActivityListProps {
  title?: string;
  description?: string;
  activities: DashboardActivity[];
  maxItems?: number;
  className?: string;
}

const typeIconMap: Record<string, React.ReactNode> = {
  delivery: <Truck className="h-3.5 w-3.5 text-primary" />,
  shift_close: <Receipt className="h-3.5 w-3.5 text-emerald-600" />,
  meter_entry: <Gauge className="h-3.5 w-3.5 text-sky-600" />,
  approval: <CheckCheck className="h-3.5 w-3.5 text-emerald-600" />,
  credit_payment: <CreditCard className="h-3.5 w-3.5 text-amber-600" />,
  calibration: <Wrench className="h-3.5 w-3.5 text-slate-600" />,
  audit: <FileCheck2 className="h-3.5 w-3.5 text-primary" />,
};

export function DashboardActivityList({
  title = "Recent Operational Activity",
  description = "Audit trail of shift submissions, tank dips, and decantations.",
  activities,
  maxItems = 5,
  className,
}: DashboardActivityListProps) {
  const displayActivities = activities.slice(0, maxItems);

  return (
    <Card className={cn("border-border bg-card", className)}>
      <CardHeader className="p-4 pb-2">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-primary" />
          <CardTitle className="text-sm font-semibold text-foreground">{title}</CardTitle>
        </div>
        {description && <CardDescription className="text-xs text-muted-foreground">{description}</CardDescription>}
      </CardHeader>

      <CardContent className="p-4 pt-1">
        {displayActivities.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            No recent operational activities recorded today.
          </div>
        ) : (
          <div className="divide-y divide-border/60">
            {displayActivities.map((act) => {
              const icon = typeIconMap[act.type] || <Activity className="h-3.5 w-3.5 text-muted-foreground" />;

              return (
                <div key={act.id} className="py-2.5 first:pt-1 last:pb-0 flex items-start gap-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted/70 mt-0.5">
                    {icon}
                  </div>

                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-foreground truncate">
                        {act.title}
                      </span>
                      <span className="text-xs text-muted-foreground whitespace-nowrap pl-1">
                        {act.timestamp}
                      </span>
                    </div>

                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {act.description}
                    </p>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs text-muted-foreground/80 truncate">
                        {act.actorName} {act.stationName && `• ${act.stationName}`}
                      </span>

                      {act.status && <StatusBadge status={act.status} size="sm" />}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
