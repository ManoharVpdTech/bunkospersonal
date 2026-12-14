"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  XOctagon,
  Info,
  CheckCircle2,
  ChevronRight,
  ShieldAlert,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DashboardAlert } from "@/types/dashboard";
import { cn } from "@/lib/utils";

interface DashboardAlertListProps {
  title?: string;
  description?: string;
  alerts: DashboardAlert[];
  maxItems?: number;
  className?: string;
}

export function DashboardAlertList({
  title = "Operational Alerts & Exceptions",
  description = "Real-time variance signals, compliance reminders, and stock warnings.",
  alerts,
  maxItems = 4,
  className,
}: DashboardAlertListProps) {
  const displayAlerts = alerts.slice(0, maxItems);

  return (
    <Card className={cn("border-border bg-card", className)}>
      <CardHeader className="p-4 pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-600" />
            <CardTitle className="text-sm font-semibold text-foreground">{title}</CardTitle>
          </div>
          {alerts.length > 0 && (
            <Badge variant={alerts.some((a) => a.severity === "critical") ? "destructive" : "warning"} size="sm">
              {alerts.length} Active
            </Badge>
          )}
        </div>
        {description && <CardDescription className="text-xs text-muted-foreground">{description}</CardDescription>}
      </CardHeader>

      <CardContent className="p-4 pt-1">
        {displayAlerts.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            <CheckCircle2 className="h-8 w-8 mx-auto mb-2 text-emerald-600/70" />
            <p className="font-semibold text-foreground">All Operations Normal</p>
            <p className="text-xs text-muted-foreground">No active variances or critical alerts flagged.</p>
          </div>
        ) : (
          <div className="divide-y divide-border/60">
            {displayAlerts.map((alert) => (
              <div key={alert.id} className="py-2.5 first:pt-1 last:pb-0 flex items-start gap-2.5">
                <div className="mt-0.5 shrink-0">
                  {alert.severity === "critical" && <XOctagon className="h-4 w-4 text-rose-600" />}
                  {alert.severity === "warning" && <AlertTriangle className="h-4 w-4 text-amber-600" />}
                  {alert.severity === "info" && <Info className="h-4 w-4 text-sky-600" />}
                  {alert.severity === "success" && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                </div>

                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-foreground leading-tight truncate">
                      {alert.title}
                    </span>
                    <span className="text-xs text-muted-foreground whitespace-nowrap pl-1">
                      {alert.timestamp}
                    </span>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {alert.description}
                  </p>

                  <div className="flex items-center gap-2 pt-1">
                    {alert.stationName && (
                      <span className="text-xs font-mono text-muted-foreground bg-muted/60 px-1.5 py-0.2 rounded">
                        {alert.stationName}
                      </span>
                    )}

                    {alert.actionLabel && alert.actionHref && (
                      <Link href={alert.actionHref} className="ml-auto">
                        <Button variant="link" size="xs" className="h-5 p-0 text-xs text-primary gap-0.5">
                          <span>{alert.actionLabel}</span>
                          <ChevronRight className="h-3 w-3" />
                        </Button>
                      </Link>
                    )}

                    {alert.actionLabel && !alert.actionHref && (
                      <span className="ml-auto text-xs font-medium text-primary hover:underline cursor-pointer">
                        {alert.actionLabel}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
