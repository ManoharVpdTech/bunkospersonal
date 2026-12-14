"use client";

import * as React from "react";
import Link from "next/link";
import { useShell } from "@/components/layout/ShellContext";
import { useAuth } from "@/lib/auth/AuthContext";
import { useDashboardData } from "@/features/dashboard/hooks/useDashboardData";
import { dashboardService } from "@/features/dashboard/services/dashboardService";
import { salesService } from "@/features/sales/services/salesService";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DashboardMetricGrid } from "@/components/dashboard/DashboardMetricGrid";
import { DashboardAlertList } from "@/components/dashboard/DashboardAlertList";
import { TankStatusCard } from "@/components/dashboard/DashboardStatusCard";
import { DashboardLoadingState } from "@/components/dashboard/DashboardLoadingState";
import { DashboardErrorState } from "@/components/dashboard/DashboardErrorState";
import { ManagerLubricantsSummaryWidget } from "@/features/lubricants/components/ManagerLubricantsSummaryWidget";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status/StatusBadge";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  CheckCircle2,
  Clock,
  ChevronRight,
  IndianRupee,
  Banknote,
  QrCode,
  CreditCard,
  Layers,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { ROUTES } from "@/lib/constants/routes";

export function ManagerDashboardView() {
  const { currentStation } = useShell();
  const { user } = useAuth();
  const managerName = user?.fullName || user?.id || "Station Manager";

  const [lubRefreshTick, setLubRefreshTick] = React.useState(0);
  const [reconcilingShiftId, setReconcilingShiftId] = React.useState<string | null>(null);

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

  if (isLoading) {
    return <DashboardLoadingState />;
  }

  if (error || !data) {
    return <DashboardErrorState onRetry={refresh} />;
  }

  const kpis = [
    data.metrics.todaySales,
    data.metrics.fuelDispensed,
    data.metrics.openingDipStock,
    data.metrics.activeAttendants,
    data.metrics.cashReconciled,
    data.metrics.dipVariance,
  ];

  return (
    <div className="space-y-6 select-none">
      {/* 1. Header with Active Shift Banner */}
      <DashboardHeader
        title="Station Manager Operations Terminal"
        description="Shift coordination, physical dip measurements, meter variance audit, and attendant verification."
        stationName={data.stationName}
        lastRefreshedAt={data.lastRefreshedAt}
        isRefreshing={isRefreshing}
        onRefresh={handleRefreshAll}
        actions={
          <Badge variant="default" size="sm" className="gap-1.5 px-3 py-1 font-semibold text-xs bg-primary">
            <Clock className="h-3.5 w-3.5" />
            <span>{data.activeShift.shiftCode} Active</span>
          </Badge>
        }
      />

      {/* 2. Top Metric KPI Grid */}
      <DashboardMetricGrid metrics={kpis} columns={3} />

      {/* 3. Core Shift Operations Workspace (Collections, Lubricants, Roster & Tank Alerts) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Payment Collections Breakdown (Cash, UPI, Card, Other) */}
          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="p-4 pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <IndianRupee className="h-4 w-4 text-primary" />
                  <div>
                    <CardTitle className="text-sm font-semibold text-foreground">
                      Payment Collections Breakdown (Cash, UPI, Card &amp; Other)
                    </CardTitle>
                    <CardDescription className="text-xs text-muted-foreground">
                      Attendant-wise handover channels recorded during shifts.
                    </CardDescription>
                  </div>
                </div>
                <Button variant="ghost" size="sm" asChild className="h-7 px-2 text-xs gap-1">
                  <Link href={ROUTES.MANAGER.SALES}>
                    <span>Sales &amp; Reconciliation</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-0 space-y-4">
              {/* Channel Method Summary Tiles */}
              {(() => {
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
                return (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {channels.map((ch) => {
                      const Icon = ch.icon;
                      return (
                        <div key={ch.label} className="rounded-lg border border-border bg-muted/20 p-3">
                          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                            <span className="flex items-center gap-1 font-medium">
                              <Icon className={`h-3.5 w-3.5 ${ch.color}`} />
                              {ch.label}
                            </span>
                            <span className="font-mono text-[10px]">{ch.share}</span>
                          </div>
                          <p className="text-sm font-bold font-mono mt-1 text-foreground">
                            {formatCurrency(ch.amount)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              {/* Attendant Payment Handover Table */}
              {data.paymentCollections && data.paymentCollections.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Shift &amp; Type</TableHead>
                        <TableHead>Attendant</TableHead>
                        <TableHead className="text-right">Cash</TableHead>
                        <TableHead className="text-right">UPI</TableHead>
                        <TableHead className="text-right">Card</TableHead>
                        <TableHead className="text-right">Other</TableHead>
                        <TableHead className="text-right">Total Collected</TableHead>
                        <TableHead className="text-center">Status</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.paymentCollections.slice(0, 8).map((pc) => (
                        <TableRow key={pc.id}>
                          <TableCell className="text-xs">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold font-mono text-foreground">{pc.shiftCode}</span>
                              <Badge variant="outline" className="text-[10px]">
                                {pc.scope}
                              </Badge>
                            </div>
                            <p className="text-[10px] text-muted-foreground font-mono">{pc.saleDate}</p>
                          </TableCell>
                          <TableCell className="text-xs font-medium text-foreground">
                            {pc.attendantName}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            {formatCurrency(pc.cashAmount)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            {formatCurrency(pc.upiAmount)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            {formatCurrency(pc.cardAmount)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs text-muted-foreground">
                            {formatCurrency(pc.otherAmount)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs font-bold">
                            <div>{formatCurrency(pc.recordedAmount)}</div>
                            {pc.expectedAmount > 0 && Math.abs(pc.variance) > 0.01 && (
                              <span className={`text-[10px] ${pc.variance < 0 ? "text-rose-600" : "text-amber-600"}`}>
                                Var: {pc.variance >= 0 ? "+" : ""}{formatCurrency(pc.variance)}
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-center">
                            <StatusBadge status={pc.status as never} size="sm" />
                          </TableCell>
                          <TableCell className="text-right">
                            {pc.status === "Submitted" ? (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-[11px] px-2"
                                disabled={reconcilingShiftId === (pc.id || pc.shiftId)}
                                onClick={() => handleVerifyPayment(pc.shiftId, pc.id)}
                              >
                                {reconcilingShiftId === (pc.id || pc.shiftId) ? "Verifying..." : "Verify"}
                              </Button>
                            ) : (
                              <Button variant="ghost" size="sm" asChild className="h-7 text-[11px] px-2">
                                <Link href={ROUTES.MANAGER.SALES}>Details</Link>
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="text-center py-4 border border-dashed rounded-lg text-xs text-muted-foreground">
                  No payment collections submitted yet for this station.
                </div>
              )}
            </CardContent>
          </Card>

          {/* Lubricants & Additives Sales Handover */}
          <ManagerLubricantsSummaryWidget
            stationId={currentStation?.id || data.stationId}
            refreshTrigger={lubRefreshTick}
          />

          {/* Attendant Shift Roster Table */}
          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="p-4 pb-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-primary" />
                  <CardTitle className="text-sm font-semibold text-foreground">
                    On-Duty Pump Attendant Roster
                  </CardTitle>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" size="sm" className="font-mono text-[10px]">
                    {data.attendantRoster.length} Operators Assigned
                  </Badge>
                  <Button variant="ghost" size="sm" asChild className="h-6 px-1.5 text-[11px] gap-1">
                    <Link href={ROUTES.MANAGER.ATTENDANTS}>
                      <span>Roster</span>
                      <ChevronRight className="h-3 w-3" />
                    </Link>
                  </Button>
                </div>
              </div>
              <CardDescription className="text-xs text-muted-foreground">
                Assigned dispenser bays, meter submission status, and cash collected.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-1">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Attendant / Bay</TableHead>
                    <TableHead>Assigned Nozzles</TableHead>
                    <TableHead className="text-center">Opening Meter</TableHead>
                    <TableHead className="text-center">Closing Meter</TableHead>
                    <TableHead className="text-right">Cash Handover</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.attendantRoster.map((op) => (
                    <TableRow key={op.operatorId}>
                      <TableCell className="font-medium text-xs">
                        <div>
                          <p className="font-semibold text-foreground">{op.operatorName}</p>
                          <p className="text-[10px] text-muted-foreground font-mono">{op.bay}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs font-mono text-muted-foreground">
                        {op.nozzles}
                      </TableCell>
                      <TableCell className="text-center">
                        {op.openingSubmitted ? (
                          <Badge variant="success" size="sm" className="text-[10px]">
                            <CheckCircle2 className="h-3 w-3 mr-0.5" /> Logged
                          </Badge>
                        ) : (
                          <Badge variant="warning" size="sm" className="text-[10px]">Pending</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        {op.closingSubmitted ? (
                          <Badge variant="success" size="sm" className="text-[10px]">Submitted</Badge>
                        ) : (
                          <Badge variant="neutral" size="sm" className="text-[10px]">In Progress</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums">
                        <div className="font-bold text-foreground">
                          {formatCurrency(op.cashCollected)}
                        </div>
                        {(op.cashCollected > 0 || (op.upiAmount ?? 0) > 0 || (op.cardAmount ?? 0) > 0) && (
                          <div className="text-[10px] text-muted-foreground space-x-1.5">
                            <span>Cash {formatCurrency(op.cashAmount ?? op.cashCollected)}</span>
                            {(op.upiAmount ?? 0) > 0 && <span>• UPI {formatCurrency(op.upiAmount ?? 0)}</span>}
                            {(op.cardAmount ?? 0) > 0 && <span>• Card {formatCurrency(op.cardAmount ?? 0)}</span>}
                            {(op.otherAmount ?? 0) > 0 && <span>• Other {formatCurrency(op.otherAmount ?? 0)}</span>}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <StatusBadge status={op.status} size="sm" />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        {/* Tank Storage & Operational Alerts */}
        <div className="space-y-6">
          <TankStatusCard tanks={data.tanks} />

          <DashboardAlertList
            title="Shift Operational Alerts"
            description="Immediate action items for current station shift."
            alerts={data.alerts}
          />
        </div>
      </div>
    </div>
  );
}
