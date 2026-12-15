"use client";

import * as React from "react";
import { Fuel, Droplets } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TankInventorySummary } from "@/types/dashboard";
import { formatVolume } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface TankStatusCardProps {
  tanks: TankInventorySummary[];
  title?: string;
  description?: string;
  className?: string;
}

export function TankStatusCard({
  tanks,
  title = "Underground Fuel Storage Tanks",
  description = "Calibrated dip rod levels, current volume, and water sensor readings.",
  className,
}: TankStatusCardProps) {
  return (
    <Card className={cn("min-w-0 border-border bg-card", className)}>
      <CardHeader className="p-4 pb-2">
        <div className="flex min-w-0 items-start justify-between gap-2">
          <div className="flex min-w-0 items-start gap-2">
            <Fuel className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <CardTitle className="min-w-0 flex-1 text-sm font-semibold leading-5 text-foreground">
              {title}
            </CardTitle>
          </div>
          <span className="shrink-0 whitespace-nowrap text-xs text-muted-foreground font-mono">
            {tanks.length} Tanks
          </span>
        </div>
        {description && (
          <CardDescription className="break-words text-xs leading-5 text-muted-foreground">
            {description}
          </CardDescription>
        )}
      </CardHeader>

      <CardContent className="p-4 pt-2">
        <div className="grid min-w-0 grid-cols-1 gap-3.5">
          {tanks.map((tank) => {
            const isLow = tank.percentageFull < 40;
            const isCritical = tank.percentageFull < 20;

            return (
              <div
                key={tank.id}
                className="min-w-0 overflow-hidden rounded-lg border border-border bg-muted/20 p-3 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-1">
                  <div className="min-w-0">
                    <p title={tank.tankName} className="line-clamp-2 break-words text-xs font-semibold leading-tight text-foreground">
                      {tank.tankName}
                    </p>
                    <p className="break-words pt-1 text-xs font-mono text-muted-foreground">
                      {tank.fuelGrade}
                    </p>
                  </div>

                  <Badge
                    variant={
                      tank.status === "Normal"
                        ? "success"
                        : tank.status === "Low"
                        ? "warning"
                        : "destructive"
                    }
                    size="sm"
                  >
                    {tank.status}
                  </Badge>
                </div>

                {/* Progress Bar for Tank Level */}
                <div className="space-y-1">
                  <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-xs font-mono tabular-nums">
                    <span className="min-w-0 break-words font-semibold text-foreground">
                      {formatVolume(tank.currentVolumeLitres)}
                    </span>
                    <span className="min-w-0 break-words text-muted-foreground">
                      {tank.percentageFull.toFixed(1)}% of {formatVolume(tank.capacityLitres)}
                    </span>
                  </div>

                  <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className={cn(
                        "h-full rounded-full transition-colors duration-300",
                        isCritical
                          ? "bg-rose-500"
                          : isLow
                          ? "bg-amber-500"
                          : "bg-emerald-600"
                      )}
                      style={{ width: `${Math.min(tank.percentageFull, 100)}%` }}
                    />
                  </div>
                </div>

                {/* Dip Rod measurement details */}
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-t border-border/40 pt-2 text-xs text-muted-foreground font-mono">
                  <span className="whitespace-nowrap">Dip: {tank.lastDipCm} cm</span>
                  <span className="flex min-w-0 items-center gap-0.5 whitespace-nowrap">
                    <Droplets className="h-3 w-3 shrink-0 text-sky-600" />
                    Water: {tank.waterLevelMm} mm
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
