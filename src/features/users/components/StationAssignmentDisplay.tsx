import * as React from "react";
import { WebRole } from "@/types/common";
import { FuelStation } from "@/types/station";
import { Building2, Globe } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface StationAssignmentDisplayProps {
  stationIds: string[];
  role: WebRole;
  stationMap: Map<string, FuelStation>;
  maxDisplay?: number;
}

export function StationAssignmentDisplay({
  stationIds,
  role,
  stationMap,
  maxDisplay = 2,
}: StationAssignmentDisplayProps) {
  // Dealer / Owner with empty stationIds has organization-wide access
  if (role === "DEALER_OWNER" && (!stationIds || stationIds.length === 0)) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium bg-muted/60 text-muted-foreground border border-border/60">
        <Globe className="h-3 w-3 text-muted-foreground/80" />
        <span>All Stations (Org-wide)</span>
      </span>
    );
  }

  if (!stationIds || stationIds.length === 0) {
    return (
      <span className="text-xs text-muted-foreground italic">
        Unassigned
      </span>
    );
  }

  const assignedStations = stationIds
    .map((id) => stationMap.get(id))
    .filter((stn): stn is FuelStation => Boolean(stn));

  // If some stations couldn't be resolved by ID, fallback to ID display
  const displayNames = assignedStations.length > 0
    ? assignedStations.map((s) => ({ id: s.id, name: s.name, code: s.code }))
    : stationIds.map((id) => ({ id, name: id, code: id }));

  const visibleStations = displayNames.slice(0, maxDisplay);
  const remainingCount = displayNames.length - maxDisplay;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {visibleStations.map((stn) => (
        <span
          key={stn.id}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-secondary/70 text-secondary-foreground border border-border/50 max-w-[200px] truncate"
          title={`${stn.name} (${stn.code})`}
        >
          <Building2 className="h-3 w-3 shrink-0 text-muted-foreground" />
          <span className="truncate">{stn.name}</span>
        </span>
      ))}

      {remainingCount > 0 && (
        <TooltipProvider delayDuration={200}>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold bg-muted text-muted-foreground hover:text-foreground cursor-pointer border border-border/60">
                +{remainingCount} more
              </span>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-xs space-y-1 p-2 text-xs">
              <p className="font-semibold text-xs text-muted-foreground tracking-normal mb-1">
                Additional Assigned Stations
              </p>
              {displayNames.slice(maxDisplay).map((stn) => (
                <div key={stn.id} className="flex items-center gap-1.5 py-0.5">
                  <Building2 className="h-3 w-3 text-primary" />
                  <span className="font-medium text-foreground">{stn.name}</span>
                  <span className="text-muted-foreground text-xs">({stn.code})</span>
                </div>
              ))}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
    </div>
  );
}
