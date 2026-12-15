"use client";

import * as React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DashboardChartPoint, DealerStationRevenueRanking } from "@/types/dashboard";
import { formatCurrency } from "@/lib/utils";

interface DealerRevenueTrendCardProps {
  trendByRange?: {
    today: DashboardChartPoint[];
    sevenDays: DashboardChartPoint[];
    thirtyDays: DashboardChartPoint[];
  };
  rankings?: DealerStationRevenueRanking[];
  fallbackData?: DashboardChartPoint[];
  className?: string;
}

type RangeOption = "today" | "sevenDays" | "thirtyDays";

export function DealerRevenueTrendCard({
  trendByRange,
  fallbackData = [],
  rankings = [],
  className,
}: DealerRevenueTrendCardProps) {
  const [selectedRange, setSelectedRange] = React.useState<RangeOption>("today");

  const activeData: DashboardChartPoint[] = React.useMemo(() => {
    if (trendByRange && trendByRange[selectedRange]) {
      return trendByRange[selectedRange];
    }
    return fallbackData;
  }, [trendByRange, selectedRange, fallbackData]);

  const ranges = [
    ["today", "Today"],
    ["sevenDays", "7 days"],
    ["thirtyDays", "30 days"],
  ] as const;
  const stations = new Map(rankings.map(station => [station.code, station]));
  const useShares = activeData.length > 0 && activeData.every(point => {
    const station = stations.get(point.label);
    return station && station.revenue === point.value && station.revenueSharePercent >= 0
      && station.revenueSharePercent <= 100;
  });
  const samePeriods = trendByRange && activeData.length > 0 && ranges.every(([key]) => {
    const series = trendByRange[key];
    return series?.length === activeData.length && series.every((point, index) =>
      point.label === activeData[index].label && point.value === activeData[index].value
    );
  });
  const peak = Math.max(0, ...activeData.map(point => Math.abs(point.value)));

  return (
    <Card className={className}>
      <CardHeader className="gap-2 p-5 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>Revenue by station</CardTitle>
          <div role="group" aria-label="Revenue period" className="flex rounded-lg bg-muted p-1">
            {ranges.map(([key, label]) => (
              <Button
                key={key}
                variant="ghost"
                size="sm"
                aria-pressed={selectedRange === key}
                className="h-8 px-2 text-xs aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-xs"
                onClick={() => setSelectedRange(key)}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>
        {samePeriods && <CardDescription>All three periods currently show the same station totals</CardDescription>}
      </CardHeader>
      <CardContent className="space-y-5 pt-2">
        {!activeData.length && (
          <p className="text-sm text-muted-foreground">No revenue to compare. Check the station filter or refresh the overview.</p>
        )}
        {activeData.map((point, index) => {
          const station = stations.get(point.label);
          const width = useShares && station ? station.revenueSharePercent : Math.abs(point.value) / (peak || 1) * 100;
          return (
            <div key={index} className="space-y-2" title={point.label}>
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span>{station?.name || point.label}</span>
                <span className="font-semibold">{formatCurrency(point.value)}</span>
              </div>
              <div aria-hidden="true" className="h-4 overflow-hidden rounded bg-muted">
                <div
                  className={point.value < 0 ? "h-full bg-destructive" : "h-full bg-primary"}
                  style={{ width: width + "%" }}
                />
              </div>
            </div>
          );
        })}
        {peak > 0 && (
          <div aria-hidden="true" className="meter-scale flex justify-between pt-3 text-xs text-muted-foreground">
            <span>{useShares ? "0%" : "₹0"}</span>
            {useShares && <span>Share of revenue</span>}
            <span>{useShares ? "100%" : formatCurrency(peak)}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
