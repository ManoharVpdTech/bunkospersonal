"use client";

import { Skeleton } from "@/components/ui/skeleton";
import * as React from "react";
import { useShell } from "@/components/layout/ShellContext";
import { useDashboardData } from "@/features/dashboard/hooks/useDashboardData";
import { dashboardService } from "@/features/dashboard/services/dashboardService";
import { DashboardLoadingState } from "@/components/dashboard/DashboardLoadingState";
import { DashboardErrorState } from "@/components/dashboard/DashboardErrorState";
import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Building2, ChevronRight, Fuel, IndianRupee, RefreshCw } from "lucide-react";
import Link from "next/link";
import { ROUTES } from "@/lib/constants/routes";

import { DealerRevenueSummaryCards } from "./DealerRevenueSummaryCards";
import { DealerRevenueTrendCard } from "./DealerRevenueTrendCard";
import { DealerPaymentCollectionSummary } from "./DealerPaymentCollectionSummary";
import { DealerTopStationsRank } from "./DealerTopStationsRank";
import { DealerRevenueAlerts } from "./DealerRevenueAlerts";

export function DealerDashboardView() {
  const { stations, isStationLoading } = useShell();
  const [selectedStationId, setSelectedStationId] = React.useState<string>("ALL");

  const fetcher = React.useCallback(
    () => dashboardService.getDealerDashboard(selectedStationId === "ALL" ? undefined : selectedStationId),
    [selectedStationId]
  );

  const { data, isLoading, isRefreshing, error, refresh } = useDashboardData(
    fetcher,
    selectedStationId
  );

  if (isLoading && !data) {
    return <DashboardLoadingState variant="dealer" />;
  }

  if (error || !data) {
    return <DashboardErrorState onRetry={refresh} />;
  }

  // Check if revenue data exists
  const hasRevenueData = Boolean(
    data.revenueMetrics ||
    (data.metrics.totalSales.rawNumericValue && data.metrics.totalSales.rawNumericValue > 0)
  );

  if (!hasRevenueData) {
    return (
      <EmptyState
        icon={IndianRupee}
        title="No revenue data available"
        description="There are currently no recorded sales or revenue transactions for this organization."
        actionLabel="Refresh Data"
        onAction={refresh}
      />
    );
  }

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1>Executive Overview</h1>
          <p className="text-muted-foreground">Consolidated revenue trajectory, top station performance, and actionable alerts.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-44 max-w-full">
            {isStationLoading ? (
              <Skeleton className="h-10 w-full" />
            ) : (
              <Select value={selectedStationId} onValueChange={setSelectedStationId}>
                <SelectTrigger aria-label="Filter sales by station" className="h-10 gap-2 bg-card [&>span]:truncate">
                  <Fuel className="size-4 shrink-0" />
                  <SelectValue placeholder="Filter by station" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All stations</SelectItem>
                  {stations.map((stn) => (
                    <SelectItem key={stn.id} value={stn.id}>
                      {stn.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {data.lastRefreshedAt && (
            <span className="text-xs text-muted-foreground hidden 2xl:inline">
              Updated {data.lastRefreshedAt}
            </span>
          )}

          <Button
            title={data.lastRefreshedAt ? "Updated " + data.lastRefreshedAt : undefined}
            onClick={refresh}
            disabled={isRefreshing}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            <span>{isRefreshing ? "Refreshing..." : "Refresh"}</span>
          </Button>
        </div>
      </div>

      {/* 2. EXECUTIVE REVENUE SUMMARY (4 Key KPIs) */}
      <DealerRevenueSummaryCards metrics={data.revenueMetrics} />

      {/* 3. REVENUE TREND & TOP PERFORMING STATIONS (No duplicate table) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <DealerRevenueTrendCard
            trendByRange={data.revenueTrendByRange}
            fallbackData={data.salesTrend}
            rankings={data.stationRankings}
            className="border-border bg-card h-full"
          />
        </div>

        <div className="flex flex-col gap-2">
          <DealerTopStationsRank
            rankings={data.stationRankings}
            onSelectStation={(id) => setSelectedStationId(id === selectedStationId ? "ALL" : id)}
            className="border-border bg-card flex-1"
          />
          <Button variant="ghost" size="sm" asChild className="h-7 text-xs justify-end gap-1 text-muted-foreground">
            <Link href={ROUTES.DEALER.STATIONS}>
              <Building2 className="h-3.5 w-3.5" />
              <span>View All Stations</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {/* 4. PAYMENT COLLECTIONS SUMMARY & ACTIONABLE REVENUE ALERTS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <DealerPaymentCollectionSummary
          paymentBreakdown={data.paymentBreakdown}
          reconciliationRate={data.metrics.reconciliationRate.rawNumericValue || 99.8}
          className="border-border bg-card"
        />

        <DealerRevenueAlerts
          alerts={data.revenueAlerts}
          className="border-border bg-card"
        />
      </div>
    </div>
  );
}
