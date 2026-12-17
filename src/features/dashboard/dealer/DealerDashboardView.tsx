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
import { Fuel, RefreshCw, IndianRupee } from "lucide-react";

import { DealerRevenueSummaryCards } from "./DealerRevenueSummaryCards";
import { DealerSalesPerformanceCards } from "./DealerSalesPerformanceCards";
import { DealerRevenueTrendCard } from "./DealerRevenueTrendCard";
import { DealerStationRevenueTable } from "./DealerStationRevenueTable";
import { DealerFuelRevenueBreakdown } from "./DealerFuelRevenueBreakdown";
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
          <h1>Sales overview</h1>
          <p className="text-muted-foreground">Compare station revenue and review collections</p>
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

      {/* 2. REVENUE SUMMARY (Top-level KPI Cards) */}
      <DealerRevenueSummaryCards metrics={data.revenueMetrics} sales={data.salesMetrics} />

      {/* 3. STATION COMPARISON & FUEL VOLUMES */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Large Revenue Chart (2 Columns on Desktop) */}
        <div className="lg:col-span-2">
          <DealerRevenueTrendCard
            trendByRange={data.revenueTrendByRange}
            fallbackData={data.salesTrend}
            rankings={data.stationRankings}
            className="border-border bg-card h-full"
          />
        </div>

        <section className="rounded-[14px] border bg-card p-5">
          <h2 className="text-lg font-semibold">Fuel sales</h2>
          <p className="text-sm text-muted-foreground">Volume by fuel type</p>
          <dl className="mt-3 max-h-64 divide-y divide-border overflow-y-auto">
            {data.fuelRevenueBreakdown?.map(item => (
              <div key={item.code} className="flex flex-wrap justify-between gap-2 py-4 text-sm">
                <dt>{item.fuelType}</dt>
                <dd className="font-semibold text-primary">{item.volume.toLocaleString("en-IN", { maximumFractionDigits: 6 })} {item.unit}</dd>
              </div>
            ))}
          </dl>
          {!data.fuelRevenueBreakdown?.length && (
            <p className="text-sm text-muted-foreground">No fuel sales to show for this selection</p>
          )}
        </section>
      </div>

      <DealerStationRevenueTable
        rankings={data.stationRankings}
        selectedStationId={selectedStationId}
        onSelectStation={(id) => setSelectedStationId(id === selectedStationId ? "ALL" : id)}
        className="border-border bg-card"
      />

      <DealerSalesPerformanceCards metrics={data.salesMetrics} revenue={data.revenueMetrics} />
      <DealerTopStationsRank
        rankings={data.stationRankings}
        onSelectStation={(id) => setSelectedStationId(id)}
      />

      {/* 6. REVENUE BREAKDOWN BY FUEL TYPE & PAYMENT COLLECTION SUMMARY */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Revenue by Fuel Type */}
        <DealerFuelRevenueBreakdown
          fuelRevenue={data.fuelRevenueBreakdown}
          className="border-border bg-card"
        />

        {/* Payment & Collection Summary */}
        <DealerPaymentCollectionSummary
          paymentBreakdown={data.paymentBreakdown}
          reconciliationRate={data.metrics.reconciliationRate.rawNumericValue || 99.8}
          className="border-border bg-card"
        />
      </div>

      {/* 7. BUSINESS INSIGHTS & REVENUE ALERTS */}
      <DealerRevenueAlerts
        alerts={data.revenueAlerts}
        className="border-border bg-card"
      />
    </div>
  );
}
