"use client";

import * as React from "react";
import { Trophy, TrendingUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DealerStationRevenueRanking } from "@/types/dashboard";
import { formatCurrency } from "@/lib/utils";

interface DealerTopStationsRankProps {
  rankings?: DealerStationRevenueRanking[];
  onSelectStation?: (stationId: string) => void;
  className?: string;
}

export function DealerTopStationsRank({
  rankings = [],
  onSelectStation,
  className,
}: DealerTopStationsRankProps) {
  // Sort descending by revenue
  const topStations = React.useMemo(() => {
    return [...rankings].sort((a, b) => b.revenue - a.revenue);
  }, [rankings]);

  return (
    <Card className={className}>
      <CardHeader className="p-5 pb-3">
        <div className="flex flex-wrap gap-2 items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-primary" />
            <CardTitle className="text-base font-semibold text-foreground">
              Station ranking
            </CardTitle>
          </div>
          <Badge variant="outline" size="sm" className="font-mono">
            By revenue
          </Badge>
        </div>
        <CardDescription className="text-xs text-muted-foreground">
          Select a station to review its revenue
        </CardDescription>
      </CardHeader>

      <CardContent className="p-5 pt-1 space-y-3">
        {topStations.length === 0 ? (
          <div className="py-6 text-center text-xs text-muted-foreground">
            No station performance data available.
          </div>
        ) : (
          topStations.map((stn, index) => {
            const rank = index + 1;
            const isTop = rank === 1;

            return (
              <div
                key={stn.id}
                className="rounded-lg border border-border p-3 bg-card hover:border-primary/40 transition-colors flex flex-wrap gap-2 items-center justify-between cursor-pointer"
                onClick={() => onSelectStation?.(stn.id)}
              >
                <div className="flex min-w-0 items-center gap-3">
                  {/* Rank Badge */}
                  <div
                    className={`h-7 w-7 shrink-0 rounded-full flex items-center justify-center font-semibold text-xs ${
                      isTop
                        ? "bg-accent text-accent-foreground"
                        : rank === 2
                        ? "bg-slate-500/15 text-slate-600 dark:text-slate-300 border border-slate-500/30"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    #{rank}
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-foreground leading-tight flex flex-wrap items-center gap-1.5">
                      <button type="button" className="text-left hover:text-primary">{stn.name}</button>
                      {isTop && (
                        <Badge variant="success" size="sm" className="text-xs py-0 px-1">
                          Leader
                        </Badge>
                      )}
                    </h4>
                    <p className="text-xs text-muted-foreground font-mono">
                      {stn.location} • {stn.revenueSharePercent.toFixed(1)}% network share
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="font-mono text-xs font-semibold text-foreground block">
                    {formatCurrency(stn.revenue)}
                  </span>
                  <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 inline-flex items-center">
                    <TrendingUp className="h-2.5 w-2.5 mr-0.5" />
                    {stn.growthTrend}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
