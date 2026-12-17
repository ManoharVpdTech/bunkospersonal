"use client";

import { ListSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import {
  ReconciliationStatusBadge,
  ShiftStreamPills,
} from "./ReconciliationStatusBadge";
import { PaymentBreakdown } from "./PaymentBreakdown";
import {
  PaymentReconciliation,
  SaleRecord,
  ShiftReconciliationGroup,
} from "@/types/sales";
import { LubricantSaleEntry } from "@/types/lubricants";
import { lubricantService, formatLubricantEntryQty } from "@/features/lubricants/services/lubricantService";
import { combinePaymentBreakdowns } from "../services/salesService";
import { FuelStation } from "@/types/station";
import { Shift } from "@/types/shift";
import { ManagedUser } from "@/types/user";
import {
  Building2,
  User,
  ShieldCheck,
  Edit3,
  Calendar,
  Scale,
  Fuel,
  Droplets,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

interface SalesDetailsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  group: ShiftReconciliationGroup | null;
  shiftSales: SaleRecord[];
  stationMap: Map<string, FuelStation>;
  shiftMap: Map<string, Shift>;
  userMap: Map<string, ManagedUser>;
  onOpenReconciliation?: (group: ShiftReconciliationGroup) => void;
  onEditSales?: (reconciliation: PaymentReconciliation) => void;
  userRole?: string | null;
}

export function SalesDetailsSheet({
  open,
  onOpenChange,
  group,
  shiftSales,
  stationMap,
  shiftMap,
  userMap,
  onOpenReconciliation,
  onEditSales,
  userRole,
}: SalesDetailsSheetProps) {
  const [lubEntries, setLubEntries] = React.useState<LubricantSaleEntry[]>([]);
  const recStationId = group?.stationId;
  const recShiftId = group?.shiftId;

  const [resolvedShift, setResolvedShift] = React.useState<string>();
  React.useEffect(() => {
    if (!open || !recStationId || !recShiftId) return;
    let active = true;
    lubricantService
      .getEntries({ stationId: recStationId, shiftId: recShiftId })
      .then((items) => {
        if (active) setLubEntries(items);
      })
      .catch(() => {
        if (active) setLubEntries([]);
      })
      .finally(() => {
        if (active) setResolvedShift(recShiftId);
      });
    return () => {
      active = false;
    };
  }, [open, recStationId, recShiftId]);

  if (!group) return null;

  const station = stationMap.get(group.stationId);
  const shift = shiftMap.get(group.shiftId);
  const visibleLubEntries = lubEntries.filter((e) => e.shiftId === group.shiftId);
  const matchingSales = shiftSales.filter((s) => s.shiftId === group.shiftId);

  const isManager = userRole === "STATION_MANAGER" || userRole === "DEALER_OWNER";
  const isAttendant = userRole === "PUMP_OPERATOR";
  const pendingRecs = group.records.filter(
    (r) => r.status === "Submitted" || r.status === "Under Reconciliation"
  );
  const canReconcile = isManager && pendingRecs.length > 0;
  const combinedBreakdown = combinePaymentBreakdowns(group.records);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);
  };

  const formatDateTime = (isoStr?: string) => {
    if (!isoStr) return "—";
    try {
      return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      }).format(new Date(isoStr));
    } catch {
      return isoStr;
    }
  };

  const hasVariance = Math.abs(group.variance) > 0.01;
  const isShortage = group.variance < -0.01;
  const uniqueAttendants = Array.from(
    new Set(group.records.map((r) => userMap.get(r.recordedBy)?.name || r.recordedBy))
  );

  const streamSections = [
    group.fuelRec
      ? {
          key: "fuel",
          title: "Fuel Sales & Collection",
          icon: Fuel,
          iconColor: "text-sky-600 dark:text-sky-400",
          rec: group.fuelRec,
        }
      : null,
    group.lubricantsRec
      ? {
          key: "lubricants",
          title: "Lubricant Sales & Collection",
          icon: Droplets,
          iconColor: "text-amber-600 dark:text-amber-400",
          rec: group.lubricantsRec,
        }
      : null,
  ].filter((s): s is NonNullable<typeof s> => s !== null);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader className="pb-4 border-b">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-mono text-muted-foreground truncate">
              Shift: {shift?.shiftCode || group.shiftId}
            </span>
            <ReconciliationStatusBadge status={group.aggregateStatus} />
          </div>
          <SheetTitle className="text-lg font-semibold flex items-center gap-2">
            <Scale className="h-5 w-5 text-primary" />
            Shift Sales & Payment Breakdown
          </SheetTitle>
          <SheetDescription className="text-xs">
            Combined Fuel + Lubricants inspection, payment channels, and verification status for this shift.
          </SheetDescription>
          <div className="pt-1">
            <ShiftStreamPills fuelRec={group.fuelRec} lubricantsRec={group.lubricantsRec} />
          </div>
        </SheetHeader>

        <div className="py-5 space-y-5">
          {/* Combined Shift Financial Balance Card */}
          <div className="rounded-xl border bg-muted/50 p-4 space-y-3 shadow-sm">
            <div className="grid grid-cols-2 gap-3 pb-3 border-b border-border/50 text-xs">
              <div>
                <span className="text-muted-foreground block text-xs">Total Shift Expected</span>
                <span className="font-mono font-semibold text-base text-foreground">
                  {formatCurrency(group.expectedAmount)}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-xs">Total Recorded Collections</span>
                <span className="font-mono font-semibold text-base text-foreground">
                  {formatCurrency(group.recordedAmount)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-semibold text-foreground">Net Shift Variance</span>
              <span
                className={`font-mono font-semibold text-sm px-2.5 py-0.5 rounded-full ${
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

          {/* Per-Stream Sections: Fuel vs Lubricants */}
          <div className="space-y-3">
            {streamSections.map((section) => {
              const Icon = section.icon;
              const rec = section.rec;
              const secVar = rec.variance;
              const canEditRec = isAttendant && (rec.status === "Draft" || rec.status === "Returned");
              const reconciler = rec.reconciledBy ? userMap.get(rec.reconciledBy) : null;

              return (
                <div key={section.key} className="rounded-lg border bg-card p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2 border-b pb-2">
                    <div className="flex items-center gap-1.5">
                      <Icon className={`h-4 w-4 ${section.iconColor}`} />
                      <h4 className="font-semibold text-xs text-foreground tracking-normal">
                        {section.title}
                      </h4>
                    </div>
                    <ReconciliationStatusBadge status={rec.status} />
                  </div>

                  {rec.status === "Returned" && rec.returnReason && (
                    <div className="rounded-md bg-destructive/10 border border-destructive/25 p-2.5 space-y-1 text-xs text-destructive">
                      <div className="flex items-center gap-1.5 font-semibold">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>Returned Reason</span>
                      </div>
                      <p className="text-destructive/90 pl-5">{rec.returnReason}</p>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2 rounded-md bg-muted/30 p-2.5 border text-xs">
                    <div>
                      <span className="text-muted-foreground text-xs block">Expected</span>
                      <span className="font-mono font-semibold text-foreground">
                        {formatCurrency(rec.expectedAmount)}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground text-xs block">Collected</span>
                      <span className="font-mono font-semibold text-foreground">
                        {formatCurrency(rec.recordedAmount)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-muted-foreground text-xs block">Variance</span>
                      <span
                        className={`font-mono font-semibold ${
                          Math.abs(secVar) > 0.01
                            ? secVar < 0
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-amber-600 dark:text-amber-400"
                            : "text-emerald-600 dark:text-emerald-400"
                        }`}
                      >
                        {formatCurrency(secVar)}
                      </span>
                    </div>
                  </div>

                  {rec.paymentBreakdown.length > 0 && (
                    <div className="flex items-center gap-2 flex-wrap text-xs font-mono">
                      {rec.paymentBreakdown.map((item) => (
                        <span
                          key={item.method}
                          className="rounded border bg-background px-2 py-0.5 text-muted-foreground"
                        >
                          {item.method}: <strong className="text-foreground">{formatCurrency(item.amount)}</strong>
                        </span>
                      ))}
                    </div>
                  )}

                  {rec.reconciledBy && (
                    <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-400 pt-1 border-t">
                      <span className="flex items-center gap-1 font-medium">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Reconciled by {reconciler?.name || rec.reconciledBy}
                      </span>
                      <span className="font-mono text-muted-foreground">
                        {formatDateTime(rec.reconciledAt)}
                      </span>
                    </div>
                  )}

                  {rec.notes && (
                    <p className="text-foreground text-xs italic bg-muted/30 rounded p-2">
                      &quot;{rec.notes}&quot;
                    </p>
                  )}

                  {canEditRec && onEditSales && (
                    <div className="flex justify-end pt-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs gap-1"
                        onClick={() => {
                          onOpenChange(false);
                          onEditSales(rec);
                        }}
                      >
                        <Edit3 className="h-3 w-3" />
                        Edit {section.key === "lubricants" ? "Lubricants" : "Fuel"} Collections
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Combined Payment Collection Breakdown */}
          <PaymentBreakdown
            breakdown={combinedBreakdown}
            totalCollected={group.recordedAmount}
          />

          {/* Itemized Lubricant Sales Breakdown */}
          {open && recStationId && recShiftId && resolvedShift !== recShiftId ? (
            <ListSkeleton rows={2} />
          ) : visibleLubEntries.length > 0 && (
            <div className="rounded-lg border bg-card p-3.5 space-y-3">
              <h4 className="font-semibold text-xs text-foreground tracking-normal flex items-center gap-1.5">
                <Droplets className="h-3.5 w-3.5 text-amber-600" />
                Sold Lubricant Items ({visibleLubEntries.length})
              </h4>
              <div className="space-y-2">
                {visibleLubEntries.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-md bg-muted/30 p-2.5 text-xs border"
                  >
                    <div>
                      <span className="font-semibold text-foreground">{item.productName}</span>
                      <div className="text-xs text-muted-foreground font-mono">
                        {item.packLabel} • Open {item.openingQty} / Close {item.closingQty} • Sold{" "}
                        {formatLubricantEntryQty(item)} @ ₹{item.unitRate}
                      </div>
                    </div>
                    <div className="font-mono font-semibold text-foreground">
                      {formatCurrency(item.totalAmount)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Itemized Fuel Sales Breakdown */}
          {matchingSales.length > 0 && (
            <div className="rounded-lg border bg-card p-3.5 space-y-3">
              <h4 className="font-semibold text-xs text-foreground tracking-normal flex items-center gap-1.5">
                <Fuel className="h-3.5 w-3.5 text-primary" />
                Dispensed Fuel Sales Items ({matchingSales.length})
              </h4>
              <div className="space-y-2">
                {matchingSales.map((sale) => (
                  <div
                    key={sale.id}
                    className="flex items-center justify-between rounded-md bg-muted/30 p-2.5 text-xs border"
                  >
                    <div>
                      <span className="font-semibold text-foreground">
                        {sale.fuelType.name}
                      </span>
                      <div className="text-xs text-muted-foreground">
                        {sale.quantity.toLocaleString("en-IN", { minimumFractionDigits: 2 })} {sale.unit} @ ₹{sale.ratePerUnit}/unit
                      </div>
                    </div>
                    <div className="font-mono font-semibold text-foreground">
                      {formatCurrency(sale.amount)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Station & Shift Details */}
          <div className="rounded-lg border bg-card p-3.5 space-y-3">
            <h4 className="font-semibold text-xs text-foreground tracking-normal flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-primary" />
              Station & Shift Context
            </h4>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-muted-foreground text-xs block">Station</span>
                <span className="font-semibold text-foreground">
                  {station?.name || group.stationId}
                </span>
                {station?.city && (
                  <span className="text-xs text-muted-foreground block">
                    {station.city}, {station.state}
                  </span>
                )}
              </div>
              <div>
                <span className="text-muted-foreground text-xs block">Shift</span>
                <span className="font-mono font-semibold text-primary block">
                  {shift?.shiftCode || group.shiftId}
                </span>
                {shift?.name && (
                  <span className="text-xs text-muted-foreground block">
                    {shift.name} ({shift.startTime} - {shift.endTime})
                  </span>
                )}
              </div>
              <div className="col-span-2 flex items-center justify-between text-xs text-muted-foreground pt-1 border-t">
                <span className="flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 shrink-0" />
                  <span>{uniqueAttendants.join(", ")}</span>
                </span>
                {shift?.shiftDate && (
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 shrink-0" />
                    <span>{shift.shiftDate}</span>
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="pt-4 border-t flex items-center justify-end gap-2">
          {canReconcile && onOpenReconciliation && (
            <Button
              variant="default"
              size="sm"
              className="text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={() => {
                onOpenChange(false);
                onOpenReconciliation(group);
              }}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Reconcile / Return Shift
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
