"use client";

import * as React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DipReading } from "@/types/dip-reading";
import { Eye, Droplets, AlertTriangle } from "lucide-react";

interface DipReadingTableProps {
  readings: DipReading[];
  onViewDetails: (reading: DipReading) => void;
}

const READING_TYPE_LABELS: Record<DipReading["readingType"], string> = {
  OPENING: "Opening",
  CLOSING: "Closing",
  INTERMEDIATE: "Intermediate",
};

export function DipReadingTable({
  readings,
  onViewDetails,
}: DipReadingTableProps) {
  const getVarianceBadgeVariant = (status: DipReading["varianceStatus"]) => {
    switch (status) {
      case "Critical":
        return "destructive" as const;
      case "Warning":
        return "warning" as const;
      default:
        return "success" as const;
    }
  };

  return (
    <>
      {/* Desktop Table */}
      <div className="hidden md:block rounded-lg border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead>Date & Session</TableHead>
                <TableHead>Tank & Fuel Grade</TableHead>
                <TableHead className="text-right">Dip (cm)</TableHead>
                <TableHead className="text-right">Water (mm)</TableHead>
                <TableHead className="text-right">Measured Dip (L)</TableHead>
                <TableHead className="text-right">Book Stock (L)</TableHead>
                <TableHead className="text-right">Variance</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Logged By</TableHead>
                <TableHead className="text-right">Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {readings.map((r) => (
                <TableRow key={r.id} className="hover:bg-muted/30">
                  <TableCell className="text-xs">
                    <div className="font-mono font-semibold text-foreground">
                      {r.readingDate}
                    </div>
                    <Badge variant="outline" size="sm" className="mt-1">
                      {READING_TYPE_LABELS[r.readingType]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-semibold text-foreground">
                        {r.tankNumber}
                      </span>
                      <Badge variant="secondary" size="sm">
                        {r.fuelType.code}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground truncate max-w-[200px]">
                      {r.tankName}
                    </p>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold tabular-nums">
                    {r.dipLevelCm.toFixed(1)} cm
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {r.waterLevelMm > 0 ? (
                      <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
                        <AlertTriangle className="h-3 w-3" />
                        {r.waterLevelMm.toFixed(1)} mm
                      </span>
                    ) : (
                      <span className="text-muted-foreground">0.0 mm</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold tabular-nums">
                    {r.measuredVolumeLitres.toLocaleString("en-IN")} L
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-muted-foreground tabular-nums">
                    {r.bookStockLitres.toLocaleString("en-IN")} L
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold tabular-nums">
                    <span
                      className={
                        r.varianceStatus === "Critical"
                          ? "text-rose-600 dark:text-rose-400"
                          : r.varianceStatus === "Warning"
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-emerald-600 dark:text-emerald-400"
                      }
                    >
                      {r.varianceLitres >= 0 ? "+" : ""}
                      {r.varianceLitres.toLocaleString("en-IN")} L (
                      {r.variancePercent >= 0 ? "+" : ""}
                      {r.variancePercent}%)
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={getVarianceBadgeVariant(r.varianceStatus)}
                      size="sm"
                    >
                      {r.varianceStatus}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {r.recordedByName || r.recordedBy}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onViewDetails(r)}
                      className="h-8 px-2"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {readings.map((r) => (
          <Card key={r.id} className="border-border">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-sm">
                      {r.tankNumber}
                    </span>
                    <Badge variant="secondary" size="sm">
                      {r.fuelType.code}
                    </Badge>
                    <Badge variant="outline" size="sm">
                      {READING_TYPE_LABELS[r.readingType]}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {r.readingDate} &bull; {r.tankName}
                  </p>
                </div>
                <Badge
                  variant={getVarianceBadgeVariant(r.varianceStatus)}
                  size="sm"
                >
                  {r.varianceStatus}
                </Badge>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs bg-muted/40 rounded-md p-2.5">
                <div>
                  <p className="text-xs text-muted-foreground">Dip / Water</p>
                  <p className="font-mono font-semibold">
                    {r.dipLevelCm.toFixed(1)} cm
                  </p>
                  <p className="text-xs font-mono text-muted-foreground inline-flex items-center gap-0.5">
                    <Droplets className="h-2.5 w-2.5 text-sky-500" />
                    {r.waterLevelMm.toFixed(1)} mm
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Dip Vol.</p>
                  <p className="font-mono font-semibold">
                    {r.measuredVolumeLitres.toLocaleString("en-IN")} L
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Variance</p>
                  <p className="font-mono font-semibold">
                    {r.varianceLitres >= 0 ? "+" : ""}
                    {r.varianceLitres} L
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-muted-foreground">
                  By {r.recordedByName || r.recordedBy}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onViewDetails(r)}
                  className="h-7 text-xs"
                >
                  View Details
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
