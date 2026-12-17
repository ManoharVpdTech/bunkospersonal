"use client";

import * as React from "react";
import Link from "next/link";
import { useShell } from "@/components/layout/ShellContext";
import { useDashboardData } from "@/features/dashboard/hooks/useDashboardData";
import { dashboardService } from "@/features/dashboard/services/dashboardService";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DashboardMetricGrid } from "@/components/dashboard/DashboardMetricGrid";
import { DashboardAlertList } from "@/components/dashboard/DashboardAlertList";
import { TankStatusCard } from "@/components/dashboard/DashboardStatusCard";
import { DashboardLoadingState } from "@/components/dashboard/DashboardLoadingState";
import { DashboardErrorState } from "@/components/dashboard/DashboardErrorState";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  Clock,
  ChevronRight,
  IndianRupee,
  Banknote,
  QrCode,
  CreditCard,
  Layers,
  Droplets,
  ClipboardCheck,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { ROUTES } from "@/lib/constants/routes";

export function ManagerDashboardView() {
  const { currentStation } = useShell();

  const fetcher = React.useCallback(
    () => dashboardService.getManagerDashboard(currentStation?.id),
    [currentStation?.id]
  );

  const { data, isLoading, isRefreshing, error, refresh } = useDashboardData(
    fetcher,
    currentStation?.id
  );

  const handleRefreshAll = React.useCallback(async () => {
    setLubRefreshTick((t) => t + 1);
    await refresh();
  }, [refresh]);

  const handleVerifyPayment = React.useCallback(
    async (shiftId: string, reconciliationId?: string) => {
      const trackingId = reconciliationId || shiftId;
      setReconcilingShiftId(trackingId);
      try {
        await salesService.reconcileShift(shiftId, managerName, undefined, reconciliationId);
        await refresh();
      } finally {
        setReconcilingShiftId(null);
      }
    },
    [managerName, refresh]
  );

  if (isLoading && !data) {
    return <DashboardLoadingState variant="manager" />;
  }

  if (error || !data) {
    return <DashboardErrorState onRetry={refresh} />;
  }

  // Concise 4-card executive summary (removed duplicate Reconciled = Today's Sales & Tank Stock repeated in TankStatusCard)
  const kpis = [
    data.metrics.todaySales,
    data.metrics.fuelDispensed,
    data.metrics.activeAttendants,
    data.metrics.dipVariance,
  ];

  const cashAmt = data.activeShift.cashCollectedAmount || 0;
  const upiAmt = data.activeShift.upiCollectedAmount ?? 0;
  const cardAmt = data.activeShift.cardCollectedAmount ?? 0;
  const otherAmt = data.activeShift.creditSalesAmount || 0;
  const channelSum = cashAmt + upiAmt + cardAmt + otherAmt;
  const pct = (v: number) => (channelSum > 0 ? `${((v / channelSum) * 100).toFixed(0)}%` : "0%");
  const channels = [
    { label: "Cash", amount: cashAmt, share: pct(cashAmt), icon: Banknote, color: "text-emerald-600" },
    { label: "UPI / QR", amount: upiAmt, share: pct(upiAmt), icon: QrCode, color: "text-sky-600" },
    { label: "Card / POS", amount: cardAmt, share: pct(cardAmt), icon: CreditCard, color: "text-indigo-600" },
    { label: "Other / Credit", amount: otherAmt, share: pct(otherAmt), icon: Layers, color: "text-amber-600" },
  ];

  const pendingHandovers = (data.paymentCollections || []).filter((p) => p.status === "Submitted").length;
  const loggedOpenCount = data.attendantRoster.filter((op) => op.openingSubmitted).length;
  const submittedCloseCount = data.attendantRoster.filter((op) => op.closingSubmitted).length;

  return (
    <div className="space-y-6 select-none">
      {/* 1. Header with Active Shift Banner */}
      <DashboardHeader
        title="Station Manager Overview"
        description="Live station summary, shift collections, tank storage levels, and operational alerts."
        stationName={data.stationName}
        lastRefreshedAt={data.lastRefreshedAt}
        isRefreshing={isRefreshing}
        onRefresh={refresh}
        actions={
          <Badge variant="default" size="sm" className="gap-1.5 px-3 py-1 font-semibold text-xs bg-primary">
            <Clock className="h-3.5 w-3.5" />
            <span>{data.activeShift.shiftCode} Active</span>
          </Badge>
        }
      />

      {/* 2. Top Metric KPI Grid (4 Summary Cards) */}
      <DashboardMetricGrid metrics={kpis} columns={4} />

      {/* 3. Concise Operations Workspace + Tank Storage & Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="min-w-0 lg:col-span-2 space-y-6">
          {/* Payment Collections Channel Summary (detailed table lives in Sales & Shift Reconciliation) */}
          <Card className="border-border bg-card">
            <CardHeader className="p-4 pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <IndianRupee className="h-4 w-4 text-primary" />
                  <div>
                    <CardTitle className="text-sm font-semibold text-foreground">
                      Shift Collections Summary
                    </CardTitle>
                    <CardDescription className="text-xs text-muted-foreground">
                      Live channel totals across active station shifts.
                    </CardDescription>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {pendingHandovers > 0 && (
                    <Badge variant="warning" size="sm" className="text-xs">
                      {pendingHandovers} Pending Verify
                    </Badge>
                  )}
                  <Button variant="ghost" size="sm" asChild className="h-7 px-2 text-xs gap-1">
                    <Link href={ROUTES.MANAGER.SALES}>
                      <span>Sales &amp; Reconciliation</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {channels.map((ch) => {
                  const Icon = ch.icon;
                  return (
                    <div key={ch.label} className="rounded-lg border border-border bg-muted/20 p-3">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="flex items-center gap-1 font-medium">
                          <Icon className={`h-3.5 w-3.5 ${ch.color}`} />
                          {ch.label}
                        </span>
                        <span className="font-mono text-xs">{ch.share}</span>
                      </div>
                      <p className="text-sm font-semibold font-mono mt-1 text-foreground">
                        {formatCurrency(ch.amount)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Compact Quick Summary Cards for Staff Roster, Verifications & Lubricants */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="p-4 pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-primary" />
                    <CardTitle className="text-sm font-semibold text-foreground">
                      Active Shift Roster
                    </CardTitle>
                  </div>
                  <Badge variant="outline" size="sm" className="font-mono text-[10px]">
                    {data.attendantRoster.length} On Duty
                  </Badge>
                </div>
                <CardDescription className="text-xs text-muted-foreground">
                  Attendant meter and shift submission progress.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 pt-1 space-y-3">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-md border border-border bg-muted/20 p-2.5">
                    <span className="text-[10px] text-muted-foreground block uppercase">Opening Logged</span>
                    <span className="font-mono font-bold text-foreground">
                      {loggedOpenCount} / {data.attendantRoster.length}
                    </span>
                  </div>
                  <div className="rounded-md border border-border bg-muted/20 p-2.5">
                    <span className="text-[10px] text-muted-foreground block uppercase">Closing Submitted</span>
                    <span className="font-mono font-bold text-foreground">
                      {submittedCloseCount} / {data.attendantRoster.length}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <Button variant="outline" size="sm" asChild className="h-7 text-xs gap-1">
                    <Link href={ROUTES.MANAGER.STAFF}>
                      <span>Staff Roster</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  <Button variant="ghost" size="sm" asChild className="h-7 text-xs gap-1">
                    <Link href={ROUTES.MANAGER.VERIFICATION}>
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      <span>Verifications</span>
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="p-4 pb-2">
                <div className="flex items-center gap-2">
                  <Droplets className="h-4 w-4 text-primary" />
                  <CardTitle className="text-sm font-semibold text-foreground">
                    Lubricants &amp; Inventory
                  </CardTitle>
                </div>
                <CardDescription className="text-xs text-muted-foreground">
                  Manage catalog products, stock adjustments, and attendant lubricant sales.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 pt-1 flex flex-col justify-between gap-3">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-md border border-border bg-muted/20 p-2.5">
                    <span className="text-[10px] text-muted-foreground block uppercase">Storage Tanks</span>
                    <span className="font-mono font-bold text-foreground">
                      {data.tanks.length} Monitored
                    </span>
                  </div>
                  <div className="rounded-md border border-border bg-muted/20 p-2.5">
                    <span className="text-[10px] text-muted-foreground block uppercase">Tank Stock</span>
                    <span className="font-mono font-bold text-foreground">
                      {data.metrics.openingDipStock.value}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <Button variant="outline" size="sm" asChild className="h-7 text-xs gap-1">
                    <Link href={`${ROUTES.MANAGER.INVENTORY}?tab=lubricants`}>
                      <span>Lubricants Ledger</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  <Button variant="ghost" size="sm" asChild className="h-7 text-xs gap-1">
                    <Link href={ROUTES.MANAGER.INVENTORY}>
                      <span>Fuel Stock</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Tank Storage & Operational Alerts */}
        <div className="min-w-0 space-y-6">
          <TankStatusCard tanks={data.tanks} />

          <DashboardAlertList
            title="Shift alerts"
            description="Items to review during this shift"
            alerts={data.alerts}
          />
        </div>
      </div>
    </div>
  );
}
