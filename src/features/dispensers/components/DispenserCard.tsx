"use client";

import * as React from "react";
import {
  Fuel,
  ChevronDown,
  ChevronUp,
  MoreHorizontal,
  Eye,
  Pencil,
  PowerOff,
  CheckCircle2,
  Plus,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StatusBadge } from "@/components/status/StatusBadge";
import { FuelDispenser, FuelNozzle } from "@/types/dispenser";
import { FuelTank } from "@/types/tank";
import { NozzleList } from "./NozzleList";

interface DispenserCardProps {
  dispenser: FuelDispenser;
  tankMap?: Map<string, FuelTank>;
  defaultExpanded?: boolean;
  onViewDetails: (dispenser: FuelDispenser) => void;
  onEditDispenser: (dispenser: FuelDispenser) => void;
  onToggleDispenserStatus: (dispenser: FuelDispenser) => void;
  onAddNozzle: (dispenser: FuelDispenser) => void;
  onEditNozzle: (dispenser: FuelDispenser, nozzle: FuelNozzle) => void;
  onToggleNozzleStatus: (dispenser: FuelDispenser, nozzle: FuelNozzle) => void;
}

export function DispenserCard({
  dispenser,
  tankMap,
  defaultExpanded = true,
  onViewDetails,
  onEditDispenser,
  onToggleDispenserStatus,
  onAddNozzle,
  onEditNozzle,
  onToggleNozzleStatus,
}: DispenserCardProps) {
  const [expanded, setExpanded] = React.useState(defaultExpanded);

  // Summarize nozzle fuels (e.g., "2x MS • 1x HSD • 1x XP95")
  const fuelTypeSummary = React.useMemo(() => {
    if (!dispenser.nozzles || dispenser.nozzles.length === 0) return null;
    const counts: Record<string, number> = {};
    for (const nz of dispenser.nozzles) {
      const code = nz.fuelType.code;
      counts[code] = (counts[code] || 0) + 1;
    }
    return Object.entries(counts)
      .map(([code, count]) => `${count}x ${code}`)
      .join(" • ");
  }, [dispenser.nozzles]);

  return (
    <Card className="border-border bg-card shadow-2xs hover:border-border/90 transition-all overflow-hidden">
      <CardContent className="p-4 sm:p-5 space-y-4">
        {/* Dispenser Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Identifier & Hardware Info */}
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary mt-0.5">
              <Fuel className="h-5 w-5" />
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-muted text-foreground border border-border">
                  {dispenser.dispenserNumber}
                </span>
                <h3 className="font-semibold text-foreground text-sm sm:text-base">
                  {dispenser.name}
                </h3>
              </div>

              <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                {dispenser.makeModel && (
                  <span className="text-[11px] text-muted-foreground">
                    {dispenser.makeModel}
                  </span>
                )}
                {dispenser.makeModel && <span>•</span>}
                <span className="inline-flex items-center gap-1 text-[11px] font-medium">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      dispenser.operatingStatus === "Open"
                        ? "bg-emerald-500"
                        : dispenser.operatingStatus === "Maintenance"
                        ? "bg-amber-500"
                        : "bg-slate-400"
                    }`}
                  />
                  {dispenser.operatingStatus}
                </span>
                {fuelTypeSummary && (
                  <>
                    <span>•</span>
                    <span className="font-mono text-[11px] text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded">
                      {fuelTypeSummary}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Status & Action Controls */}
          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/50">
            <div className="flex items-center gap-2">
              <StatusBadge status={dispenser.status} size="sm" />
            </div>

            <div className="flex items-center gap-1">
              {/* Expand / Collapse Button */}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setExpanded(!expanded)}
                className="h-8 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
                aria-label={expanded ? "Collapse nozzles" : "Expand nozzles"}
              >
                <span className="font-mono">{dispenser.nozzles.length} Nozzles</span>
                {expanded ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </Button>

              {/* Actions Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                    aria-label={`Actions for dispenser ${dispenser.dispenserNumber}`}
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem
                    onClick={() => onViewDetails(dispenser)}
                    className="gap-2 cursor-pointer"
                  >
                    <Eye className="h-4 w-4 text-muted-foreground" />
                    <span>View Details</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => onEditDispenser(dispenser)}
                    className="gap-2 cursor-pointer"
                  >
                    <Pencil className="h-4 w-4 text-muted-foreground" />
                    <span>Edit Dispenser</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => onAddNozzle(dispenser)}
                    className="gap-2 cursor-pointer"
                  >
                    <Plus className="h-4 w-4 text-muted-foreground" />
                    <span>Add Nozzle</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => onToggleDispenserStatus(dispenser)}
                    className={`gap-2 cursor-pointer ${
                      dispenser.status === "Active"
                        ? "text-rose-600 dark:text-rose-400 focus:text-rose-600"
                        : "text-emerald-600 dark:text-emerald-400 focus:text-emerald-600"
                    }`}
                  >
                    {dispenser.status === "Active" ? (
                      <>
                        <PowerOff className="h-4 w-4" />
                        <span>Deactivate Dispenser</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Activate Dispenser</span>
                      </>
                    )}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        {/* Expandable Nozzle Configuration */}
        {expanded && (
          <NozzleList
            dispenser={dispenser}
            tankMap={tankMap}
            onAddNozzle={onAddNozzle}
            onEditNozzle={onEditNozzle}
            onToggleNozzleStatus={onToggleNozzleStatus}
          />
        )}
      </CardContent>
    </Card>
  );
}
