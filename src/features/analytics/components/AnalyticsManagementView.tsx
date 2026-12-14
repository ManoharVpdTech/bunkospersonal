import * as React from "react";
import { useAnalytics } from "../hooks/useAnalytics";
import { AnalyticsFilterBar } from "./AnalyticsFilterBar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, TrendingUp, Droplets, Receipt, Banknote } from "lucide-react";
import { MetricCard } from "@/components/common/MetricCard";
import { DashboardChartCard } from "@/components/dashboard/DashboardChartCard";

export function AnalyticsManagementView() {
  const {
    filter,
    handleFilter,
    data,
    loading,
    error,
    stations,
    isDealer,
    refresh
  } = useAnalytics();

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error Loading Analytics</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <AnalyticsFilterBar
        filter={filter}
        onFilterChange={handleFilter}
        stations={stations}
        isDealer={isDealer}
        onRefresh={refresh}
        loading={loading}
      />
      
      {loading || !data ? (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map(i => <div key={i} className="h-24 bg-muted/50 animate-pulse rounded-xl" />)}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-64 bg-muted/50 animate-pulse rounded-xl" />
            <div className="h-64 bg-muted/50 animate-pulse rounded-xl" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => <div key={i} className="h-48 bg-muted/50 animate-pulse rounded-xl" />)}
          </div>
        </div>
      ) : (
        <div className="space-y-6 animate-in fade-in duration-500">
          
          {/* Key Metrics Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              title="Total Sales"
              value={`₹${data.metrics.totalSales.toLocaleString('en-IN')}`}
              icon={<Banknote className="h-4 w-4 text-emerald-500" />}
              change={{ value: 12.5, label: "vs prev period", trend: "up" }}
            />
            <MetricCard
              title="Fuel Dispensed"
              value={`${data.metrics.totalDispensed.toLocaleString('en-IN')} L`}
              icon={<Droplets className="h-4 w-4 text-primary" />}
              change={{ value: 8.2, label: "vs prev period", trend: "up" }}
            />
            <MetricCard
              title="Open Reconciliations"
              value={data.metrics.openReconciliations}
              icon={<AlertCircle className="h-4 w-4 text-rose-500" />}
              badge={data.metrics.openReconciliations > 0 ? { text: "Action Needed", variant: "error" } : undefined}
            />
            <MetricCard
              title="Active Shifts"
              value={data.metrics.activeShifts}
              icon={<TrendingUp className="h-4 w-4 text-primary" />}
            />
          </div>

          {/* Primary Trend Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <DashboardChartCard
              title={data.salesTrend.title}
              description="Gross sales across selected scope"
              data={data.salesTrend.data}
              type={data.salesTrend.type}
              valuePrefix={data.salesTrend.valuePrefix}
              valueSuffix={data.salesTrend.valueSuffix}
              height={220}
              className="shadow-sm"
            />
            <DashboardChartCard
              title={data.dispensingTrend.title}
              description="Volume dispensed across selected scope"
              data={data.dispensingTrend.data}
              type={data.dispensingTrend.type}
              valuePrefix={data.dispensingTrend.valuePrefix}
              valueSuffix={data.dispensingTrend.valueSuffix}
              height={220}
              className="shadow-sm"
            />
          </div>

          {/* Distribution Breakdowns (using simplified bar chart views for distributions since we don't have donut) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <DashboardChartCard
              title="Payment Methods"
              data={data.paymentDistribution.map(d => ({ label: d.category, value: d.value }))}
              type="bar"
              height={150}
              valueSuffix="%"
              className="shadow-sm"
            />
            <DashboardChartCard
              title="Inventory Levels"
              data={data.inventoryLevels.map(d => ({ label: d.category, value: d.value }))}
              type="bar"
              height={150}
              valueSuffix=" L"
              className="shadow-sm"
            />
            <DashboardChartCard
              title="Reconciliation Status"
              data={data.reconciliationStatusDistribution.map(d => ({ label: d.category, value: d.value }))}
              type="bar"
              height={150}
              className="shadow-sm"
            />
          </div>
        </div>
      )}
    </div>
  );
}
