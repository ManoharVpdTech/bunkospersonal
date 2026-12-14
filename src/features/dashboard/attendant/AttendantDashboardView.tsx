"use client";

import * as React from "react";
import Link from "next/link";
import { useDashboardData } from "@/features/dashboard/hooks/useDashboardData";
import { dashboardService } from "@/features/dashboard/services/dashboardService";
import { useLubricants } from "@/features/lubricants/hooks/useLubricants";
import { useAttendantShiftHistory } from "@/features/shifts/hooks/useAttendantShiftHistory";
import { useSales } from "@/features/sales/hooks/useSales";
import { formatLubricantBaseQty } from "@/features/lubricants/services/lubricantService";
import { getTodayDateString } from "@/mocks/lubricants/lubricantMockData";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DashboardMetricGrid } from "@/components/dashboard/DashboardMetricGrid";
import { DashboardLoadingState } from "@/components/dashboard/DashboardLoadingState";
import { DashboardErrorState } from "@/components/dashboard/DashboardErrorState";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/status/StatusBadge";
import {
  Gauge,
  Clock,
  Coins,
  QrCode,
  FileText,
  AlertCircle,
  CreditCard,
  Droplets,
  ChevronRight,
  Send,
  Package,
} from "lucide-react";
import { formatCurrency, formatVolume, formatMeterReading } from "@/lib/utils";
import { ROUTES } from "@/lib/constants/routes";

