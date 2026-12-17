"use client";

import * as React from "react";
import { Fuel, Check, ChevronsUpDown, Search, X, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StatusDot } from "@/components/status/StatusDot";
import { Skeleton } from "@/components/ui/skeleton";
import { useShell } from "@/components/layout/ShellContext";
import { FuelStationSummary } from "@/types/station";
import { cn } from "@/lib/utils";

interface StationSelectorProps {
  className?: string;
  showLocation?: boolean;
}

export function StationSelector({ className, showLocation = true }: StationSelectorProps) {
  const { currentStation, stations, selectStation, isStationLoading, plane } = useShell();
  const [searchQuery, setSearchQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);

  // In Control plane, stations are managed globally, but a station can still be scoped
  const filteredStations = React.useMemo(() => {
    if (!searchQuery.trim()) return stations;
    const q = searchQuery.toLowerCase();
    return stations.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.location.toLowerCase().includes(q)
    );
  }, [stations, searchQuery]);

  if (isStationLoading && stations.length === 0) {
    return (
      <div className="flex items-center gap-2 h-9 px-2.5 border border-border rounded-md bg-card w-[200px] sm:w-[240px]">
        <Skeleton className="h-5 w-5 rounded shrink-0" />
        <div className="space-y-1 flex-1 min-w-0">
          <Skeleton className="h-3 w-3/4" />
          <Skeleton className="h-2.5 w-1/2" />
        </div>
      </div>
    );
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "h-11 max-w-[46vw] sm:max-w-[260px] md:max-w-[280px] justify-between bg-card text-left font-normal border-border shadow-2xs hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring px-2.5",
            !currentStation && "text-muted-foreground border-dashed",
            className
          )}
          aria-label={currentStation ? `Selected Station: ${currentStation.name}` : "Select Fuel Station"}
        >
          <div className="flex items-center gap-2 truncate min-w-0">
            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-primary/10 text-primary">
              <Fuel className="h-3 w-3" />
            </div>

            {currentStation ? (
              <div className="flex flex-col text-left truncate min-w-0">
                <span className="text-xs font-semibold text-foreground leading-tight truncate">
                  {currentStation.name}
                </span>
                <span className="text-xs text-muted-foreground font-mono truncate">
                  {currentStation.code}
                </span>
              </div>
            ) : (
              <span className="text-xs text-muted-foreground truncate">
                {plane === "CONTROL" ? "All Stations (Global)" : "Select station"}
              </span>
            )}
          </div>
          <ChevronsUpDown className="ml-1.5 h-3.5 w-3.5 shrink-0 opacity-50" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="w-72 sm:w-80 p-1" align="start">
        <DropdownMenuLabel className="p-2 pb-1.5 flex items-center justify-between text-xs tracking-normal text-muted-foreground">
          <span>Fuel Stations ({stations.length})</span>
          {currentStation && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                selectStation(null);
                setOpen(false);
              }}
              className="text-xs text-muted-foreground hover:text-destructive flex items-center gap-0.5 cursor-pointer font-normal normal-case"
            >
              <X className="h-3 w-3" /> Clear
            </button>
          )}
        </DropdownMenuLabel>

        {/* Quick Search */}
        <div className="p-1.5 pt-0">
          <div className="relative flex items-center">
            <Search className="absolute left-2.5 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              placeholder="Search by name or code"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-8 pl-8 pr-3 text-xs bg-muted/50 rounded border border-border placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>

        <DropdownMenuSeparator />

        <div className="max-h-56 overflow-y-auto py-1">
          {filteredStations.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">
              No stations found for &quot;{searchQuery}&quot;
            </div>
          ) : (
            filteredStations.map((station: FuelStationSummary) => {
              const isSelected = currentStation?.id === station.id;
              return (
                <DropdownMenuItem
                  key={station.id}
                  onClick={() => {
                    selectStation(station.id);
                    setOpen(false);
                  }}
                  className="flex items-start justify-between cursor-pointer py-2 px-2.5 my-0.5"
                >
                  <div className="flex flex-col gap-0.5 min-w-0 flex-1 pr-2">
                    <div className="flex items-center gap-1.5">
                      <StatusDot status={station.status} />
                      <span
                        className={cn(
                          "text-xs font-medium truncate",
                          isSelected && "font-semibold text-primary"
                        )}
                      >
                        {station.name}
                      </span>
                    </div>

                    {showLocation && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground pl-3.5 truncate">
                        <MapPin className="h-2.5 w-2.5 shrink-0" />
                        <span className="truncate">{station.location}</span>
                      </div>
                    )}

                    <div className="text-xs text-muted-foreground/80 pl-3.5 font-mono">
                      {station.code} • {station.nozzleCount} Nozzles
                    </div>
                  </div>

                  {isSelected && (
                    <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  )}
                </DropdownMenuItem>
              );
            })
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
