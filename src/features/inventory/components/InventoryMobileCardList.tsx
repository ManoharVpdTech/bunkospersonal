"use client";

import * as React from "react";
import { Fuel, Eye, SlidersHorizontal } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FuelInventory } from "@/types/inventory";
import { FuelStation } from "@/types/station";
import { FuelTank } from "@/types/tank";
import { InventoryStatusBadge } from "./InventoryStatusBadge";

interface InventoryMobileCardListProps {
  inventories: FuelInventory[];
  stationMap: Map<string, FuelStation>;
  tankMap: Map<string, FuelTank>;
  onViewDetails: (inventory: FuelInventory) => void;
  onRequestAdjustment?: (inventory: FuelInventory) => void;
  isManager?: boolean;
}

export function InventoryMobileCardList({
  inventories,
  stationMap,
  tankMap,
  onViewDetails,
  onRequestAdjustment,
  isManager = false,
}: InventoryMobileCardListProps) {
  const formatVol = (litres: number) => {
    return `${litres.toLocaleString("en-IN")} L`;
  };

  const getProgressColor = (status: FuelInventory["stockStatus"]) => {
    switch (status) {
      case "Critical":
        return "bg-rose-500";
      case "Low":
        return "bg-amber-500";
      case "Unavailable":
        return "bg-slate-400";
      default:
        return "bg-emerald-500";
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {inventories.map((inv) => {
        const tank = tankMap.get(inv.tankId);
        const station = stationMap.get(inv.stationId);

        return (
          <Card key={inv.id} className="border-border shadow-sm overflow-hidden">
            <CardContent className="p-4 flex flex-col gap-3">
              {/* Header: Tank, Fuel Type & Status */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-md bg-primary/10 flex items-center justify-center text-primary shrink-0">
                    <Fuel className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground text-sm flex items-center gap-1.5">
                      {tank?.tankNumber || inv.tankId}
                      <span className="text-xs font-normal text-muted-foreground">
                        • {station?.name || inv.stationId}
                      </span>
                    </h4>
                    <p className="text-xs text-muted-foreground font-mono">
                      {inv.fuelType.name} ({inv.fuelType.code})
                    </p>
                  </div>
                </div>
                <InventoryStatusBadge status={inv.stockStatus} />
              </div>

              {/* Progress Bar & Percent */}
              <div className="flex flex-col gap-1.5 bg-muted/40 p-2.5 rounded-md">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-foreground">
                    {formatVol(inv.closingStock)}
                  </span>
                  <span className="font-mono text-muted-foreground">
                    {inv.stockLevelPercentage.toFixed(1)}% of {formatVol(inv.tankCapacity)}
                  </span>
                </div>
                <div className="w-full bg-secondary h-2.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-colors ${getProgressColor(inv.stockStatus)}`}
                    style={{
                      width: `${Math.min(100, Math.max(0, inv.stockLevelPercentage))}%`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground pt-0.5">
                  <span>Available: {formatVol(inv.availableCapacity)}</span>
                  <span>
                    Updated: {new Date(inv.lastUpdatedAt).toLocaleDateString("en-IN")}
                  </span>
                </div>
              </div>

              {/* Quick Formula Row */}
              <div className="flex items-center justify-between text-xs font-mono text-muted-foreground bg-card border border-border/50 px-2 py-1.5 rounded">
                <span>Op: {inv.openingStock.toLocaleString()}</span>
                {inv.fuelReceived > 0 && (
                  <span className="text-emerald-600 dark:text-emerald-400">
                    +{inv.fuelReceived.toLocaleString()}
                  </span>
                )}
                {inv.fuelDispensed > 0 && (
                  <span className="text-rose-600 dark:text-rose-400">
                    -{inv.fuelDispensed.toLocaleString()}
                  </span>
                )}
                {inv.adjustments !== 0 && (
                  <span className="text-amber-600 dark:text-amber-400">
                    {inv.adjustments > 0 ? `+${inv.adjustments}` : inv.adjustments}
                  </span>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-1 border-t border-border/50">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onViewDetails(inv)}
                  className="flex-1 h-8 text-xs"
                >
                  <Eye className="h-3.5 w-3.5 mr-1" />
                  View Details
                </Button>
                {isManager && onRequestAdjustment && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onRequestAdjustment(inv)}
                    className="h-8 px-2 text-xs"
                    title="Request Adjustment"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 mr-1" />
                    Adjust
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
