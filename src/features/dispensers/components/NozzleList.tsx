"use client";

import * as React from "react";
import { Plus, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/EmptyState";
import { FuelDispenser, FuelNozzle } from "@/types/dispenser";
import { FuelTank } from "@/types/tank";
import { NozzleRow } from "./NozzleRow";

interface NozzleListProps {
  dispenser: FuelDispenser;
  tankMap?: Map<string, FuelTank>;
  onAddNozzle: (dispenser: FuelDispenser) => void;
  onEditNozzle: (dispenser: FuelDispenser, nozzle: FuelNozzle) => void;
  onToggleNozzleStatus: (dispenser: FuelDispenser, nozzle: FuelNozzle) => void;
}

export function NozzleList({
  dispenser,
  tankMap,
  onAddNozzle,
  onEditNozzle,
  onToggleNozzleStatus,
}: NozzleListProps) {
  const nozzles = dispenser.nozzles || [];

  return (
    <div className="space-y-3 pt-3 border-t border-border/60">
      {/* Header with count and add button */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-foreground uppercase tracking-wider">
            Connected Nozzles
          </span>
          <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-muted font-semibold text-muted-foreground border border-border/70">
            {nozzles.length}
          </span>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => onAddNozzle(dispenser)}
          className="h-7 text-xs gap-1 px-2.5 bg-background hover:bg-muted font-medium"
          aria-label={`Add nozzle to dispenser ${dispenser.dispenserNumber}`}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Nozzle</span>
        </Button>
      </div>

      {/* Nozzles List or Empty State */}
      {nozzles.length === 0 ? (
        <EmptyState
          icon={Zap}
          title="No Nozzles Configured"
          description={`Dispenser ${dispenser.dispenserNumber} does not have any dispensing nozzles attached yet.`}
          actionLabel="Add First Nozzle"
          onAction={() => onAddNozzle(dispenser)}
          className="py-6 min-h-[160px]"
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {nozzles.map((nozzle) => (
            <NozzleRow
              key={nozzle.id}
              nozzle={nozzle}
              tankMap={tankMap}
              onEdit={(nz) => onEditNozzle(dispenser, nz)}
              onToggleStatus={(nz) => onToggleNozzleStatus(dispenser, nz)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
