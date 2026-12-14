"use client";

import * as React from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FuelInventory, InventoryMovement } from "@/types/inventory";
import { FuelStation } from "@/types/station";
import { FuelTank } from "@/types/tank";
import { ManagedUser } from "@/types/user";
import { InventoryStatusBadge } from "./InventoryStatusBadge";
import {
  Fuel,
  Building2,
  Calendar,
  Layers,
  ArrowDownLeft,
  ArrowUpRight,
  SlidersHorizontal,
  Info,
  Clock,
  User,
} from "lucide-react";

interface InventoryDetailsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  inventory: FuelInventory | null;
  movements: InventoryMovement[];
  stationMap: Map<string, FuelStation>;
  tankMap: Map<string, FuelTank>;
  userMap: Map<string, ManagedUser>;
  onRequestAdjustment?: (inventory: FuelInventory) => void;
  isManager?: boolean;
}

export function InventoryDetailsSheet({
  open,
  onOpenChange,
  inventory,
  movements,
  stationMap,
  tankMap,
  userMap,
  onRequestAdjustment,
  isManager = false,
}: InventoryDetailsSheetProps) {
  if (!inventory) return null;

  const tank = tankMap.get(inventory.tankId);
  const station = stationMap.get(inventory.stationId);

  const tankMovements = movements.filter((m) => m.tankId === inventory.tankId);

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
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader className="pb-4 border-b border-border">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                <Fuel className="h-5 w-5" />
              </div>
              <div>
                <SheetTitle className="text-lg">
                  {tank?.tankNumber || inventory.tankId}
                </SheetTitle>
                <SheetDescription className="text-xs">
                  {station?.name || inventory.stationId} • {inventory.fuelType.name}
                </SheetDescription>
              </div>
            </div>
            <InventoryStatusBadge status={inventory.stockStatus} />
          </div>
        </SheetHeader>

        <div className="flex flex-col gap-6 py-6">
          {/* Tank Specifications Card */}
          <div className="rounded-lg border border-border bg-card p-4 flex flex-col gap-3">
            <h4 className="text-xs font-semibold tracking-normal text-muted-foreground flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-primary" />
              Tank Specifications
            </h4>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-muted-foreground">Tank Name:</span>
                <p className="font-medium text-foreground mt-0.5">
                  {tank?.name || "Underground Storage Tank"}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Fuel Grade:</span>
                <p className="font-medium text-foreground mt-0.5">
                  {inventory.fuelType.name} ({inventory.fuelType.code})
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Nominal Capacity:</span>
                <p className="font-mono font-semibold text-foreground mt-0.5">
                  {formatVol(inventory.tankCapacity)}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Operating Status:</span>
                <div className="mt-0.5">
                  <Badge variant="outline" className="text-xs">
                    {tank?.operatingStatus || "Open"}
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          {/* Current Stock Gauge & Fill Level */}
          <div className="rounded-lg border border-border bg-muted/30 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold tracking-normal text-muted-foreground">
                Stock Fill Level
              </h4>
              <span className="font-mono text-sm font-semibold text-foreground">
                {inventory.stockLevelPercentage.toFixed(1)}%
              </span>
            </div>

            <div className="w-full bg-secondary h-3.5 rounded-full overflow-hidden">
              <div
                className={`h-full transition-colors ${getProgressColor(inventory.stockStatus)}`}
                style={{
                  width: `${Math.min(100, Math.max(0, inventory.stockLevelPercentage))}%`,
                }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs pt-1">
              <div className="bg-card p-2.5 rounded border border-border/50">
                <span className="text-muted-foreground">Current Stock Volume:</span>
                <p className="font-mono text-base font-semibold text-foreground mt-0.5">
                  {formatVol(inventory.closingStock)}
                </p>
              </div>
              <div className="bg-card p-2.5 rounded border border-border/50">
                <span className="text-muted-foreground">Available Headspace:</span>
                <p className="font-mono text-base font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {formatVol(inventory.availableCapacity)}
                </p>
              </div>
            </div>
          </div>

          {/* PRD Inventory Formula Breakdown */}
          <div className="rounded-lg border border-border bg-card p-4 flex flex-col gap-3">
            <h4 className="text-xs font-semibold tracking-normal text-muted-foreground flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-primary" />
              Stock Calculation Position
            </h4>

            <div className="flex flex-col gap-2 divide-y divide-border/50 text-xs">
              <div className="flex items-center justify-between pt-1">
                <span className="text-muted-foreground">Opening Stock</span>
                <span className="font-mono font-semibold text-foreground">
                  {formatVol(inventory.openingStock)}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-muted-foreground flex items-center gap-1">
                  <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-500" />
                  Fuel Received (+)
                </span>
                <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                  +{formatVol(inventory.fuelReceived)}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-muted-foreground flex items-center gap-1">
                  <ArrowUpRight className="h-3.5 w-3.5 text-rose-500" />
                  Fuel Dispensed (−)
                </span>
                <span className="font-mono font-semibold text-rose-600 dark:text-rose-400">
                  −{formatVol(inventory.fuelDispensed)}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-muted-foreground flex items-center gap-1">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-amber-500" />
                  Approved Adjustments (±)
                </span>
                <span
                  className={`font-mono font-semibold ${
                    inventory.adjustments > 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : inventory.adjustments < 0
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-muted-foreground"
                  }`}
                >
                  {inventory.adjustments > 0
                    ? `+${formatVol(inventory.adjustments)}`
                    : inventory.adjustments < 0
                    ? `−${formatVol(Math.abs(inventory.adjustments))}`
                    : "0 L"}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2.5 font-semibold text-sm bg-muted/30 px-2 py-1.5 rounded">
                <span className="text-foreground">Closing Stock (=)</span>
                <span className="font-mono text-primary">
                  {formatVol(inventory.closingStock)}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-1.5 p-2 bg-muted/40 rounded text-xs text-muted-foreground mt-1">
              <Info className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
              <span>
                Authoritative physical closing stock is calculated per PRD standard:
                Opening + Received − Dispensed ± Approved Adjustments.
              </span>
            </div>
          </div>

          {/* Recent Tank Physical Movements */}
          <div className="flex flex-col gap-3">
            <h4 className="text-xs font-semibold tracking-normal text-muted-foreground flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-primary" />
              Recent Movements ({tankMovements.length})
            </h4>

            {tankMovements.length === 0 ? (
              <p className="text-xs text-muted-foreground py-3 text-center border border-dashed rounded-lg">
                No recent movements recorded for this tank.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {tankMovements.map((mov) => {
                  const recorder = userMap.get(mov.recordedBy);
                  return (
                    <div
                      key={mov.id}
                      className="flex items-center justify-between p-3 rounded-lg border border-border bg-card text-xs"
                    >
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1.5 font-medium">
                          <Badge
                            variant="outline"
                            className={`text-xs px-1.5 py-0 ${
                              mov.movementType === "RECEIPT"
                                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                : mov.movementType === "DISPENSING"
                                ? "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                                : "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                            }`}
                          >
                            {mov.movementType}
                          </Badge>
                          <span className="text-muted-foreground">
                            {mov.reason || mov.referenceId || "Movement"}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(mov.recordedAt).toLocaleString("en-IN", {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                          <span className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            {recorder?.fullName || mov.recordedBy}
                          </span>
                        </div>
                      </div>

                      <div className="text-right font-mono font-semibold">
                        <span
                          className={
                            mov.quantity > 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }
                        >
                          {mov.quantity > 0
                            ? `+${mov.quantity.toLocaleString()}`
                            : mov.quantity.toLocaleString()}{" "}
                          L
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Action Footer */}
          {isManager && onRequestAdjustment && (
            <div className="pt-2 border-t border-border flex justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onOpenChange(false);
                  onRequestAdjustment(inventory);
                }}
                className="w-full"
              >
                <SlidersHorizontal className="h-4 w-4 mr-1.5" />
                Request Stock Adjustment for Tank
              </Button>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
