"use client";

import * as React from "react";
import { Pencil, PowerOff, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status/StatusBadge";
import { FuelNozzle } from "@/types/dispenser";
import { FuelTank } from "@/types/tank";
import { NozzleBadge } from "./NozzleBadge";

interface NozzleRowProps {
  nozzle: FuelNozzle;
  tankMap?: Map<string, FuelTank>;
  onEdit: (nozzle: FuelNozzle) => void;
  onToggleStatus: (nozzle: FuelNozzle) => void;
}

export function NozzleRow({ nozzle, tankMap, onEdit, onToggleStatus }: NozzleRowProps) {
  const isDeactivating = nozzle.status === "Active";
  const linkedTank = nozzle.tankId ? tankMap?.get(nozzle.tankId) : undefined;

  return (
    <div className="flex items-center justify-between p-2.5 sm:p-3 rounded-md border border-border/70 bg-card hover:bg-muted/40 transition-colors gap-3">
      {/* Nozzle ID & Fuel Badge */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-muted text-foreground font-mono text-xs font-semibold border border-border">
          {nozzle.nozzleNumber}
        </div>
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          <NozzleBadge fuelType={nozzle.fuelType} size="sm" />
          <span className="text-xs text-muted-foreground truncate hidden md:inline">
            {nozzle.fuelType.name}
          </span>
          {linkedTank && (
            <span className="font-mono text-xs font-semibold px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/20">
              → {linkedTank.tankNumber}
            </span>
          )}
        </div>
      </div>

      {/* Status & Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <StatusBadge status={nozzle.status} size="sm" />

        <Button
          variant="ghost"
          size="sm"
          onClick={() => onEdit(nozzle)}
          className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
          aria-label={`Edit nozzle ${nozzle.nozzleNumber}`}
          title="Edit nozzle"
        >
          <Pencil className="h-3.5 w-3.5" />
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => onToggleStatus(nozzle)}
          className={`h-7 w-7 p-0 ${
            isDeactivating
              ? "text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              : "text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
          }`}
          aria-label={
            isDeactivating
              ? `Deactivate nozzle ${nozzle.nozzleNumber}`
              : `Activate nozzle ${nozzle.nozzleNumber}`
          }
          title={isDeactivating ? "Deactivate nozzle" : "Activate nozzle"}
        >
          {isDeactivating ? (
            <PowerOff className="h-3.5 w-3.5" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5" />
          )}
        </Button>
      </div>
    </div>
  );
}
