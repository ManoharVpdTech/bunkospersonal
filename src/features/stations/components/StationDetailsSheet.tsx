"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  MapPin,
  Phone,
  Clock,
  Pencil,
  Fuel,
  Database,
  Users,
  PowerOff,
  CheckCircle2,
  Globe,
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
import { FuelStation } from "@/types/station";

interface StationDetailsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  station: FuelStation | null;
  onEdit: (station: FuelStation) => void;
  onToggleStatus: (station: FuelStation) => void;
}

export function StationDetailsSheet({
  open,
  onOpenChange,
  station,
  onEdit,
  onToggleStatus,
}: StationDetailsSheetProps) {
  if (!station) return null;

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
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-muted text-muted-foreground border border-border/70">
                  {station.code}
                </span>
              </div>
            </div>
            <StatusBadge status={station.status} size="sm" />
          </div>

          <div>
            <SheetTitle className="text-lg font-semibold text-foreground">
              {station.name}
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground flex items-center gap-1.5 mt-1">
              <span
                className={`h-2 w-2 rounded-full ${
                  station.operatingStatus === "Open"
                    ? "bg-emerald-500"
                    : station.operatingStatus === "Maintenance"
                    ? "bg-amber-500"
                    : "bg-slate-400"
                }`}
              />
              <span>Operational Status: {station.operatingStatus}</span>
            </SheetDescription>
          </div>
        </SheetHeader>

        {/* Primary Details Grid */}
        <div className="space-y-4 text-xs">
          {/* Location & Address */}
          <div className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-2">
            <h4 className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
              <MapPin className="h-3.5 w-3.5 text-primary" />
              <span>Location & Address</span>
            </h4>
            <div className="space-y-1 text-muted-foreground pl-5">
              <p className="text-foreground font-medium">{station.address}</p>
              <p>
                {station.city}, {station.state} — {station.postalCode}
              </p>
              <p className="text-xs text-muted-foreground">Country: India</p>
            </div>
          </div>

          {/* Contact Details */}
          <div className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-2">
            <h4 className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
              <Phone className="h-3.5 w-3.5 text-primary" />
              <span>Contact & Communication</span>
            </h4>
            <div className="space-y-1.5 text-muted-foreground pl-5">
              <div className="flex items-center justify-between">
                <span>Phone:</span>
                <span className="font-mono text-foreground font-medium">
                  {station.phone}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Email:</span>
                <span className="text-foreground font-medium truncate max-w-[200px]">
                  {station.email || "—"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Timezone:</span>
                <span className="font-mono text-foreground">{station.timezone}</span>
              </div>
            </div>
          </div>

          {/* Ownership & Registration */}
          <div className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-2">
            <h4 className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
              <Globe className="h-3.5 w-3.5 text-primary" />
              <span>Organization & Ownership</span>
            </h4>
            <div className="space-y-1.5 text-muted-foreground pl-5">
              <div className="flex items-center justify-between">
                <span>Dealer / Owner:</span>
                <span className="text-foreground font-medium">
                  {station.dealerName || "Vikramaditya Rao"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>System Station ID:</span>
                <span className="font-mono text-xs text-muted-foreground">
                  {station.id}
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
                <span className="text-foreground">{formatDate(station.createdAt)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Last Updated:</span>
                <span className="text-foreground">{formatDate(station.updatedAt)}</span>
              </div>
            </div>
          </div>

          {/* Connected Infrastructure */}
          <div className="space-y-2 pt-2 border-t border-border">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-muted-foreground text-xs tracking-normal">
                Station Infrastructure
              </h4>
              <Link
                href={`/dealer/stations/${station.id}/dispensers`}
                className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1"
                onClick={() => onOpenChange(false)}
              >
                <span>Manage Dispensers</span>
                <Fuel className="h-3 w-3" />
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <Link
                href={`/dealer/stations/${station.id}/dispensers`}
                onClick={() => onOpenChange(false)}
                className="p-2.5 rounded border border-primary/40 bg-primary/5 hover:bg-primary/10 transition-colors block cursor-pointer group"
                title="Configure Dispensers & Nozzles"
              >
                <Fuel className="h-4 w-4 text-primary mx-auto mb-1 group-hover:scale-110 transition-transform" />
                <div className="font-semibold text-foreground text-sm font-mono">
                  {station.dispenserCount || 0}
                </div>
                <div className="text-xs text-primary font-medium">Dispensers →</div>
              </Link>
              <Link
                href={`/dealer/stations/${station.id}/tanks`}
                onClick={() => onOpenChange(false)}
                className="p-2.5 rounded border border-purple-500/40 bg-purple-500/5 hover:bg-purple-500/10 transition-colors block cursor-pointer group"
                title="Configure Fuel Tanks & Grades"
              >
                <Database className="h-4 w-4 text-purple-600 dark:text-purple-400 mx-auto mb-1 group-hover:scale-110 transition-transform" />
                <div className="font-semibold text-foreground text-sm font-mono">
                  {station.tankCount || 0}
                </div>
                <div className="text-xs text-purple-600 dark:text-purple-400 font-medium">Fuel Tanks →</div>
              </Link>
              <Link
                href={`/dealer/stations/${station.id}/dispensers`}
                onClick={() => onOpenChange(false)}
                className="p-2.5 rounded border border-primary/40 bg-primary/5 hover:bg-primary/10 transition-colors block cursor-pointer group"
                title="View Connected Nozzles"
              >
                <Users className="h-4 w-4 text-primary mx-auto mb-1 group-hover:scale-110 transition-transform" />
                <div className="font-semibold text-foreground text-sm font-mono">
                  {station.nozzleCount || 0}
                </div>
                <div className="text-xs text-primary font-medium">Nozzles →</div>
              </Link>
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
              onEdit(station);
            }}
            className="flex-1 h-9 gap-1.5 text-xs"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit Station</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onOpenChange(false);
              onToggleStatus(station);
            }}
            className={`h-9 gap-1.5 text-xs ${
              station.status === "Active"
                ? "text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-rose-200 dark:border-rose-900"
                : "text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900"
            }`}
          >
            {station.status === "Active" ? (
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
