"use client";

import * as React from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { DipReading } from "@/types/dip-reading";
import { Ruler, Droplets, Thermometer, Gauge, FileText } from "lucide-react";

interface DipReadingDetailsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reading: DipReading | null;
}

export function DipReadingDetailsSheet({
  open,
  onOpenChange,
  reading,
}: DipReadingDetailsSheetProps) {
  if (!reading) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Ruler className="h-5 w-5 text-primary" />
            <span>
              {reading.tankNumber} &bull; {reading.fuelType.code} Dip Record
            </span>
          </SheetTitle>
          <SheetDescription>
            {reading.tankName} &bull; {reading.readingDate} ({reading.readingType})
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-5 mt-6">
          {/* Status Banner */}
          <div className="flex items-center justify-between p-3.5 rounded-lg border border-border bg-muted/40">
            <div>
              <p className="text-xs text-muted-foreground">
                Physical vs System Variance
              </p>
              <p className="text-lg font-semibold font-mono mt-0.5">
                {reading.varianceLitres >= 0 ? "+" : ""}
                {reading.varianceLitres.toLocaleString("en-IN")} L (
                {reading.variancePercent >= 0 ? "+" : ""}
                {reading.variancePercent}%)
              </p>
            </div>
            <Badge
              variant={
                reading.varianceStatus === "Critical"
                  ? "destructive"
                  : reading.varianceStatus === "Warning"
                  ? "warning"
                  : "success"
              }
            >
              {reading.varianceStatus}
            </Badge>
          </div>

          {/* Physical Measurement Grid */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold tracking-normal text-muted-foreground">
              Dip Rod & Quality Telemetry
            </h4>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg border border-border bg-card">
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Ruler className="h-3.5 w-3.5 text-primary" />
                  Dip Level
                </p>
                <p className="text-base font-semibold font-mono mt-1">
                  {reading.dipLevelCm.toFixed(1)} cm
                </p>
              </div>
              <div className="p-3 rounded-lg border border-border bg-card">
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Droplets className="h-3.5 w-3.5 text-sky-500" />
                  Water Paste Dip
                </p>
                <p className="text-base font-semibold font-mono mt-1">
                  {reading.waterLevelMm.toFixed(1)} mm
                </p>
              </div>
              <div className="p-3 rounded-lg border border-border bg-card">
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Thermometer className="h-3.5 w-3.5 text-amber-500" />
                  Observed Temp
                </p>
                <p className="text-base font-semibold font-mono mt-1">
                  {reading.temperatureC !== undefined
                    ? `${reading.temperatureC.toFixed(1)} °C`
                    : "Not recorded"}
                </p>
              </div>
              <div className="p-3 rounded-lg border border-border bg-card">
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Gauge className="h-3.5 w-3.5 text-emerald-500" />
                  Observed Density
                </p>
                <p className="text-base font-semibold font-mono mt-1">
                  {reading.densityObserved !== undefined
                    ? `${reading.densityObserved.toFixed(1)} kg/m³`
                    : "Not recorded"}
                </p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Stock Reconciliation */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold tracking-normal text-muted-foreground">
              Stock Reconciliation Breakdown
            </h4>
            <div className="space-y-2 text-sm border border-border rounded-lg p-3.5">
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Measured Dip Volume
                </span>
                <span className="font-mono font-semibold">
                  {reading.measuredVolumeLitres.toLocaleString("en-IN")} L
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  System Book Stock
                </span>
                <span className="font-mono font-medium">
                  {reading.bookStockLitres.toLocaleString("en-IN")} L
                </span>
              </div>
              <Separator />
              <div className="flex justify-between font-semibold">
                <span>Computed Variance</span>
                <span className="font-mono">
                  {reading.varianceLitres >= 0 ? "+" : ""}
                  {reading.varianceLitres.toLocaleString("en-IN")} L
                </span>
              </div>
            </div>
          </div>

          {/* Audit Metadata */}
          <div className="space-y-2 text-xs text-muted-foreground">
            <div className="flex justify-between">
              <span>Logged By</span>
              <span className="font-medium text-foreground">
                {reading.recordedByName || reading.recordedBy}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Timestamp</span>
              <span className="font-mono text-foreground">
                {new Date(reading.recordedAt).toLocaleString("en-IN")}
              </span>
            </div>
          </div>

          {reading.notes && (
            <div className="p-3 rounded-lg border border-border bg-muted/30 space-y-1">
              <p className="text-xs font-semibold flex items-center gap-1.5 text-foreground">
                <FileText className="h-3.5 w-3.5 text-primary" />
                Manager Observations
              </p>
              <p className="text-xs text-muted-foreground">{reading.notes}</p>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
