"use client";

import * as React from "react";
import {
  Clock,
  User,
  Eye,
  CheckCircle2,
  Edit3,
  Scale,
  AlertCircle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ReconciliationStatusBadge,
  ShiftStreamPills,
} from "./ReconciliationStatusBadge";
import { PaymentReconciliation, ShiftReconciliationGroup } from "@/types/sales";
import { FuelStation } from "@/types/station";
import { Shift } from "@/types/shift";
import { ManagedUser } from "@/types/user";

interface SalesMobileCardListProps {
  shiftGroups: ShiftReconciliationGroup[];
  stationMap: Map<string, FuelStation>;
  shiftMap: Map<string, Shift>;
  userMap: Map<string, ManagedUser>;
  onViewDetails: (group: ShiftReconciliationGroup) => void;
  onOpenReconciliation?: (group: ShiftReconciliationGroup) => void;
  onEditSales?: (reconciliation: PaymentReconciliation) => void;
  userRole?: string | null;
}

export function SalesMobileCardList({
  shiftGroups,
  stationMap,
  shiftMap,
  userMap,
  onViewDetails,
  onOpenReconciliation,
  onEditSales,
  userRole,
}: SalesMobileCardListProps) {
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);
  };

  const isManager = userRole === "STATION_MANAGER" || userRole === "DEALER_OWNER";
  const isAttendant = userRole === "PUMP_OPERATOR";

  return (
    <div className="space-y-3 md:hidden">
      {shiftGroups.map((group) => {
        const station = stationMap.get(group.stationId);
        const shift = shiftMap.get(group.shiftId);
        const uniqueAttendants = Array.from(
          new Set(group.records.map((r) => userMap.get(r.recordedBy)?.name || r.recordedBy))
        );

        const hasVariance = Math.abs(group.variance) > 0.01;
        const isShortage = group.variance < -0.01;

        const pendingRecs = group.records.filter(
          (r) => r.status === "Submitted" || r.status === "Under Reconciliation"
        );
        const editableRecs = group.records.filter(
          (r) => r.status === "Draft" || r.status === "Returned"
        );
        const canReconcile = isManager && pendingRecs.length > 0;
        const canEdit = isAttendant && editableRecs.length > 0;
        const returnReasons = group.records
          .filter((r) => r.status === "Returned" && r.returnReason)
          .map((r) => r.returnReason);

        return (
          <Card
            key={group.shiftId}
            className="overflow-hidden border shadow-sm transition-colors hover:border-primary/50"
            onClick={() => onViewDetails(group)}
          >
            <CardContent className="p-4 space-y-3">
              {/* Header: Shift & Status */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                    <Scale className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h4 className="font-semibold text-sm text-foreground leading-tight">
                        {shift?.shiftCode || group.shiftId}
                      </h4>
                    </div>
                    <ShiftStreamPills fuelRec={group.fuelRec} lubricantsRec={group.lubricantsRec} />
                    <p className="text-xs text-muted-foreground">
                      {station?.name || group.stationId}
                    </p>
                  </div>
                </div>
                <ReconciliationStatusBadge status={group.aggregateStatus} />
              </div>

              {/* Financial Summary Card */}
              <div className="rounded-lg bg-muted/40 p-3 space-y-2 border border-border/50">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Expected Sales:</span>
                  <span className="font-mono font-semibold text-foreground">
                    {formatCurrency(group.expectedAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Recorded Collections:</span>
                  <span className="font-mono font-semibold text-foreground">
                    {formatCurrency(group.recordedAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs pt-1.5 border-t border-border/50">
                  <span className="font-semibold text-foreground">Variance:</span>
                  <span
                    className={`font-mono font-semibold px-2 py-0.5 rounded-full text-xs ${
                      hasVariance
                        ? isShortage
                          ? "bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20"
                          : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20"
                        : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                    }`}
                  >
                    {formatCurrency(group.variance)}
                  </span>
                </div>
              </div>

              {/* Return Reason Banner */}
              {returnReasons.length > 0 && (
                <div className="flex items-start gap-2 rounded-md bg-destructive/10 p-2.5 text-xs text-destructive">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-semibold text-xs">Returned for Correction:</p>
                    <p className="text-destructive/90">{returnReasons.join(" | ")}</p>
                  </div>
                </div>
              )}

              {/* Metadata Grid */}
              <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground pt-1 border-t border-border/50">
                <div className="flex items-center gap-1.5 truncate">
                  <User className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{uniqueAttendants.join(", ")}</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <Clock className="h-3.5 w-3.5 shrink-0" />
                  <span>{new Date(group.createdAt).toLocaleDateString("en-IN")}</span>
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
                  onClick={() => onViewDetails(group)}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Details
                </Button>

                {canEdit && onEditSales && editableRecs[0] && (
                  <Button
                    variant="default"
                    size="sm"
                    className="h-8 text-xs gap-1.5 bg-primary hover:bg-primary/90"
                    onClick={() => onEditSales(editableRecs[0])}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                )}

                {canReconcile && onOpenReconciliation && (
                  <Button
                    variant="default"
                    size="sm"
                    className="h-8 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                    onClick={() => onOpenReconciliation(group)}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Reconcile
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
