"use client";

import * as React from "react";
import {
  Building2,
  Clock,
  User,
  Fuel,
  Eye,
  CheckCircle2,
  RotateCcw,
  Edit3,
  AlertCircle,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MeterReadingStatusBadge } from "./MeterReadingStatusBadge";
import { groupMeterReadingsByShift } from "../services/meterReadingService";
import { MeterReading } from "@/types/meter-reading";
import { FuelStation } from "@/types/station";
import { Shift } from "@/types/shift";
import { ManagedUser } from "@/types/user";
import { FuelDispenser } from "@/types/dispenser";

interface MeterReadingMobileCardListProps {
  readings: MeterReading[];
  stationMap: Map<string, FuelStation>;
  shiftMap: Map<string, Shift>;
  userMap: Map<string, ManagedUser>;
  getDispensersForStation: (stationId: string) => FuelDispenser[];
  onViewDetails: (reading: MeterReading) => void;
  onOpenVerification?: (reading: MeterReading, action: "VERIFY" | "RETURN") => void;
  onEditReading?: (reading: MeterReading) => void;
  userRole?: string | null;
}

export function MeterReadingMobileCardList({
  readings,
  stationMap,
  shiftMap,
  userMap,
  getDispensersForStation,
  onViewDetails,
  onOpenVerification,
  onEditReading,
  userRole,
}: MeterReadingMobileCardListProps) {
  const formatTimestamp = (isoStr: string) => {
    try {
      const date = new Date(isoStr);
      return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }).format(date);
    } catch {
      return isoStr;
    }
  };

  const formatReadingValue = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);
  };

  const getNozzleInfo = (reading: MeterReading) => {
    const dispensers = getDispensersForStation(reading.stationId);
    const dispenser = dispensers.find((d) => d.id === reading.dispenserId);
    const nozzle = dispenser?.nozzles.find((n) => n.id === reading.nozzleId);
    return {
      dispenserName: dispenser ? dispenser.name : reading.dispenserId,
      nozzleNumber: nozzle ? nozzle.nozzleNumber : reading.nozzleId,
      fuelType: nozzle?.fuelType?.name || "Fuel",
      fuelCode: nozzle?.fuelType?.code || "FUEL",
    };
  };

  const isManager = userRole === "STATION_MANAGER" || userRole === "DEALER_OWNER";
  const isAttendant = userRole === "PUMP_OPERATOR";
  const [expandedShifts, setExpandedShifts] = React.useState<Record<string, boolean>>({});

  if (isManager) {
    const shiftGroups = groupMeterReadingsByShift(readings);
    return (
      <div className="space-y-3 md:hidden">
        {shiftGroups.map((group) => {
          const station = stationMap.get(group.stationId);
          const shift = shiftMap.get(group.shiftId);
          const isExpanded = !!expandedShifts[group.shiftId];
          const recorders = Array.from(
            new Set(group.recordedByIds.map((id) => userMap.get(id)?.name || id))
          );

          return (
            <Card key={group.shiftId} className="overflow-hidden border shadow-sm">
              <CardContent className="p-4 space-y-3">
                <div
                  className="flex items-start justify-between gap-2 cursor-pointer"
                  onClick={() =>
                    setExpandedShifts((prev) => ({ ...prev, [group.shiftId]: !prev[group.shiftId] }))
                  }
                >
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                      {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm text-foreground">
                        {shift?.shiftCode || group.shiftId}
                      </h4>
                      <p className="text-[11px] text-muted-foreground">
                        {station?.name || group.stationId} • {group.nozzles.length} Nozzles
                      </p>
                    </div>
                  </div>
                  <MeterReadingStatusBadge status={group.aggregateStatus} />
                </div>

                <div className="rounded-lg bg-muted/40 p-2.5 flex items-center justify-between border text-xs">
                  <span className="text-muted-foreground">
                    Net Sold{group.totalPumpTesting > 0 ? ` (Test -${formatReadingValue(group.totalPumpTesting)} L)` : ""}
                  </span>
                  <span className="font-mono font-bold text-sm">
                    {group.pairedCount > 0 ? `${formatReadingValue(group.totalActualSales)} L` : "Pending"}
                  </span>
                </div>

                {isExpanded && (
                  <div className="space-y-2 border-t pt-2.5">
                    {group.nozzles.map((pair) => {
                      const rep = pair.closing || pair.opening || group.representative;
                      const info = getNozzleInfo(rep);
                      return (
                        <div
                          key={pair.nozzleId}
                          className="rounded-md border bg-muted/20 p-2.5 text-xs space-y-1.5"
                          onClick={() => onViewDetails(rep)}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold">
                              {info.dispenserName} • Nozzle {info.nozzleNumber}
                            </span>
                            <Badge variant="outline" className="text-[10px] font-mono">
                              {info.fuelCode}
                            </Badge>
                          </div>
                          <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground">
                            <span>Open: {pair.opening ? formatReadingValue(pair.opening.readingValue) : "—"}</span>
                            <span>Close: {pair.closing ? formatReadingValue(pair.closing.readingValue) : "Pending"}</span>
                            {pair.pumpTestingLitres > 0 && (
                              <span className="text-amber-700 dark:text-amber-400">Test: -{formatReadingValue(pair.pumpTestingLitres)}</span>
                            )}
                            <span className="font-bold text-foreground">
                              {pair.actualSalesLitres !== null ? `${formatReadingValue(pair.actualSalesLitres)} L` : "—"}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t">
                  <span className="truncate">{recorders.join(", ")}</span>
                  <span>{formatTimestamp(group.latestRecordedAt)}</span>
                </div>

                {group.pendingTarget && onOpenVerification && (
                  <div className="flex items-center justify-end gap-2 pt-2 border-t">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs gap-1 text-destructive hover:bg-destructive/10"
                      onClick={() => onOpenVerification(group.pendingTarget!, "RETURN")}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Return
                    </Button>
                    <Button
                      variant="default"
                      size="sm"
                      className="h-8 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                      onClick={() => onOpenVerification(group.pendingTarget!, "VERIFY")}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Verify {group.pendingTarget.readingType === "CLOSING" ? "Closing" : "Opening"}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-3 md:hidden">
      {readings.map((reading) => {
        const station = stationMap.get(reading.stationId);
        const shift = shiftMap.get(reading.shiftId);
        const recorder = userMap.get(reading.recordedBy);
        const nozzleInfo = getNozzleInfo(reading);
        const isOpening = reading.readingType === "OPENING";

        const canVerify =
          isManager &&
          (reading.status === "Submitted" || reading.status === "Under Verification");
        const canEdit =
          isAttendant &&
          (reading.status === "Draft" || reading.status === "Returned");

        return (
          <Card
            key={reading.id}
            className="overflow-hidden border shadow-sm transition-all hover:border-primary/50"
            onClick={() => onViewDetails(reading)}
          >
            <CardContent className="p-4 space-y-3">
              {/* Header: Dispenser & Nozzle + Status */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                    <Fuel className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-foreground leading-tight">
                      {nozzleInfo.dispenserName} • Nozzle {nozzleInfo.nozzleNumber}
                    </h4>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium font-mono text-muted-foreground">
                        {nozzleInfo.fuelType}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          isOpening
                            ? "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                            : "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400"
                        }`}
                      >
                        {reading.readingType}
                      </span>
                    </div>
                  </div>
                </div>
                <MeterReadingStatusBadge status={reading.status} />
              </div>

              {/* Reading Value Display */}
              <div className="rounded-lg bg-muted/40 p-3 flex items-center justify-between border border-border/50">
                <span className="text-xs font-medium text-muted-foreground">
                  Recorded Reading
                </span>
                <div className="text-right">
                  <div className="font-mono font-bold text-lg text-foreground tracking-tight">
                    {formatReadingValue(reading.readingValue)}
                  </div>
                  <div className="text-[10px] text-muted-foreground">Units / Litres</div>
                </div>
              </div>

              {/* Return Reason Alert if applicable */}
              {reading.status === "Returned" && reading.returnReason && (
                <div className="flex items-start gap-2 rounded-md bg-destructive/10 p-2.5 text-xs text-destructive">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <div className="space-y-0.5">
                    <p className="font-semibold text-[11px]">Returned for Revision:</p>
                    <p className="text-destructive/90">{reading.returnReason}</p>
                  </div>
                </div>
              )}

              {/* Metadata Grid */}
              <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground pt-1 border-t border-border/50">
                <div className="flex items-center gap-1.5 truncate">
                  <Building2 className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{station?.name || reading.stationId}</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="font-mono text-[11px] font-semibold text-primary">
                    {shift?.shiftCode || reading.shiftId}
                  </span>
                  {shift?.name && <span className="truncate">({shift.name})</span>}
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <User className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{recorder?.name || reading.recordedBy}</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <Clock className="h-3.5 w-3.5 shrink-0" />
                  <span>{formatTimestamp(reading.recordedAt)}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/50" onClick={(e) => e.stopPropagation()}>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs gap-1.5"
                  onClick={() => onViewDetails(reading)}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Details
                </Button>

                {canEdit && onEditReading && (
                  <Button
                    variant="default"
                    size="sm"
                    className="h-8 text-xs gap-1.5 bg-primary hover:bg-primary/90"
                    onClick={() => onEditReading(reading)}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                )}

                {canVerify && onOpenVerification && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs gap-1 text-destructive hover:bg-destructive/10"
                      onClick={() => onOpenVerification(reading, "RETURN")}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Return
                    </Button>
                    <Button
                      variant="default"
                      size="sm"
                      className="h-8 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                      onClick={() => onOpenVerification(reading, "VERIFY")}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Verify
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
