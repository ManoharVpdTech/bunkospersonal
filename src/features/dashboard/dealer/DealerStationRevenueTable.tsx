"use client";

import * as React from "react";
import Link from "next/link";
import { Building2, ArrowUpDown, ChevronRight, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { DealerStationRevenueRanking } from "@/types/dashboard";
import { formatCurrency, formatVolume } from "@/lib/utils";

interface DealerStationRevenueTableProps {
  rankings?: DealerStationRevenueRanking[];
  selectedStationId?: string;
  onSelectStation?: (stationId: string) => void;
  className?: string;
}

export function DealerStationRevenueTable({
  rankings = [],
  selectedStationId,
  onSelectStation,
  className,
}: DealerStationRevenueTableProps) {
  const [sortAsc, setSortAsc] = React.useState(false);

  const sortedRankings = React.useMemo(() => {
    return [...rankings].sort((a, b) => {
      return sortAsc ? a.revenue - b.revenue : b.revenue - a.revenue;
    });
  }, [rankings, sortAsc]);

  return (
    <Card className={className}>
      <CardHeader className="p-5 pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              <CardTitle className="text-lg font-semibold text-foreground">
                Station performance
              </CardTitle>
            </div>
            <CardDescription className="text-xs text-muted-foreground">
              Select a station to focus the overview on its sales
            </CardDescription>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => setSortAsc(!sortAsc)}
            >
              <ArrowUpDown className="h-3 w-3" />
              <span>Revenue: {sortAsc ? "Low to High" : "High to Low"}</span>
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-5 pt-1">
        {rankings.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            No station revenue records found.
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block rounded-lg border border-border bg-card overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[240px]">Station</TableHead>
                    <TableHead className="text-right">Revenue</TableHead>
                    <TableHead className="text-center w-[160px]">Share</TableHead>
                    <TableHead className="text-right">Volume</TableHead>
                    <TableHead className="text-right">Transactions</TableHead>
                    <TableHead className="text-center">Trend</TableHead>
                    <TableHead className="text-right">Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedRankings.map((stn) => {
                    const isSelected = selectedStationId === stn.id;
                    return (
                      <TableRow
                        key={stn.id}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-muted/40"
                        }`}
                        onClick={() => onSelectStation?.(stn.id)}
                      >
                        <TableCell className="font-medium text-xs">
                          <div>
                            <button type="button" aria-pressed={isSelected} className="text-left text-sm font-semibold hover:text-primary">{stn.name}</button>
                            <p className="text-xs text-muted-foreground font-mono">
                              {stn.code} • {stn.location}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell className="text-right text-sm tabular-nums font-semibold text-foreground">
                          {formatCurrency(stn.revenue)}
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs font-mono text-muted-foreground">
                              <span>{stn.revenueSharePercent.toFixed(1)}%</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                              <div
                                className="h-full bg-primary rounded-full transition-colors"
                                style={{ width: `${Math.min(stn.revenueSharePercent, 100)}%` }}
                              />
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-right text-sm tabular-nums text-muted-foreground">
                          {formatVolume(stn.volumeLitres)}
                        </TableCell>
                        <TableCell className="text-right text-sm tabular-nums text-muted-foreground">
                          {stn.transactionCount.toLocaleString("en-IN")}
                        </TableCell>
                        <TableCell className="text-center">
                          <span
                            className={`inline-flex items-center text-xs font-semibold ${
                              stn.trendDirection === "up"
                                ? "text-emerald-600 dark:text-emerald-400"
                                : stn.trendDirection === "down"
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-muted-foreground"
                            }`}
                          >
                            {stn.trendDirection === "up" && <TrendingUp className="h-3 w-3 mr-0.5" />}
                            {stn.trendDirection === "down" && <TrendingDown className="h-3 w-3 mr-0.5" />}
                            {stn.trendDirection === "neutral" && <Minus className="h-3 w-3 mr-0.5" />}
                            {stn.growthTrend}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            asChild
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Link href={`/dealer/analytics?stationId=${stn.id}`}>
                              Analytics
                              <ChevronRight className="h-3 w-3" />
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Card List View (<768px) */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {sortedRankings.map((stn) => (
                <div
                  key={stn.id}
                  className="rounded-lg border border-border p-4 space-y-3 bg-card"
                  onClick={() => onSelectStation?.(stn.id)}
                >
                  <div className="flex flex-wrap gap-2 items-start justify-between">
                    <div>
                      <button type="button" className="text-left text-sm font-semibold text-foreground" aria-pressed={selectedStationId === stn.id}>{stn.name}</button>
                      <p className="text-xs text-muted-foreground font-mono">
                        {stn.code} • {stn.location}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold text-foreground">
                      {formatCurrency(stn.revenue)}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-muted-foreground font-mono">
                      <span>Share of Total:</span>
                      <span className="font-semibold text-foreground">{stn.revenueSharePercent.toFixed(1)}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-colors"
                        style={{ width: `${Math.min(stn.revenueSharePercent, 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-border/50 text-center font-mono text-xs">
                    <div>
                      <span className="text-xs text-muted-foreground block">Volume</span>
                      <span className="font-semibold">{formatVolume(stn.volumeLitres)}</span>
                    </div>
                    <div>
                      <span className="text-xs text-muted-foreground block">Transactions</span>
                      <span className="font-semibold">{stn.transactionCount}</span>
                    </div>
                    <div>
                      <span className="text-xs text-muted-foreground block">Trend</span>
                      <span className="font-semibold text-emerald-600">{stn.growthTrend}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
