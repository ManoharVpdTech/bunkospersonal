"use client";

import * as React from "react";
import {
  Database,
  MapPin,
  Clock,
  Pencil,
  PowerOff,
  CheckCircle2,
  Droplets,
  Layers,
  Info,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status/StatusBadge";
import { NozzleBadge } from "@/features/dispensers/components/NozzleBadge";
import { FuelTank } from "@/types/tank";
import { formatVolume } from "@/lib/utils";

interface TankDetailsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tank: FuelTank | null;
  stationName: string;
  onEdit: (tank: FuelTank) => void;
  onToggleStatus: (tank: FuelTank) => void;
}

export function TankDetailsSheet({
  open,
  onOpenChange,
  tank,
  stationName,
  onEdit,
  onToggleStatus,
}: TankDetailsSheetProps) {
  if (!tank) return null;

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }).format(date);
    } catch {
      return dateStr;
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="sm:max-w-md w-full overflow-y-auto p-6 space-y-6">
        {/* Header */}
        <SheetHeader className="space-y-2 text-left">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Database className="h-5 w-5" />
              </div>
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-muted text-foreground border border-border">
                {tank.tankNumber}
              </span>
            </div>
            <StatusBadge status={tank.status} size="sm" />
          </div>

          <div>
            <SheetTitle className="text-lg font-semibold text-foreground">
              {tank.name}
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground flex items-center gap-1.5 mt-1">
              <span
                className={`h-2 w-2 rounded-full ${
                  tank.operatingStatus === "Open"
                    ? "bg-emerald-500"
                    : tank.operatingStatus === "Maintenance"
                    ? "bg-amber-500"
                    : "bg-slate-400"
                }`}
              />
              <span>Operational State: {tank.operatingStatus}</span>
            </SheetDescription>
          </div>
        </SheetHeader>

        {/* Primary Details Grid */}
        <div className="space-y-4 text-xs">
          {/* Fuel Grade Stored */}
          <div className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-2">
            <h4 className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
              <Layers className="h-3.5 w-3.5 text-primary" />
              <span>Assigned Fuel Grade</span>
            </h4>
            <div className="space-y-1.5 pl-5">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Product:</span>
                <div className="flex items-center gap-1.5">
                  <NozzleBadge fuelType={tank.fuelType} size="sm" />
                  <span className="text-foreground font-medium">{tank.fuelType.name}</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Product Code:</span>
                <span className="font-mono text-foreground font-semibold">{tank.fuelType.code}</span>
              </div>
            </div>
          </div>

          {/* Storage Capacity */}
          <div className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-2">
            <h4 className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
              <Droplets className="h-3.5 w-3.5 text-primary" />
              <span>Storage & Safe Filling Capacity</span>
            </h4>
            <div className="space-y-1.5 text-muted-foreground pl-5">
              <div className="flex items-center justify-between">
                <span>Safe Nominal Capacity:</span>
                <span className="font-mono text-foreground font-semibold text-sm">
                  {formatVolume(tank.capacity)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Tank Type:</span>
                <span className="text-foreground font-medium">Underground Storage Tank (UST)</span>
              </div>
              <div className="flex items-center justify-between">
                <span>System Tank ID:</span>
                <span className="font-mono text-xs text-muted-foreground">
                  {tank.id}
                </span>
              </div>
            </div>
          </div>

          {/* Assigned Station Context */}
          <div className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-2">
            <h4 className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
              <MapPin className="h-3.5 w-3.5 text-primary" />
              <span>Assigned Fuel Station</span>
            </h4>
            <div className="space-y-1 text-muted-foreground pl-5">
              <p className="text-foreground font-medium">{stationName}</p>
              <p className="font-mono text-xs text-muted-foreground">
                Station ID: {tank.stationId}
              </p>
            </div>
          </div>

          {/* Timestamps */}
          <div className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-2">
            <h4 className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
              <Clock className="h-3.5 w-3.5 text-primary" />
              <span>Audit & Timeline</span>
            </h4>
            <div className="space-y-1.5 text-muted-foreground pl-5">
              <div className="flex items-center justify-between">
                <span>Created On:</span>
                <span className="text-foreground">{formatDate(tank.createdAt)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Last Updated:</span>
                <span className="text-foreground">{formatDate(tank.updatedAt)}</span>
              </div>
            </div>
          </div>

          {/* Future Modules Context Note */}
          <div className="p-3 rounded-md bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-800 text-sky-900 dark:text-sky-200 space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-xs">
              <Info className="h-3.5 w-3.5 shrink-0" />
              <span>Downstream Operational Modules</span>
            </div>
            <p className="text-xs leading-relaxed text-sky-800/90 dark:text-sky-300">
              Daily physical dip rod measurements, tanker decantation intake, and inventory
              variance reconciliation will be linked to this tank in the upcoming Fuel Inventory module.
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="pt-4 border-t border-border flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onOpenChange(false);
              onEdit(tank);
            }}
            className="flex-1 h-9 gap-1.5 text-xs"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit Tank</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onOpenChange(false);
              onToggleStatus(tank);
            }}
            className={`h-9 gap-1.5 text-xs ${
              tank.status === "Active"
                ? "text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-rose-200 dark:border-rose-900"
                : "text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900"
            }`}
          >
            {tank.status === "Active" ? (
              <>
                <PowerOff className="h-3.5 w-3.5" />
                <span>Deactivate</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Activate</span>
              </>
            )}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
