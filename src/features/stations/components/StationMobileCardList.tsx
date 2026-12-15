"use client";

import * as React from "react";
import {
  Building2,
  MapPin,
  Phone,
  Eye,
  Pencil,
  PowerOff,
  CheckCircle2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status/StatusBadge";
import { FuelStation } from "@/types/station";

interface StationMobileCardListProps {
  stations: FuelStation[];
  onViewStation: (station: FuelStation) => void;
  onEditStation: (station: FuelStation) => void;
  onToggleStatus: (station: FuelStation) => void;
}

export function StationMobileCardList({
  stations,
  onViewStation,
  onEditStation,
  onToggleStatus,
}: StationMobileCardListProps) {
  return (
    <div className="space-y-3 sm:hidden">
      {stations.map((station) => (
        <Card
          key={station.id}
          className="border-border bg-card shadow-2xs hover:border-primary/40 transition-colors"
        >
          <CardContent className="p-4 space-y-3">
            {/* Top header: name, status, code */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <Building2 className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    {station.name}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono text-xs font-semibold px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border/70">
                      {station.code}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          station.operatingStatus === "Open"
                            ? "bg-emerald-500"
                            : station.operatingStatus === "Maintenance"
                            ? "bg-amber-500"
                            : "bg-slate-400"
                        }`}
                      />
                      {station.operatingStatus}
                    </span>
                  </div>
                </div>
              </div>
              <StatusBadge status={station.status} size="sm" />
            </div>

            {/* Address & Contact */}
            <div className="space-y-1.5 text-xs text-muted-foreground pt-1 border-t border-border/50">
              <div className="flex items-start gap-1.5 text-foreground">
                <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
                <span className="line-clamp-2">
                  {station.address}, {station.city}, {station.state} {station.postalCode}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-1 text-muted-foreground">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="font-mono tabular-nums">{station.phone}</span>
                </div>
                <div className="text-xs text-muted-foreground">
                  {station.dispenserCount || 0} Dispensers • {station.tankCount || 0} Tanks
                </div>
              </div>
            </div>

            {/* Mobile Actions Bar */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/50">
              <Button
                variant="outline"
                size="sm"
                className="flex-1 h-8 text-xs gap-1.5"
                onClick={() => onViewStation(station)}
                aria-label={`View details for ${station.name}`}
              >
                <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Details</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-1 h-8 text-xs gap-1.5"
                onClick={() => onEditStation(station)}
                aria-label={`Edit ${station.name}`}
              >
                <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Edit</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className={`h-8 px-2.5 text-xs ${
                  station.status === "Active"
                    ? "text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    : "text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                }`}
                onClick={() => onToggleStatus(station)}
                aria-label={
                  station.status === "Active"
                    ? `Deactivate ${station.name}`
                    : `Activate ${station.name}`
                }
              >
                {station.status === "Active" ? (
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
