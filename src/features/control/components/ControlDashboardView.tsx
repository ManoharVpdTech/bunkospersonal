"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  Fuel,
  Users,
  Layers,
  AlertTriangle,
  Headphones,
  CheckCircle2,
  ChevronRight,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import { useControlDashboard } from "../hooks/useControl";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { MetricCard } from "@/components/common/MetricCard";
import { DashboardLoadingState } from "@/components/dashboard/DashboardLoadingState";
import { DashboardErrorState } from "@/components/dashboard/DashboardErrorState";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ControlStatusBadge } from "./ControlStatusBadge";
import { DashboardChartCard } from "@/components/dashboard/DashboardChartCard";

export function ControlDashboardView() {
  const { data, isLoading, isRefreshing, error, refresh } = useControlDashboard();

  if (isLoading && !data) {
    return <DashboardLoadingState variant="platform" />;
  }

  if (error || !data) {
    return <DashboardErrorState onRetry={refresh} />;
  }

  const { metrics } = data;

  return (
    <div className="space-y-6 select-none pb-8">
      {/* 1. Header with Platform Badge */}
      <DashboardHeader
        title="Platform Overview"
        description="Review organizations, connected stations, subscriptions and support requests"
        lastRefreshedAt={data.lastRefreshedAt}
        isRefreshing={isRefreshing}
        onRefresh={refresh}
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="secondary" size="sm" className="gap-1.5 px-3 py-1 font-semibold text-xs border-border">
              <Layers className="h-3.5 w-3.5 text-primary" />
              <span>SaaS Platform Control</span>
            </Badge>
          </div>
        }
      />

      {/* 2. Top-Level Platform KPIs (6 Columns) */}
      <div className="space-y-2">
        <h2 className="text-xs font-semibold tracking-normal text-muted-foreground">
          Platform Scale & Connectivity
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          {/* Organizations */}
          <MetricCard
            title="Organizations"
            value={metrics.totalOrganizations}
            secondaryValue={`${metrics.activeOrganizations} Active`}
            badge={{ text: "Multi-Tenant", variant: "info" }}
            icon={<Building2 className="h-4 w-4 text-primary" />}
          />

          {/* Active Organizations */}
          <MetricCard
            title="Active organizations"
            value={metrics.activeOrganizations}
            secondaryValue={`${metrics.trialOrganizations} in Trial`}
            badge={{ text: "Healthy", variant: "success" }}
            icon={<CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
          />

          {/* Stations */}
          <MetricCard
            title="Connected Stations"
            value={metrics.totalStations}
            secondaryValue={`${metrics.activeStations} Active Nodes`}
            badge={{ text: "100% Online", variant: "success" }}
            icon={<Fuel className="h-4 w-4 text-primary" />}
          />

          {/* Platform Users */}
          <MetricCard
            title="Platform Users"
            value={metrics.totalUsers}
            secondaryValue={`${metrics.activeUsers} Active Accounts`}
            icon={<Users className="h-4 w-4 text-primary" />}
          />

          {/* Subscriptions */}
          <MetricCard
            title="Paid Subscriptions"
            value={metrics.activeSubscriptions}
            secondaryValue={`${metrics.pastDueOrganizations} Past Due`}
            badge={metrics.pastDueOrganizations > 0 ? { text: "1 Action", variant: "warning" } : undefined}
            icon={<Layers className="h-4 w-4 text-primary" />}
          />

          {/* Support Tickets */}
          <MetricCard
            title="Open Tickets"
            value={metrics.openSupportTickets}
            secondaryValue="Avg SLA < 45m"
            badge={{ text: "Normal", variant: "neutral" }}
            icon={<Headphones className="h-4 w-4 text-amber-600 dark:text-amber-400" />}
          />
        </div>
      </div>

      {/* 3. Growth Charts & Provisioned Organizations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Network Growth Chart */}
          <DashboardChartCard
            title="Connected stations"
            description="Active stations by region"
            data={data.growthTrend}
            type="area"
            valueSuffix=" Stations"
          />

          {/* Provisioned Organizations Table */}
          <Card className="border-border bg-card">
            <CardHeader className="p-4 pb-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-primary" />
                  <CardTitle className="text-sm font-semibold text-foreground">
                    Provisioned Customer Organizations
                  </CardTitle>
                </div>
                <Button asChild variant="ghost" size="sm" className="h-7 text-xs gap-1 font-mono">
                  <Link href="/control/organizations">
                    View All Tenants
                    <ChevronRight className="h-3 w-3" />
                  </Link>
                </Button>
              </div>
              <CardDescription className="text-xs text-muted-foreground">
                Independent retail dealer and franchise entities on BunkOS.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-1">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Organization Name</TableHead>
                      <TableHead>Primary Contact</TableHead>
                      <TableHead className="text-center">Stations</TableHead>
                      <TableHead>Plan</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.recentOrganizations.map((org) => (
                      <TableRow key={org.id} className="hover:bg-muted/40">
                        <TableCell className="font-medium text-xs">
                          <div>
                            <p className="font-semibold text-foreground">{org.name}</p>
                            <p className="text-xs text-muted-foreground font-mono">
                              {org.id} • {org.city}, {org.state}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          <div>
                            <p className="text-foreground font-medium">{org.contactPerson}</p>
                            <p className="text-xs font-mono">{org.email}</p>
                          </div>
                        </TableCell>
                        <TableCell className="text-center font-mono text-xs font-semibold">
                          {org.stationCount}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" size="sm" className="font-mono text-xs">
                            {org.subscriptionPlan}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <ControlStatusBadge status={org.status} size="sm" />
                        </TableCell>
                        <TableCell className="text-right">
                          <Button asChild variant="outline" size="sm" className="h-6 px-2 text-xs gap-1">
                            <Link href={`/control/organizations?id=${org.id}`}>
                              Manage
                              <ExternalLink className="h-2.5 w-2.5" />
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 4. Subscriptions Breakdown, Attention Required & Audit Trail */}
        <div className="space-y-6">
          {/* Subscription Tier Distribution */}
          <DashboardChartCard
            title="Subscription Tier Breakdown"
            description="Active billing plans by customer volume."
            data={data.subscriptionDistribution}
            type="bar"
            valueSuffix=" Orgs"
            height={160}
          />

          {/* Attention Required / Active Issues */}
          <Card className="border-border bg-card">
            <CardHeader className="p-4 pb-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <CardTitle className="text-sm font-semibold text-foreground">
                    Action Items & Open Issues
                  </CardTitle>
                </div>
                <Button asChild variant="ghost" size="sm" className="h-6 text-xs gap-1 font-mono">
                  <Link href="/control/support">
                    Queue
                    <ChevronRight className="h-3 w-3" />
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-1 space-y-2.5">
              {data.recentSupportIssues.map((issue) => (
                <div
                  key={issue.id}
                  className="rounded-lg border border-border p-3 bg-card space-y-1 hover:border-primary/40 transition-colors"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono font-semibold text-xs bg-muted px-1.5 py-0.5 rounded border border-border">
                      {issue.id}
                    </span>
                    <Badge
                      variant={issue.priority === "CRITICAL" ? "destructive" : "warning"}
                      size="sm"
                      className="text-xs py-0 px-1"
                    >
                      {issue.priority}
                    </Badge>
                  </div>
                  <h4 className="text-xs font-semibold text-foreground truncate">{issue.subject}</h4>
                  <p className="text-xs text-muted-foreground font-mono truncate">
                    {issue.organizationName} • {issue.category}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Global Audit Events */}
          <Card className="border-border bg-card">
            <CardHeader className="p-4 pb-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <CardTitle className="text-sm font-semibold text-foreground">
                    Platform Security Audits
                  </CardTitle>
                </div>
                <Button asChild variant="ghost" size="sm" className="h-6 text-xs gap-1 font-mono">
                  <Link href="/control/audit-logs">
                    Logs
                    <ChevronRight className="h-3 w-3" />
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-1 space-y-3">
              {data.recentAuditLogs.map((log) => (
                <div key={log.id} className="text-xs border-b border-border/50 pb-2 last:border-0 last:pb-0">
                  <div className="flex items-center justify-between text-xs text-muted-foreground font-mono">
                    <span>{log.actor}</span>
                    <span>{new Date(log.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                  </div>
                  <p className="font-semibold text-foreground text-xs mt-0.5">{log.action}</p>
                  <p className="text-xs text-muted-foreground truncate">{log.details}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
