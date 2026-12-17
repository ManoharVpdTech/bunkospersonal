"use client";

import * as React from "react";
import { useDashboardData } from "@/features/dashboard/hooks/useDashboardData";
import { dashboardService } from "@/features/dashboard/services/dashboardService";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DashboardMetricGrid } from "@/components/dashboard/DashboardMetricGrid";
import { DashboardChartCard } from "@/components/dashboard/DashboardChartCard";
import { DashboardAlertList } from "@/components/dashboard/DashboardAlertList";
import { DashboardActivityList } from "@/components/dashboard/DashboardActivityList";
import { DashboardLoadingState } from "@/components/dashboard/DashboardLoadingState";
import { DashboardErrorState } from "@/components/dashboard/DashboardErrorState";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/status/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Building2, Layers } from "lucide-react";

export function ControlDashboardView() {
  const fetcher = React.useCallback(
    () => dashboardService.getControlDashboard(),
    []
  );

  const { data, isLoading, isRefreshing, error, refresh } = useDashboardData(fetcher);

  if (isLoading && !data) {
    return <DashboardLoadingState variant="control" />;
  }

  if (error || !data) {
    return <DashboardErrorState onRetry={refresh} />;
  }

  const kpis = [
    data.metrics.activeDealers,
    data.metrics.connectedStations,
    data.metrics.totalPlatformUsers,
    data.metrics.activeSubscriptions,
    data.metrics.dailyTelemetryEvents,
    data.metrics.openSupportIssues,
  ];

  return (
    <div className="space-y-6 select-none">
      {/* 1. Header with Control Plane Badge */}
      <DashboardHeader
        title="Platform overview"
        description="Check station connections, plans and account activity"
        lastRefreshedAt={data.lastRefreshedAt}
        isRefreshing={isRefreshing}
        onRefresh={refresh}
        actions={
          <Badge variant="secondary" size="sm" className="gap-1.5 px-3 py-1 font-semibold text-xs border-border">
            <Layers className="h-3.5 w-3.5 text-primary" />
            <span>Control Plane Global</span>
          </Badge>
        }
      />

      {/* 2. Top Metric KPI Grid */}
      <DashboardMetricGrid metrics={kpis} columns={6} />

      {/* 3. Platform Growth & Subscription Tier Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <DashboardChartCard
            title="Connected Station Network Growth"
            description="Active fuel station nodes online across India."
            data={data.platformGrowthTrend}
            type="area"
            valueSuffix=" Stations"
          />

          {/* Recently Onboarded Dealer Orgs */}
          <Card className="border-border bg-card">
            <CardHeader className="p-4 pb-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-primary" />
                  <CardTitle className="text-sm font-semibold text-foreground">
                    Provisioned Dealer Organizations
                  </CardTitle>
                </div>
                <span className="text-xs font-mono text-muted-foreground">
                  {data.recentDealers.length} Organizations
                </span>
              </div>
              <CardDescription className="text-xs text-muted-foreground">
                Multi-station dealer entities onboarded onto BunkOS.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-1">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Organization / Dealer</TableHead>
                    <TableHead className="text-center">Stations</TableHead>
                    <TableHead>SaaS Plan</TableHead>
                    <TableHead>Onboarded</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.recentDealers.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell className="font-medium text-xs">
                        <div>
                          <p className="font-semibold text-foreground">{d.orgName}</p>
                          <p className="text-xs text-muted-foreground">{d.ownerName}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-center font-mono text-xs font-semibold">
                        {d.stationsCount}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" size="sm" className="font-mono text-xs">
                          {d.plan}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground font-mono">
                        {d.joinedAt}
                      </TableCell>
                      <TableCell className="text-center">
                        <StatusBadge status={d.status} size="sm" />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        {/* Subscription Tier Distribution & System Alerts */}
        <div className="space-y-6">
          <DashboardChartCard
            title="Subscription Tier Breakdown"
            description="Active SaaS billing plans by organization volume."
            data={data.subscriptionTierBreakdown}
            type="bar"
            valueSuffix=" Orgs"
            height={160}
          />

          <DashboardAlertList
            title="Platform Gateway Alerts"
            description="API rates, IOCL sync health, and infrastructure alerts."
            alerts={data.alerts}
          />

          <DashboardActivityList
            title="Global Audit Events"
            description="Platform administrative and security actions."
            activities={data.auditLogs}
          />
        </div>
      </div>
    </div>
  );
}
