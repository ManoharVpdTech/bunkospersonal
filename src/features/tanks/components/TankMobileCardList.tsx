"use client";

import * as React from "react";
import {
  Database,
  Droplets,
  Eye,
  Pencil,
  PowerOff,
  CheckCircle2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status/StatusBadge";
import { NozzleBadge } from "@/features/dispensers/components/NozzleBadge";
import { FuelTank } from "@/types/tank";
import { formatVolume } from "@/lib/utils";

interface TankMobileCardListProps {
  tanks: FuelTank[];
  onViewTank: (tank: FuelTank) => void;
  onEditTank: (tank: FuelTank) => void;
  onToggleStatus: (tank: FuelTank) => void;
}

export function TankMobileCardList({
  tanks,
  onViewTank,
  onEditTank,
  onToggleStatus,
}: TankMobileCardListProps) {
  return (
    <div className="space-y-3 sm:hidden">
      {tanks.map((tank) => (
        <Card
          key={tank.id}
          className="border-border bg-card shadow-2xs hover:border-primary/40 transition-colors"
        >
          <CardContent className="p-4 space-y-3">
            {/* Header: Tank ID, Name, Status */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <Database className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-semibold px-1.5 py-0.5 rounded bg-muted text-foreground border border-border">
                      {tank.tankNumber}
                    </span>
                    <h3 className="text-sm font-semibold text-foreground truncate max-w-[160px]">
                      {tank.name}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          tank.operatingStatus === "Open"
                            ? "bg-emerald-500"
                            : tank.operatingStatus === "Maintenance"
                            ? "bg-amber-500"
                            : "bg-slate-400"
                        }`}
                      />
                      {tank.operatingStatus}
                    </span>
                  </div>
                </div>
              </div>
              <StatusBadge status={tank.status} size="sm" />
            </div>

            {/* Fuel Grade & Capacity Bar */}
            <div className="flex items-center justify-between p-2.5 rounded bg-muted/40 border border-border/50 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">Fuel:</span>
                <NozzleBadge fuelType={tank.fuelType} size="sm" />
              </div>
              <div className="flex items-center gap-1 font-mono text-xs font-semibold text-foreground">
                <Droplets className="h-3 w-3 text-sky-600" />
                <span>{formatVolume(tank.capacity)}</span>
              </div>
            </div>

            {/* Mobile Actions Bar */}
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/50">
              <Button
                variant="outline"
                size="sm"
                className="flex-1 h-8 text-xs gap-1.5"
                onClick={() => onViewTank(tank)}
                aria-label={`View details for ${tank.tankNumber}`}
              >
                <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Details</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-1 h-8 text-xs gap-1.5"
                onClick={() => onEditTank(tank)}
                aria-label={`Edit ${tank.tankNumber}`}
              >
                <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Edit</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className={`h-8 px-2.5 text-xs ${
                  tank.status === "Active"
                    ? "text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    : "text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                }`}
                onClick={() => onToggleStatus(tank)}
                aria-label={
                  tank.status === "Active"
                    ? `Deactivate ${tank.tankNumber}`
                    : `Activate ${tank.tankNumber}`
                }
              >
                {tank.status === "Active" ? (
                  <PowerOff className="h-3.5 w-3.5" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
