"use client";

import * as React from "react";
import {
  Fuel,
  MapPin,
  Clock,
  Pencil,
  Plus,
  PowerOff,
  CheckCircle2,
  Zap,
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
import { FuelDispenser, FuelNozzle } from "@/types/dispenser";
import { FuelTank } from "@/types/tank";
import { NozzleRow } from "./NozzleRow";

interface DispenserDetailsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dispenser: FuelDispenser | null;
  tankMap?: Map<string, FuelTank>;
  stationName: string;
  onEdit: (dispenser: FuelDispenser) => void;
  onToggleStatus: (dispenser: FuelDispenser) => void;
  onAddNozzle: (dispenser: FuelDispenser) => void;
  onEditNozzle: (dispenser: FuelDispenser, nozzle: FuelNozzle) => void;
  onToggleNozzleStatus: (dispenser: FuelDispenser, nozzle: FuelNozzle) => void;
}

export function DispenserDetailsSheet({
  open,
  onOpenChange,
  dispenser,
  tankMap,
  stationName,
  onEdit,
  onToggleStatus,
  onAddNozzle,
  onEditNozzle,
  onToggleNozzleStatus,
}: DispenserDetailsSheetProps) {
  if (!dispenser) return null;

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
                <Fuel className="h-5 w-5" />
              </div>
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-muted text-foreground border border-border">
                {dispenser.dispenserNumber}
              </span>
            </div>
            <StatusBadge status={dispenser.status} size="sm" />
          </div>

          <div>
            <SheetTitle className="text-lg font-semibold text-foreground">
              {dispenser.name}
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground flex items-center gap-1.5 mt-1">
              <span
                className={`h-2 w-2 rounded-full ${
                  dispenser.operatingStatus === "Open"
                    ? "bg-emerald-500"
                    : dispenser.operatingStatus === "Maintenance"
                    ? "bg-amber-500"
                    : "bg-slate-400"
                }`}
              />
              <span>Operational State: {dispenser.operatingStatus}</span>
            </SheetDescription>
          </div>
        </SheetHeader>

        {/* Hardware & Location Information */}
        <div className="space-y-4 text-xs">
          {/* Station Context */}
          <div className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-2">
            <h4 className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
              <MapPin className="h-3.5 w-3.5 text-primary" />
              <span>Assigned Fuel Station</span>
            </h4>
            <div className="space-y-1 text-muted-foreground pl-5">
              <p className="text-foreground font-medium">{stationName}</p>
              <p className="font-mono text-xs text-muted-foreground">
                Station ID: {dispenser.stationId}
              </p>
            </div>
          </div>

          {/* Hardware Details */}
          <div className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-2">
            <h4 className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
              <Fuel className="h-3.5 w-3.5 text-primary" />
              <span>Hardware Configuration</span>
            </h4>
            <div className="space-y-1.5 text-muted-foreground pl-5">
              <div className="flex items-center justify-between">
                <span>Make & Model:</span>
                <span className="text-foreground font-medium">
                  {dispenser.makeModel || "Standard MPD Unit"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Dispenser ID:</span>
                <span className="font-mono text-xs text-muted-foreground">
                  {dispenser.id}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Configured Nozzles:</span>
                <span className="font-semibold text-foreground font-mono">
                  {dispenser.nozzles.length} Units
                </span>
              </div>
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
                <span className="text-foreground">{formatDate(dispenser.createdAt)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Last Updated:</span>
                <span className="text-foreground">{formatDate(dispenser.updatedAt)}</span>
              </div>
            </div>
          </div>

          {/* Configured Nozzles Section */}
          <div className="space-y-3 pt-2 border-t border-border">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
                <Zap className="h-3.5 w-3.5 text-primary" />
                <span>Connected Nozzles ({dispenser.nozzles.length})</span>
              </h4>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onAddNozzle(dispenser)}
                className="h-7 text-xs gap-1 px-2"
              >
                <Plus className="h-3 w-3" />
                <span>Add</span>
              </Button>
            </div>

            <div className="space-y-2">
              {dispenser.nozzles.map((nz) => (
                <NozzleRow
                  key={nz.id}
                  nozzle={nz}
                  tankMap={tankMap}
                  onEdit={(item) => onEditNozzle(dispenser, item)}
                  onToggleStatus={(item) => onToggleNozzleStatus(dispenser, item)}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="pt-4 border-t border-border flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onOpenChange(false);
              onEdit(dispenser);
            }}
            className="flex-1 h-9 gap-1.5 text-xs"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit Dispenser</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onOpenChange(false);
              onToggleStatus(dispenser);
            }}
            className={`h-9 gap-1.5 text-xs ${
              dispenser.status === "Active"
                ? "text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-rose-200 dark:border-rose-900"
                : "text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900"
            }`}
          >
            {dispenser.status === "Active" ? (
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
