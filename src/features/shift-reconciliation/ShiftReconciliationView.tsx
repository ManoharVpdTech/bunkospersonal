"use client";

import * as React from "react";
import { meterReadingService } from "@/features/meter-readings/services/meterReadingService";
import { salesService } from "@/features/sales/services/salesService";
import { fuelPriceService } from "@/features/fuel-prices/services/fuelPriceService";
import { lubricantService } from "@/features/lubricants/services/lubricantService";
import { mockFuelDispensers } from "@/mocks/dispensers/dispenserMockData";
import { mockManagedUsers } from "@/mocks/users/userMockData";
import { shiftService } from "@/features/shifts/services/shiftService";
import { MeterReading } from "@/types/meter-reading";
import { PaymentReconciliation } from "@/types/sales";
import { Shift } from "@/types/shift";
import { FuelPrice } from "@/types/fuel-price";
import { LubricantSaleEntry } from "@/types/lubricants";
import { formatCurrency } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/layout/PageHeader";
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

const EXCEPTION_THRESHOLD = 1;

interface NozzleRow {
  nozzleId: string;
  nozzleNumber: string;
  dispenserName: string;
  fuelCode: string;
  openingReading: number | null;
  closingReading: number | null;
  volumeDispensed: number | null;
  pricePerLitre: number | null;
  expectedAmount: number | null;
}

interface ShiftRow {
  shiftId: string;
  shiftCode: string;
  shiftDate: string;
  shiftName: string;
  attendantNames: string;
  status: string;
  nozzles: NozzleRow[];
  fuelExpected: number;
  lubricantRevenue: number;
  lubricantCount: number;
  totalExpected: number;
  totalSubmitted: number;
  variance: number;
  hasException: boolean;
  reconciliationStatus: string;
  paymentBreakdown: { cash: number; upi: number; card: number; other: number } | null;
}

async function buildShiftRows(
  stationId: string,
  allReadings: MeterReading[],
  reconciliations: PaymentReconciliation[],
  allShifts: Shift[],
  prices: FuelPrice[],
  lubricantEntries: LubricantSaleEntry[]
): Promise<ShiftRow[]> {
  const shifts = allShifts.filter((s) => s.stationId === stationId);
  const dispensers = mockFuelDispensers.filter((d) => d.stationId === stationId);
  const userMap = Object.fromEntries(mockManagedUsers.map((u) => [u.id, u.name]));

  return shifts
    .filter((s) => s.status !== "Scheduled" && s.status !== "Cancelled")
    .map((shift) => {
      const shiftReadings = allReadings.filter((r) => r.shiftId === shift.id);
      const shiftReconciliations = reconciliations.filter((r) => r.shiftId === shift.id);
      const reconciliation =
        shiftReconciliations.find((r) => !r.id.startsWith("pr-lub-") && !r.salesRecordIds?.includes("LUBRICANTS")) ||
        shiftReconciliations[0];
      const attendantNames = shift.attendantIds.map((id) => userMap[id] || id).join(", ");

      const nozzleRows: NozzleRow[] = [];

      dispensers.forEach((dispenser) => {
        dispenser.nozzles.forEach((nozzle) => {
          const opening = shiftReadings.find(
            (r) => r.nozzleId === nozzle.id && r.readingType === "OPENING"
          );
          const closing = shiftReadings.find(
            (r) => r.nozzleId === nozzle.id && r.readingType === "CLOSING"
          );

          if (!opening && !closing) return;

          const price = prices.find((p) => p.fuelType.id === nozzle.fuelType.id);
          const volume =
            opening && closing
              ? Math.max(0, closing.readingValue - opening.readingValue)
              : null;
          const expectedAmount =
            volume !== null && price ? volume * price.currentPrice : null;

          nozzleRows.push({
            nozzleId: nozzle.id,
            nozzleNumber: nozzle.nozzleNumber,
            dispenserName: dispenser.name,
            fuelCode: nozzle.fuelType.code,
            openingReading: opening?.readingValue ?? null,
            closingReading: closing?.readingValue ?? null,
            volumeDispensed: volume,
            pricePerLitre: price?.currentPrice ?? null,
            expectedAmount,
          });
        });
      });

      const fuelExpected = nozzleRows.reduce((s, n) => s + (n.expectedAmount ?? 0), 0);
      const shiftLubs = lubricantEntries.filter((l) => l.shiftId === shift.id);
      const lubricantRevenue = shiftLubs.reduce((s, l) => s + l.totalAmount, 0);
      const totalExpected = Number((fuelExpected + lubricantRevenue).toFixed(2));
      const totalSubmitted = Number(
        shiftReconciliations.reduce((s, r) => s + r.recordedAmount, 0).toFixed(2)
      );
      const variance = totalSubmitted - totalExpected;
      const hasException =
        shiftReconciliations.length > 0 && Math.abs(variance) > EXCEPTION_THRESHOLD;

      const breakdown = reconciliation?.paymentBreakdown ?? [];
      const sumMethod = (method: "CASH" | "UPI" | "CARD" | "OTHER") =>
        breakdown
          .filter((b) => b.method === method)
          .reduce((sum, b) => sum + (b.amount ?? 0), 0);
      const paymentBreakdown = reconciliation
        ? {
            cash: sumMethod("CASH"),
            upi: sumMethod("UPI"),
            card: sumMethod("CARD"),
            other: sumMethod("OTHER"),
          }
        : null;

      return {
        shiftId: shift.id,
        shiftCode: shift.shiftCode,
        shiftDate: shift.shiftDate,
        shiftName: shift.name,
        attendantNames,
        status: shift.status,
        nozzles: nozzleRows,
        fuelExpected,
        lubricantRevenue,
        lubricantCount: shiftLubs.length,
        totalExpected,
        totalSubmitted,
        variance,
        hasException,
        reconciliationStatus: reconciliation?.status ?? "Pending",
        paymentBreakdown,
      };
    });
}

