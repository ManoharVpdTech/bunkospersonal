"use client";

import * as React from "react";
import { RefreshCw, Fuel, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface DashboardHeaderProps {
  title: string;
  description?: string;
  stationName?: string;
  stationCode?: string;
  dateRangeText?: string;
  lastRefreshedAt?: string;
  isRefreshing?: boolean;
  onRefresh?: () => void;
  actions?: React.ReactNode;
  className?: string;
}

export function DashboardHeader({
  title,
  description,
  stationName,
  stationCode,
  dateRangeText = "Today (Live)",
  lastRefreshedAt,
  isRefreshing = false,
  onRefresh,
  actions,
  className,
}: DashboardHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between",
        className
      )}
    >
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {title}
          </h1>

          {stationName && (
            <Badge variant="outline" size="sm" className="gap-1 font-medium flex-wrap whitespace-normal max-w-full bg-card">
              <Fuel className="h-3 w-3 text-primary" />
              <span>{stationName}</span>
              {stationCode && <span className="font-mono text-muted-foreground">({stationCode})</span>}
            </Badge>
          )}

          {dateRangeText && (
            <Badge variant="secondary" size="sm" className="gap-1 font-medium">
              <Calendar className="h-3 w-3 text-muted-foreground" />
              <span>{dateRangeText}</span>
            </Badge>
          )}
        </div>

        {description && (
          <p className="text-xs text-muted-foreground sm:text-sm">
            {description}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
        {lastRefreshedAt && (
          <span className="text-xs text-muted-foreground hidden md:inline">
            Updated {lastRefreshedAt}
          </span>
        )}

        {onRefresh && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="h-10 gap-2 text-sm bg-card hover:bg-muted"
            aria-label="Refresh Dashboard Data"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin text-primary")} />
            <span>{isRefreshing ? "Refreshing..." : "Refresh"}</span>
          </Button>
        )}

        {actions}
      </div>
    </div>
  );
}
