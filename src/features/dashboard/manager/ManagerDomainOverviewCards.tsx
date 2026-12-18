"use client";

import { InlineSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import {
  Gauge,
  FileCheck2,
  Wrench,
  ClipboardCheck,
  Users,
  ChevronRight,
} from "lucide-react";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants/routes";
import { useDispensers } from "@/features/dispensers/hooks/useDispensers";
import { useCompliance } from "@/features/compliance/hooks/useCompliance";
import { useMaintenance } from "@/features/maintenance/hooks/useMaintenance";
import { useAudits } from "@/features/audits/hooks/useAudits";
import { useStationAttendants } from "@/features/users/hooks/useStationAttendants";
import { MockAttendantVerificationService } from "@/features/attendant-verification/services/attendantVerificationService";

interface ManagerDomainOverviewCardsProps {
  stationId: string;
}

export function ManagerDomainOverviewCards({ stationId }: ManagerDomainOverviewCardsProps) {
  // 1. Dispensers
  const { summary: dispenserSummary, isLoading: dispenserLoading } = useDispensers(stationId);

  // 2. Compliance
  const { summary: complianceSummary, loading: complianceLoading } = useCompliance();

  // 3. Maintenance
  const { summary: maintenanceSummary, loading: maintenanceLoading } = useMaintenance();

  // 4. Audits & Reconciliations
  const { summary: auditSummary, loading: auditLoading } = useAudits();

  // 5. Attendants
  const { summary: attendantSummary, isLoading: attendantLoading } = useStationAttendants(stationId);

  // Attendant verification queue count
  const [queue, setQueue] = React.useState<{ stationId: string; count: number | null }>();

  React.useEffect(() => {
    let isMounted = true;
    if (!stationId) return;

    MockAttendantVerificationService.getMetrics(stationId)
      .then((m) => {
        if (isMounted) {
          setQueue({ stationId, count: m.pendingTotal });
        }
      })
      .catch(() => {
        if (isMounted) setQueue({ stationId, count: null });
      });

    return () => {
      isMounted = false;
    };
  }, [stationId]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold tracking-tight text-foreground">
            Station Operational Domains
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Key operational states across equipment, regulatory compliance, audits, and staff.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-4">
        {/* 1. Dispensers & Nozzles */}
        <Card className="border-border bg-card flex flex-col justify-between hover:border-primary/40 transition-colors">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-md bg-primary/10 text-primary flex items-center justify-center">
                  <Gauge className="h-4 w-4" />
                </div>
                <CardTitle className="text-xs font-semibold text-foreground">
                  Dispensers & Nozzles
                </CardTitle>
              </div>
              <Badge variant="outline" size="sm" className="font-mono text-xs">
                {dispenserLoading && !dispenserSummary ? <span aria-hidden="true" className="bunk-skeleton inline-block rounded-md h-3 w-8" /> : dispenserSummary?.totalDispensers ?? 0} Units
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1 space-y-2 text-xs">
            <div className="flex justify-between py-0.5 border-b border-border/40">
              <span className="text-muted-foreground">Active Nozzles</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400 font-mono">
                {dispenserLoading && !dispenserSummary ? <span aria-hidden="true" className="bunk-skeleton inline-block rounded-md h-3 w-8" /> : dispenserSummary?.activeNozzles ?? 0}
              </span>
            </div>
            <div className="flex justify-between py-0.5 border-b border-border/40">
              <span className="text-muted-foreground">Unavailable Nozzles</span>
              <span className="font-semibold text-amber-600 dark:text-amber-400 font-mono">
                {dispenserLoading && !dispenserSummary ? <span aria-hidden="true" className="bunk-skeleton inline-block rounded-md h-3 w-8" /> : dispenserSummary?.inactiveNozzles ?? 0}
              </span>
            </div>
            <div className="flex justify-between py-0.5">
              <span className="text-muted-foreground">Online Dispensers</span>
              <span className="font-semibold text-foreground font-mono">
                {dispenserLoading && !dispenserSummary ? <span aria-hidden="true" className="bunk-skeleton inline-block rounded-md h-3 w-8" /> : dispenserSummary?.activeDispensers ?? 0}
              </span>
            </div>
          </CardContent>
          <CardFooter className="p-3 pt-0 border-t border-border/40 bg-muted/10">
            <Button variant="ghost" size="sm" asChild className="w-full text-xs h-7 justify-between">
              <Link href={ROUTES.MANAGER.DISPENSERS}>
                <span>View Dispensers</span>
                <ChevronRight className="h-3 w-3" />
              </Link>
            </Button>
          </CardFooter>
        </Card>

        {/* 2. Compliance & Safety */}
        <Card className="border-border bg-card flex flex-col justify-between hover:border-primary/40 transition-colors">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-md bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                  <FileCheck2 className="h-4 w-4" />
                </div>
                <CardTitle className="text-xs font-semibold text-foreground">
                  Compliance & Safety
                </CardTitle>
              </div>
              <Badge variant="outline" size="sm" className="font-mono text-xs">
                {complianceLoading && !complianceSummary ? <span aria-hidden="true" className="bunk-skeleton inline-block rounded-md h-3 w-8" /> : complianceSummary?.totalDocuments ?? 0} Docs
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1 space-y-2 text-xs">
            <div className="flex justify-between py-0.5 border-b border-border/40">
              <span className="text-muted-foreground">Valid / Active</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400 font-mono">
                {complianceLoading && !complianceSummary ? <span aria-hidden="true" className="bunk-skeleton inline-block rounded-md h-3 w-8" /> : complianceSummary?.active ?? 0}
              </span>
            </div>
            <div className="flex justify-between py-0.5 border-b border-border/40">
              <span className="text-muted-foreground">Expiring Soon</span>
              <span className="font-semibold text-amber-600 dark:text-amber-400 font-mono">
                {complianceLoading && !complianceSummary ? <span aria-hidden="true" className="bunk-skeleton inline-block rounded-md h-3 w-8" /> : complianceSummary?.expiringSoon ?? 0}
              </span>
            </div>
            <div className="flex justify-between py-0.5">
              <span className="text-muted-foreground">Expired Documents</span>
              <span className="font-semibold text-destructive font-mono">
                {complianceLoading && !complianceSummary ? <span aria-hidden="true" className="bunk-skeleton inline-block rounded-md h-3 w-8" /> : complianceSummary?.expired ?? 0}
              </span>
            </div>
          </CardContent>
          <CardFooter className="p-3 pt-0 border-t border-border/40 bg-muted/10">
            <Button variant="ghost" size="sm" asChild className="w-full text-xs h-7 justify-between">
              <Link href={ROUTES.MANAGER.COMPLIANCE}>
                <span>View Compliance</span>
                <ChevronRight className="h-3 w-3" />
              </Link>
            </Button>
          </CardFooter>
        </Card>

        {/* 3. Equipment & Maintenance */}
        <Card className="border-border bg-card flex flex-col justify-between hover:border-primary/40 transition-colors">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Wrench className="h-4 w-4" />
                </div>
                <CardTitle className="text-xs font-semibold text-foreground">
                  Maintenance & Assets
                </CardTitle>
              </div>
              <Badge variant="outline" size="sm" className="font-mono text-xs">
                {maintenanceLoading && !maintenanceSummary ? <span aria-hidden="true" className="bunk-skeleton inline-block rounded-md h-3 w-8" /> : maintenanceSummary?.totalOpen ?? 0} Open
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1 space-y-2 text-xs">
            <div className="flex justify-between py-0.5 border-b border-border/40">
              <span className="text-muted-foreground">In Progress</span>
              <span className="font-semibold text-sky-600 dark:text-sky-400 font-mono">
                {maintenanceLoading && !maintenanceSummary ? <span aria-hidden="true" className="bunk-skeleton inline-block rounded-md h-3 w-8" /> : maintenanceSummary?.inProgress ?? 0}
              </span>
            </div>
            <div className="flex justify-between py-0.5 border-b border-border/40">
              <span className="text-muted-foreground">Pending Review</span>
              <span className="font-semibold text-amber-600 dark:text-amber-400 font-mono">
                {maintenanceLoading && !maintenanceSummary ? <span aria-hidden="true" className="bunk-skeleton inline-block rounded-md h-3 w-8" /> : maintenanceSummary?.pendingVerification ?? 0}
              </span>
            </div>
            <div className="flex justify-between py-0.5">
              <span className="text-muted-foreground">Critical / High</span>
              <span className="font-semibold text-destructive font-mono">
                {maintenanceLoading && !maintenanceSummary ? <span aria-hidden="true" className="bunk-skeleton inline-block rounded-md h-3 w-8" /> : maintenanceSummary?.criticalHigh ?? 0}
              </span>
            </div>
          </CardContent>
          <CardFooter className="p-3 pt-0 border-t border-border/40 bg-muted/10">
            <Button variant="ghost" size="sm" asChild className="w-full text-xs h-7 justify-between">
              <Link href={ROUTES.MANAGER.MAINTENANCE}>
                <span>View Maintenance</span>
                <ChevronRight className="h-3 w-3" />
              </Link>
            </Button>
          </CardFooter>
        </Card>

        {/* 4. Audit & Reconciliation */}
        <Card className="border-border bg-card flex flex-col justify-between hover:border-primary/40 transition-colors">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                  <ClipboardCheck className="h-4 w-4" />
                </div>
                <CardTitle className="text-xs font-semibold text-foreground">
                  Audit & Reconciliation
                </CardTitle>
              </div>
              <Badge variant="outline" size="sm" className="font-mono text-xs">
                {auditLoading && !auditSummary ? <span aria-hidden="true" className="bunk-skeleton inline-block rounded-md h-3 w-8" /> : auditSummary?.openReconciliations ?? 0} Variances
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1 space-y-2 text-xs">
            <div className="flex justify-between py-0.5 border-b border-border/40">
              <span className="text-muted-foreground">Open Variances</span>
              <span className="font-semibold text-destructive font-mono">
                {auditLoading && !auditSummary ? <span aria-hidden="true" className="bunk-skeleton inline-block rounded-md h-3 w-8" /> : auditSummary?.openReconciliations ?? 0}
              </span>
            </div>
            <div className="flex justify-between py-0.5 border-b border-border/40">
              <span className="text-muted-foreground">Under Review</span>
              <span className="font-semibold text-amber-600 dark:text-amber-400 font-mono">
                {auditLoading && !auditSummary ? <span aria-hidden="true" className="bunk-skeleton inline-block rounded-md h-3 w-8" /> : auditSummary?.underReviewReconciliations ?? 0}
              </span>
            </div>
            <div className="flex justify-between py-0.5">
              <span className="text-muted-foreground">Verification Queue</span>
              <span className="font-semibold text-primary font-mono">
                {stationId && queue?.stationId !== stationId ? <InlineSkeleton /> : (queue?.count ?? "—")} Pending
              </span>
            </div>
          </CardContent>
          <CardFooter className="p-3 pt-0 border-t border-border/40 bg-muted/10">
            <Button variant="ghost" size="sm" asChild className="w-full text-xs h-7 justify-between">
              <Link href={ROUTES.MANAGER.AUDIT}>
                <span>View Audit</span>
                <ChevronRight className="h-3 w-3" />
              </Link>
            </Button>
          </CardFooter>
        </Card>

        {/* 5. Pump Attendants */}
        <Card className="border-border bg-card flex flex-col justify-between hover:border-primary/40 transition-colors">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <Users className="h-4 w-4" />
                </div>
                <CardTitle className="text-xs font-semibold text-foreground">
                  Pump Attendants
                </CardTitle>
              </div>
              <Badge variant="outline" size="sm" className="font-mono text-xs">
                {attendantLoading && !attendantSummary ? <span aria-hidden="true" className="bunk-skeleton inline-block rounded-md h-3 w-8" /> : attendantSummary?.totalAttendants ?? 0} Staff
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1 space-y-2 text-xs">
            <div className="flex justify-between py-0.5 border-b border-border/40">
              <span className="text-muted-foreground">Active Operators</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400 font-mono">
                {attendantLoading && !attendantSummary ? <span aria-hidden="true" className="bunk-skeleton inline-block rounded-md h-3 w-8" /> : attendantSummary?.activeAttendants ?? 0}
              </span>
            </div>
            <div className="flex justify-between py-0.5 border-b border-border/40">
              <span className="text-muted-foreground">Currently On Shift</span>
              <span className="font-semibold text-primary font-mono">
                {attendantLoading && !attendantSummary ? <span aria-hidden="true" className="bunk-skeleton inline-block rounded-md h-3 w-8" /> : attendantSummary?.currentlyOnShift ?? 0}
              </span>
            </div>
            <div className="flex justify-between py-0.5">
              <span className="text-muted-foreground">Verification Items</span>
              <span className="font-semibold text-amber-600 dark:text-amber-400 font-mono">
                {attendantLoading && !attendantSummary ? <span aria-hidden="true" className="bunk-skeleton inline-block rounded-md h-3 w-8" /> : attendantSummary?.pendingVerification ?? 0}
              </span>
            </div>
          </CardContent>
          <CardFooter className="p-3 pt-0 border-t border-border/40 bg-muted/10">
            <Button variant="ghost" size="sm" asChild className="w-full text-xs h-7 justify-between">
              <Link href={ROUTES.MANAGER.ATTENDANTS}>
                <span>View Attendants</span>
                <ChevronRight className="h-3 w-3" />
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