export function AttendantDashboardView() {
  const fetcher = React.useCallback(
    () => dashboardService.getAttendantDashboard(),
    []
  );

  const { data, isLoading, isRefreshing, error, refresh } = useDashboardData(fetcher);
  const { activeShift } = useAttendantShiftHistory();
  const { summary: lubSummary } = useLubricants(
    activeShift
      ? { stationId: activeShift.stationId, shiftId: activeShift.id }
      : { saleDate: getTodayDateString() }
  );
  const { allReconciliations } = useSales();

  const shiftRecons = React.useMemo(() => {
    if (!activeShift) return [];
    return allReconciliations.filter((r) => r.shiftId === activeShift.id);
  }, [allReconciliations, activeShift]);

  const activeRecon = React.useMemo(() => {
    return (
      shiftRecons.find((r) => !r.id.startsWith("pr-lub-") && !r.salesRecordIds?.includes("LUBRICANTS")) ||
      shiftRecons[0] ||
      null
    );
  }, [shiftRecons]);

  const submittedRecons = shiftRecons.filter((r) => r.status !== "Draft");
  const sumMethod = (method: string) =>
    submittedRecons.reduce(
      (acc, rec) => acc + (rec.paymentBreakdown.find((b) => b.method === method)?.amount ?? 0),
      0
    );
  const cashAmt = sumMethod("CASH");
  const upiAmt = sumMethod("UPI");
  const cardAmt = sumMethod("CARD");
  const totalHandover = cashAmt + upiAmt + cardAmt;
  const reconStatus = activeRecon?.status ?? null;

  if (isLoading) {
    return <DashboardLoadingState />;
  }

  if (error || !data) {
    return <DashboardErrorState onRetry={refresh} />;
  }

  const isShiftStarted = Boolean(activeShift && activeShift.status !== "Scheduled");

  const kpis = [
    isShiftStarted ? data.metrics.myVolumeDispensed : { ...data.metrics.myVolumeDispensed, value: "0 L" },
    isShiftStarted ? data.metrics.totalVehiclesServed : { ...data.metrics.totalVehiclesServed, value: "0" },
    isShiftStarted ? data.metrics.cashInHand : { ...data.metrics.cashInHand, value: "₹0" },
    isShiftStarted ? data.metrics.digitalSlipPayments : { ...data.metrics.digitalSlipPayments, value: "₹0" },
  ];

  return (
    <div className="space-y-6 select-none max-w-5xl mx-auto">
      {/* 1. Header with Duty Status */}
      <DashboardHeader
        title="Pump Attendant Duty Terminal"
        description="Active duty session, nozzle meters, digital slips, and shift handover."
        stationName={data.stationName}
        stationCode={data.stationCode}
        lastRefreshedAt={data.lastRefreshedAt}
        isRefreshing={isRefreshing}
        onRefresh={refresh}
        actions={
          <Badge variant="default" size="sm" className="gap-1.5 px-3 py-1 font-semibold text-xs bg-primary">
            <Clock className="h-3.5 w-3.5" />
            <span>
              {activeShift
                ? `${activeShift.shiftCode} (${activeShift.status})`
                : `${data.currentShift.shiftCode} (${data.currentShift.elapsedTime})`}
            </span>
          </Badge>
        }
      />

      {/* 2. Top Metric KPI Grid (4 Cards) */}
      <DashboardMetricGrid metrics={kpis} columns={4} />

      {/* 3. Primary Action-Oriented Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {/* Card 1: Assigned Nozzles & Meter Status */}
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="p-4 pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Gauge className="h-4 w-4 text-primary" />
                <CardTitle className="text-sm font-semibold text-foreground">
                  Assigned Bay &amp; Nozzles
                </CardTitle>
              </div>
              <Badge variant="outline" size="sm" className="font-mono">
                {data.dutyAssignment.dispenserBay}
              </Badge>
            </div>
            <CardDescription className="text-xs text-muted-foreground">
              Verify your opening totalizers and record closing meter readings before shift close.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-4 pt-0 space-y-3">
            {!isShiftStarted ? (
              <div className="p-4 rounded-lg border border-dashed border-border bg-muted/20 text-center text-xs text-muted-foreground">
                {activeShift
                  ? "Shift is scheduled and has not started yet. Start the shift to view assigned bay and nozzle readings."
                  : "No active shift assigned."}
              </div>
            ) : (
              data.dutyAssignment.assignedNozzles.map((nozzle) => (
              <div
                key={nozzle.id}
                className="p-3 rounded-lg border border-border bg-muted/20 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-foreground">
                      {nozzle.nozzleName}
                    </span>
                    <span className="text-[10px] text-muted-foreground font-mono ml-2">
                      {nozzle.fuelGrade}
                    </span>
                  </div>
                  <StatusBadge status="Active" size="sm" />
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-1">
                  <div className="bg-card p-2 rounded border border-border">
                    <span className="text-[10px] text-muted-foreground block uppercase">Opening Reading</span>
                    <span className="font-bold text-foreground tabular-nums">
                      {formatMeterReading(nozzle.openingMeterReading)}
                    </span>
                  </div>
                  <div className="bg-card p-2 rounded border border-border">
                    <span className="text-[10px] text-muted-foreground block uppercase">Closing Reading</span>
                    <span className="font-bold text-primary tabular-nums">
                      {nozzle.closingMeterReading ? formatMeterReading(nozzle.closingMeterReading) : "Pending"}
                    </span>
                  </div>
                </div>

                {nozzle.salesVolumeLitres && (
                  <div className="flex justify-between items-center text-[11px] text-muted-foreground pt-1">
                    <span>Shift Volume Sold:</span>
                    <span className="font-bold text-foreground font-mono">
                      {formatVolume(nozzle.salesVolumeLitres)}
                    </span>
                  </div>
                )}
              </div>
            )))}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
              <Button className="w-full text-xs font-semibold gap-1.5" asChild>
                <Link href={`${ROUTES.ATTENDANT.METER_READINGS}?tab=Closing`}>
                  <Gauge className="h-4 w-4" />
                  <span>Fuel Meter Readings</span>
                </Link>
              </Button>
              <Button variant="outline" className="w-full text-xs font-semibold gap-1.5" asChild>
                <Link href={`${ROUTES.ATTENDANT.METER_READINGS}?work=lubricants`}>
                  <Package className="h-4 w-4" />
                  <span>Lubricant Stock Work</span>
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Shift Collection Handover — real data */}
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="p-4 pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Coins className="h-4 w-4 text-amber-600" />
                <CardTitle className="text-sm font-semibold text-foreground">
                  Shift Collection Handover
                </CardTitle>
              </div>
              <Badge
                variant={reconStatus === "Reconciled" ? "success" : reconStatus ? "info" : "warning"}
                size="sm"
              >
                {reconStatus ?? "Pending"}
              </Badge>
            </div>
            <CardDescription className="text-xs text-muted-foreground">
              Total payment collections recorded during your shift session.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-4 pt-0 space-y-3">
            {activeRecon && reconStatus !== "Draft" ? (
              // Payment submitted — show breakdown + total
              <>
                <div className="p-3.5 rounded-lg border border-border bg-muted/20 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded bg-amber-100 dark:bg-amber-950/50 flex items-center justify-center text-amber-700">
                        <Coins className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-foreground">Physical Cash</p>
                        <p className="text-[10px] text-muted-foreground">Notes and coins</p>
                      </div>
                    </div>
                    <span className="font-mono text-sm font-bold text-foreground">{formatCurrency(cashAmt)}</span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-border/60">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded bg-sky-100 dark:bg-sky-950/50 flex items-center justify-center text-sky-700">
                        <QrCode className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-foreground">UPI / QR</p>
                        <p className="text-[10px] text-muted-foreground">Digital slips</p>
                      </div>
                    </div>
                    <span className="font-mono text-sm font-bold text-foreground">{formatCurrency(upiAmt)}</span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-border/60">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded bg-violet-100 dark:bg-violet-950/50 flex items-center justify-center text-violet-700">
                        <CreditCard className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-foreground">Card / POS</p>
                        <p className="text-[10px] text-muted-foreground">Debit &amp; credit swipes</p>
                      </div>
                    </div>
                    <span className="font-mono text-sm font-bold text-foreground">{formatCurrency(cardAmt)}</span>
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/60 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">Total Shift Revenue:</span>
                    <span className="text-base font-bold font-mono text-emerald-800 dark:text-emerald-300">{formatCurrency(totalHandover)}</span>
                  </div>
                  {(lubSummary?.totalRevenue ?? 0) > 0 && (
                    <div className="flex items-center justify-between text-[11px] text-emerald-800/80 dark:text-emerald-300/80">
                      <span>Includes Lubricant Sales ({lubSummary?.totalEntries ?? 0} entries):</span>
                      <span className="font-mono font-semibold">{formatCurrency(lubSummary?.totalRevenue ?? 0)}</span>
                    </div>
                  )}
                </div>
              </>
            ) : (
              // No payment yet — prompt to enter
              <div className="flex flex-col items-center justify-center py-8 gap-2 text-center">
                <Coins className="h-8 w-8 text-muted-foreground/40" />
                <p className="text-sm font-medium text-muted-foreground">No payment recorded yet</p>
                <p className="text-xs text-muted-foreground">Submit payment in Shift Work to see collections here.</p>
              </div>
            )}

            <Button variant="default" className="w-full text-xs font-semibold gap-2" asChild>
              <Link href={`${ROUTES.ATTENDANT.METER_READINGS}?tab=Submit`}>
                <Send className="h-4 w-4" />
                <span>Submit Shift Handover to Manager</span>
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* 3.5 Lubricants Sales Quick Module */}
      <Card className="border-border bg-card shadow-xs">
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Droplets className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-semibold text-foreground">
                  Lubricants &amp; Additives Stock Readings
                </h3>
                <Badge variant="outline" size="sm" className="text-[10px] font-mono">
                  {lubSummary?.totalEntries ?? 0} Items Logged Today
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Record Opening &amp; Closing stock counts for station lubricants (bottles, packets, jars &amp; cans).
              </p>
              <div className="flex items-center gap-4 text-[11px] font-mono text-muted-foreground pt-0.5 flex-wrap">
                <span>
                  Today Total: <strong className="text-foreground">{formatCurrency(lubSummary?.totalRevenue ?? 0)}</strong>
                </span>
                <span>
                  Liquid: <strong className="text-foreground">{formatLubricantBaseQty(lubSummary?.totalLiquidMl ?? 0, "ml")}</strong>
                </span>
                <span>
                  Packets: <strong className="text-foreground">{lubSummary?.totalPacketsSold ?? 0}</strong>
                </span>
              </div>
            </div>
          </div>

          <Button asChild size="sm" className="text-xs font-semibold gap-1.5 shrink-0">
            <Link href={`${ROUTES.ATTENDANT.METER_READINGS}?work=lubricants`}>
              <span>Open Lubricants Shift Work</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </Button>
        </CardContent>
      </Card>

      {/* 4. Recent Customer Slips & Shift Alerts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        <div className="md:col-span-2">
          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="p-4 pb-2">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                <CardTitle className="text-sm font-semibold text-foreground">
                  Recent Digital Receipts &amp; Slips
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-1">
              <div className="divide-y divide-border/60">
                {data.recentSlips.map((slip) => (
                  <div key={slip.id} className="py-2.5 first:pt-1 last:pb-0 flex items-center justify-between gap-2">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-foreground">{slip.id}</span>
                        <Badge variant="outline" size="sm" className="text-[10px]">{slip.paymentMode}</Badge>
                      </div>
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {slip.time} {slip.vehicleNo && `• ${slip.vehicleNo}`}
                      </span>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-xs font-bold text-foreground">{formatCurrency(slip.amount)}</p>
                      <p className="text-[10px] text-muted-foreground font-mono">{formatVolume(slip.volumeLitres)} {slip.fuelGrade}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="p-4 pb-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-amber-600" />
                <CardTitle className="text-sm font-semibold text-foreground">
                  Shift Reminder
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-1 space-y-3">
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs space-y-1">
                <p className="font-semibold text-amber-900 dark:text-amber-200">Shift Handover Checklist</p>
                <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80 leading-relaxed">
                  1. Double-check digital closing meters.<br />
                  2. Hand over collected cash to Manager.<br />
                  3. Verify QR slip printout vouchers.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
