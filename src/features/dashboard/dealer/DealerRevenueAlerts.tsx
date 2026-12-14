"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, AlertTriangle, CheckCircle2, ChevronRight, Sparkles } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DashboardAlert } from "@/types/dashboard";

interface DealerRevenueAlertsProps {
  alerts?: DashboardAlert[];
  className?: string;
}

export function DealerRevenueAlerts({
  alerts = [],
  className,
}: DealerRevenueAlertsProps) {
  // Filter strictly to financial and revenue-related alerts
  const revenueAlerts = React.useMemo(() => {
    const allowedCategories = ["credit", "reconciliation", "sales", "revenue"];
    return alerts.filter(
      (a) =>
        allowedCategories.includes(a.category) ||
        a.title.toLowerCase().includes("revenue") ||
        a.title.toLowerCase().includes("khata") ||
        a.title.toLowerCase().includes("credit") ||
        a.title.toLowerCase().includes("reconcil")
    );
  }, [alerts]);

  return (
    <Card className={className}>
      <CardHeader className="p-5 pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <CardTitle className="text-base font-semibold text-foreground">
              Business Insights & Revenue Signals
            </CardTitle>
          </div>
          {revenueAlerts.length > 0 && (
            <Badge
              variant={revenueAlerts.some((a) => a.severity === "critical") ? "destructive" : "warning"}
              size="sm"
            >
              {revenueAlerts.length} Actionable
            </Badge>
          )}
        </div>
        <CardDescription className="text-xs text-muted-foreground">
          Financial risk signals, credit receivable aging, and revenue targets.
        </CardDescription>
      </CardHeader>

      <CardContent className="p-5 pt-1 space-y-3">
        {revenueAlerts.length === 0 ? (
          <div className="py-6 text-center text-xs text-muted-foreground">
            <CheckCircle2 className="h-6 w-6 mx-auto mb-1.5 text-emerald-600/70" />
            <p className="font-semibold text-foreground">All Financial Operations Healthy</p>
            <p className="text-xs text-muted-foreground">
              No overdue credit accounts or unresolved payment variances.
            </p>
          </div>
        ) : (
          revenueAlerts.map((alert) => {
            const isCritical = alert.severity === "critical";
            const isWarning = alert.severity === "warning";

            return (
              <div
                key={alert.id}
                className={`rounded-lg border p-3.5 transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
                  isCritical
                    ? "border-rose-200 dark:border-rose-900/50 bg-rose-50/50 dark:bg-rose-950/20"
                    : isWarning
                    ? "border-amber-200 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20"
                    : "border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {isCritical ? (
                    <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 mt-0.5 shrink-0" />
                  ) : isWarning ? (
                    <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                  )}

                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-semibold text-foreground">{alert.title}</h4>
                      {alert.stationName && (
                        <span className="text-xs font-mono text-muted-foreground bg-background/80 px-1.5 py-0.5 rounded border border-border/50">
                          {alert.stationName}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{alert.description}</p>
                    <span className="text-xs text-muted-foreground font-mono inline-block pt-0.5">
                      {alert.timestamp}
                    </span>
                  </div>
                </div>

                {alert.actionLabel && alert.actionHref && (
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs gap-1 shrink-0 self-start sm:self-center font-medium bg-background"
                  >
                    <Link href={alert.actionHref}>
                      {alert.actionLabel}
                      <ChevronRight className="h-3 w-3" />
                    </Link>
                  </Button>
                )}
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
