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
    <Card className={cn("border-border bg-card", className)}>
      <CardHeader className="p-4 pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Fuel className="h-4 w-4 text-primary" />
            <CardTitle className="text-sm font-semibold text-foreground">{title}</CardTitle>
          </div>
          <span className="text-xs text-muted-foreground font-mono">
            {tanks.length} Tanks
          </span>
        </div>
        {description && <CardDescription className="text-xs text-muted-foreground">{description}</CardDescription>}
      </CardHeader>

      <CardContent className="p-4 pt-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {tanks.map((tank) => {
            const isLow = tank.percentageFull < 40;
            const isCritical = tank.percentageFull < 20;

            return (
              <div
                key={tank.id}
                className="p-3 rounded-lg border border-border bg-muted/20 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-1">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground leading-none truncate">
                      {tank.tankName}
                    </p>
                    <p className="text-xs font-mono text-muted-foreground pt-1">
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
                  <div className="flex justify-between text-xs font-mono">
                    <span className="font-semibold text-foreground">
                      {formatVolume(tank.currentVolumeLitres)}
                    </span>
                    <span className="text-muted-foreground">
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
                <div className="flex items-center justify-between text-xs text-muted-foreground pt-1 border-t border-border/40 font-mono">
                  <span>Dip: {tank.lastDipCm} cm</span>
                  <span className="flex items-center gap-0.5">
                    <Droplets className="h-3 w-3 text-sky-600" />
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