export function ShiftReconciliationView({ stationId = "stn-01" }: { stationId?: string }) {
  const [rows, setRows] = React.useState<ShiftRow[]>([]);
  const [expandedShift, setExpandedShift] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      meterReadingService.getReadings({ stationId }),
      salesService.getReconciliations({ stationId }),
      shiftService.getShifts({ stationId }),
      fuelPriceService.getStationFuelPrices(stationId),
      lubricantService.getEntries({ stationId }).catch(() => [] as LubricantSaleEntry[]),
    ])
      .then(([readings, reconciliations, shifts, prices, lubricantEntries]) =>
        buildShiftRows(stationId, readings, reconciliations, shifts, prices, lubricantEntries).then((built) => {
          if (!active) return;
          setRows(built);
          setExpandedShift((prev) => prev ?? built[0]?.shiftId ?? null);
          setError(null);
        })
      )
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load shift reconciliation data.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [stationId]);

  const exceptions = rows.filter((r) => r.hasException).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Shift Meter & Collection Reconciliation"
        description="Per-shift nozzle readings, expected collection (volume × price), vs actual submitted amount. Exceptions flagged automatically."
        actions={
          isLoading ? <Skeleton className="h-6 w-24 rounded-full" /> : error ? null : exceptions > 0 ? (
            <Badge variant="destructive" className="gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              {exceptions} Exception{exceptions > 1 ? "s" : ""}
            </Badge>
          ) : (
            <Badge variant="success" className="gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              All Matched
            </Badge>
          )
        }
      />

      <div className="space-y-3">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="border rounded-xl bg-card p-4 space-y-3">
              <Skeleton className="h-5 w-48" />
              <div className="flex gap-4">{[1, 2, 3].map(i => <Skeleton key={i} className="h-5 flex-1" />)}</div>
            </div>
          ))
        ) : error ? (
          <div className="text-center py-12 text-rose-600 dark:text-rose-400 text-sm border border-rose-500/30 rounded-lg bg-rose-500/5">
            {error}
          </div>
        ) : (
          <>
            {rows.map((shift) => (
              <ShiftCard
                key={shift.shiftId}
                shift={shift}
                expanded={expandedShift === shift.shiftId}
                onToggle={() =>
                  setExpandedShift(expandedShift === shift.shiftId ? null : shift.shiftId)
                }
              />
            ))}

            {rows.length === 0 && (
              <div className="text-center py-16 text-muted-foreground text-sm border rounded-lg">
                No shift data found for this station.
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function ShiftCard({
  shift,
  expanded,
  onToggle,
}: {
  shift: ShiftRow;
  expanded: boolean;
  onToggle: () => void;
}) {
  const varianceColor =
    Math.abs(shift.variance) <= EXCEPTION_THRESHOLD
      ? "text-emerald-600 dark:text-emerald-400"
      : shift.variance < 0
      ? "text-rose-600 dark:text-rose-400"
      : "text-amber-600 dark:text-amber-400";

  return (
    <div
      className={cn(
        "border rounded-xl bg-card overflow-hidden",
        shift.hasException && "border-rose-400/60 ring-1 ring-rose-400/20"
      )}
    >
      {/* Collapsible header */}
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/40 transition-colors text-left gap-4"
      >
        <div className="flex items-center gap-3 flex-wrap min-w-0">
          <span className="font-semibold text-sm shrink-0">{shift.shiftCode}</span>
          <span className="text-xs text-muted-foreground font-mono shrink-0">{shift.shiftDate}</span>
          <span className="text-xs text-muted-foreground truncate">{shift.attendantNames}</span>
          <Badge variant="outline" className="text-xs shrink-0">{shift.status}</Badge>
          {shift.hasException && (
            <Badge variant="destructive" className="text-xs gap-1 shrink-0">
              <AlertTriangle className="w-3 h-3" /> Exception
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="text-right hidden sm:block">
            <p className="text-xs text-muted-foreground">Expected</p>
            <p className="text-xs font-mono font-semibold">{formatCurrency(shift.totalExpected)}</p>
          </div>
          <div className="text-right hidden sm:block">
            <p className="text-xs text-muted-foreground">Submitted</p>
            <p className="text-xs font-mono font-semibold">{formatCurrency(shift.totalSubmitted)}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Variance</p>
            <p className={cn("text-xs font-mono font-semibold", varianceColor)}>
              {shift.variance >= 0 ? "+" : ""}
              {formatCurrency(shift.variance)}
            </p>
          </div>
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
          )}
        </div>
      </button>

      {/* Expanded nozzle breakdown table */}
      {expanded && (
        <div className="border-t border-border">
          {shift.nozzles.length === 0 ? (
            <p className="text-xs text-muted-foreground px-4 py-4">
              No meter readings submitted for this shift yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-muted/40 text-muted-foreground">
                    <th className="text-left px-4 py-2 font-medium">Nozzle</th>
                    <th className="text-left px-4 py-2 font-medium">Fuel</th>
                    <th className="text-right px-4 py-2 font-medium">Opening</th>
                    <th className="text-right px-4 py-2 font-medium">Closing</th>
                    <th className="text-right px-4 py-2 font-medium">Volume (L)</th>
                    <th className="text-right px-4 py-2 font-medium">Price/L</th>
                    <th className="text-right px-4 py-2 font-medium">Expected Amt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {shift.nozzles.map((n) => (
                    <tr key={n.nozzleId} className="hover:bg-muted/20">
                      <td className="px-4 py-2 font-mono">
                        <div className="font-semibold">{n.nozzleNumber}</div>
                        <div className="text-xs text-muted-foreground truncate max-w-[160px]">
                          {n.dispenserName}
                        </div>
                      </td>
                      <td className="px-4 py-2">
                        <Badge variant="outline" className="text-xs">{n.fuelCode}</Badge>
                      </td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums">
                        {n.openingReading !== null ? n.openingReading.toFixed(2) : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums">
                        {n.closingReading !== null ? n.closingReading.toFixed(2) : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums font-semibold">
                        {n.volumeDispensed !== null ? n.volumeDispensed.toFixed(2) : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums">
                        {n.pricePerLitre !== null ? `₹${n.pricePerLitre.toFixed(2)}` : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums font-semibold">
                        {n.expectedAmount !== null ? formatCurrency(n.expectedAmount) : <span className="text-muted-foreground">—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-muted/20 border-t border-border">
                    <td colSpan={6} className="px-4 py-2 text-right text-xs text-muted-foreground">
                      Fuel Meter Sales Expected:
                    </td>
                    <td className="px-4 py-2 text-right font-mono font-semibold text-xs">
                      {formatCurrency(shift.fuelExpected)}
                    </td>
                  </tr>
                  <tr className="bg-muted/20">
                    <td colSpan={6} className="px-4 py-2 text-right text-xs text-muted-foreground">
                      Lubricant Sales ({shift.lubricantCount} entries):
                    </td>
                    <td className="px-4 py-2 text-right font-mono font-semibold text-xs text-emerald-700 dark:text-emerald-400">
                      {formatCurrency(shift.lubricantRevenue)}
                    </td>
                  </tr>
                  <tr className="bg-muted/30 border-t border-border">
                    <td colSpan={6} className="px-4 py-2.5 text-right text-xs font-semibold">
                      Total Expected (Fuel + Lubricants):
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold text-sm">
                      {formatCurrency(shift.totalExpected)}
                    </td>
                  </tr>
                  <tr className="bg-muted/20">
                    <td colSpan={6} className="px-4 py-2 text-right text-xs font-semibold">
                      Total Submitted by Attendant:
                    </td>
                    <td className="px-4 py-2 text-right font-mono font-semibold text-sm">
                      {shift.totalSubmitted > 0 ? formatCurrency(shift.totalSubmitted) : (
                        <span className="text-muted-foreground text-xs">Not submitted</span>
                      )}
                    </td>
                  </tr>
                  <tr
                    className={cn(
                      "font-semibold border-t border-border",
                      shift.hasException
                        ? "bg-rose-50 dark:bg-rose-950/30"
                        : shift.totalSubmitted > 0
                        ? "bg-emerald-50 dark:bg-emerald-950/20"
                        : "bg-muted/10"
                    )}
                  >
                    <td colSpan={6} className="px-4 py-2.5 text-right text-xs">
                      {shift.hasException ? (
                        <span className="flex items-center justify-end gap-1 text-rose-700 dark:text-rose-400">
                          <AlertTriangle className="w-3.5 h-3.5" /> Exception — Variance:
                        </span>
                      ) : shift.totalSubmitted > 0 ? (
                        <span className="flex items-center justify-end gap-1 text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Matched — Variance:
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Awaiting submission</span>
                      )}
                    </td>
                    <td
                      className={cn(
                        "px-4 py-2.5 text-right font-mono font-semibold text-sm",
                        shift.hasException
                          ? "text-rose-700 dark:text-rose-400"
                          : shift.totalSubmitted > 0
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-muted-foreground"
                      )}
                    >
                      {shift.totalSubmitted > 0
                        ? `${shift.variance >= 0 ? "+" : ""}${formatCurrency(shift.variance)}`
                        : "—"}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}

          {shift.paymentBreakdown && (
            <div className="border-t border-border bg-muted/20 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="font-semibold text-muted-foreground">Payment Breakdown</span>
              <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
                <span>
                  <span className="text-muted-foreground font-sans">Cash: </span>
                  <span className="font-semibold">{formatCurrency(shift.paymentBreakdown.cash)}</span>
                </span>
                <span>
                  <span className="text-muted-foreground font-sans">UPI: </span>
                  <span className="font-semibold">{formatCurrency(shift.paymentBreakdown.upi)}</span>
                </span>
                <span>
                  <span className="text-muted-foreground font-sans">Card: </span>
                  <span className="font-semibold">{formatCurrency(shift.paymentBreakdown.card)}</span>
                </span>
                {shift.paymentBreakdown.other > 0 && (
                  <span>
                    <span className="text-muted-foreground font-sans">Other: </span>
                    <span className="font-semibold">{formatCurrency(shift.paymentBreakdown.other)}</span>
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
