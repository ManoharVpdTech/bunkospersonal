"use client";

import * as React from "react";
import {
  Building2,
  Clock,
  User,
  Fuel,
  Eye,
  FileCheck2,
  Edit3,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FuelDispensingStatusBadge } from "./FuelDispensingStatusBadge";
import { FuelDispensingRecord } from "@/types/fuel-dispensing";
import { FuelStation } from "@/types/station";
import { Shift } from "@/types/shift";
import { ManagedUser } from "@/types/user";
import { FuelDispenser } from "@/types/dispenser";

interface FuelDispensingMobileCardListProps {
  records: FuelDispensingRecord[];
  stationMap: Map<string, FuelStation>;
  shiftMap: Map<string, Shift>;
  userMap: Map<string, ManagedUser>;
  getDispensersForStation: (stationId: string) => FuelDispenser[];
  onViewDetails: (record: FuelDispensingRecord) => void;
  onOpenReview?: (record: FuelDispensingRecord) => void;
  onEditRecord?: (record: FuelDispensingRecord) => void;
  userRole?: string | null;
}

export function FuelDispensingMobileCardList({
  records,
  stationMap,
  shiftMap,
  userMap,
  getDispensersForStation,
  onViewDetails,
  onOpenReview,
  onEditRecord,
  userRole,
}: FuelDispensingMobileCardListProps) {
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

  const formatNumber = (val?: number) => {
    if (val === undefined || isNaN(val)) return "—";
    return new Intl.NumberFormat("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);
  };

  const getNozzleInfo = (record: FuelDispensingRecord) => {
    const dispensers = getDispensersForStation(record.stationId);
    const dispenser = dispensers.find((d) => d.id === record.dispenserId);
    const nozzle = dispenser?.nozzles.find((n) => n.id === record.nozzleId);
    return {
      dispenserName: dispenser ? dispenser.name : record.dispenserId,
      nozzleNumber: nozzle ? nozzle.nozzleNumber : record.nozzleId,
    };
  };

  const isManager = userRole === "STATION_MANAGER" || userRole === "DEALER_OWNER";
  const isAttendant = userRole === "PUMP_OPERATOR";

  return (
    <div className="space-y-3 md:hidden">
      {records.map((record) => {
        const station = stationMap.get(record.stationId);
        const shift = shiftMap.get(record.shiftId);
        const recorder = userMap.get(record.recordedBy);
        const nozzleInfo = getNozzleInfo(record);

        const canReview =
          isManager &&
          (record.status === "Submitted" || record.status === "Under Review");
        const canEdit =
          isAttendant && record.status === "Draft";

        return (
          <Card
            key={record.id}
            className="overflow-hidden border shadow-sm transition-colors hover:border-primary/50"
            onClick={() => onViewDetails(record)}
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
                      <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-semibold font-mono text-foreground">
                        {record.fuelType.name}
                      </span>
                    </div>
                  </div>
                </div>
                <FuelDispensingStatusBadge status={record.status} />
              </div>

              {/* Dispensed Quantity Card */}
              <div className="rounded-lg bg-muted/40 p-3 flex items-center justify-between border border-border/50">
                <div className="space-y-0.5">
                  <span className="text-xs font-medium text-muted-foreground">
                    Dispensed Quantity
                  </span>
                  <div className="text-xs text-muted-foreground">
                    Open: {formatNumber(record.openingReadingValue)} → Close: {formatNumber(record.closingReadingValue)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono font-semibold text-lg text-foreground tracking-tight">
                    {formatNumber(record.dispensedQuantity)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {record.unit} (Informational)
                  </div>
                </div>
              </div>

              {/* Metadata Grid */}
              <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground pt-1 border-t border-border/50">
                <div className="flex items-center gap-1.5 truncate">
                  <Building2 className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{station?.name || record.stationId}</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="font-mono text-xs font-semibold text-primary">
                    {shift?.shiftCode || record.shiftId}
                  </span>
                  {shift?.name && <span className="truncate">({shift.name})</span>}
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <User className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{recorder?.name || record.recordedBy}</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <Clock className="h-3.5 w-3.5 shrink-0" />
                  <span>{formatTimestamp(record.recordedAt)}</span>
                </div>
              </div>

              {/* Actions */}
              <div
                className="flex items-center justify-end gap-2 pt-2 border-t border-border/50"
                onClick={(e) => e.stopPropagation()}
              >
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs gap-1.5"
                  onClick={() => onViewDetails(record)}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Details
                </Button>

                {canEdit && onEditRecord && (
                  <Button
                    variant="default"
                    size="sm"
                    className="h-8 text-xs gap-1.5 bg-primary hover:bg-primary/90"
                    onClick={() => onEditRecord(record)}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                )}

                {canReview && onOpenReview && (
                  <Button
                    variant="default"
                    size="sm"
                    className="h-8 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                    onClick={() => onOpenReview(record)}
                  >
                    <FileCheck2 className="h-3.5 w-3.5" />
                    Review Records
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
