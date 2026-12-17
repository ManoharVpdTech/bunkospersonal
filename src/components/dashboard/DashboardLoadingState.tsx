"use client";

import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";

interface DashboardLoadingStateProps {
  kpiColumns?: 3 | 4 | 5 | 6;
  kpiCount?: number;
}

export function DashboardLoadingState({
  kpiColumns = 4,
  kpiCount = 4,
}: DashboardLoadingStateProps = {}) {
  const gridColsClass =
    kpiColumns === 3
      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
      : kpiColumns === 5
      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
      : kpiColumns === 6
      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
      : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4";

  return (
    <div className="space-y-6">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-border/70">
        <div className="space-y-2">
          <Skeleton className="h-7 w-64 max-w-full" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <Skeleton className="h-8 w-24" />
      </div>

      {/* KPI Grid Skeleton */}
      <div className={`grid ${gridColsClass} gap-4`}>
        {Array.from({ length: kpiCount }).map((_, idx) => (
          <Card key={idx} className="border-border">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-7 w-7 rounded-md" />
              </div>
              <Skeleton className="h-7 w-3/4" />
              <Skeleton className="h-3 w-1/3" />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Content Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-border">
            <CardContent className="p-5 space-y-4">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-48 w-full" />
            </CardContent>
          </Card>
        </div>
        <div className="space-y-6">
          <Card className="border-border">
            <CardContent className="p-5 space-y-3">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
