import * as React from "react";
import { DailyOperationsSummary } from "@/types/daily-operations";
import { Card, CardContent } from "@/components/ui/card";
import { Clock, AlertTriangle, Droplets, CheckCircle, SearchCode, ScrollText, ClipboardList } from "lucide-react";
import Link from "next/link";
import { ROUTES } from "@/lib/constants/routes";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  title: string;
  value: number;
  icon: React.ElementType;
  href: string;
  isAlert?: boolean;
}

function MetricCard({ title, value, icon: Icon, href, isAlert }: MetricCardProps) {
  return (
    <Link href={href} className="block group h-full">
      <Card
        className={cn(
          "h-full transition-colors hover:bg-muted/50 border-l-4 overflow-hidden",
          isAlert && value > 0 ? "border-l-rose-500" : "border-l-primary"
        )}
      >
        <CardContent className="p-4 h-full flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 flex flex-col justify-between gap-2 h-full">
            <p className="text-xs sm:text-sm font-medium text-muted-foreground leading-snug min-h-[2.5rem] flex items-center">
              {title}
            </p>
            <p className="text-2xl font-bold text-foreground tabular-nums leading-none">
              {value}
            </p>
          </div>
          <div
            className={cn(
              "p-2.5 rounded-full shrink-0",
              isAlert && value > 0 ? "bg-rose-100 text-rose-600 dark:bg-rose-900/30" : "bg-primary/10 text-primary"
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

interface DailyOperationsSummaryCardsProps {
  summary: DailyOperationsSummary;
}

export function DailyOperationsSummaryCards({ summary }: DailyOperationsSummaryCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <MetricCard 
        title="Active Shifts" 
        value={summary.activeShifts} 
        icon={Clock} 
        href={ROUTES.MANAGER.SHIFTS} 
      />
      <MetricCard 
        title="Pending Verifications" 
        value={summary.shiftsPendingVerification} 
        icon={CheckCircle} 
        href={ROUTES.MANAGER.SHIFTS} 
        isAlert
      />
      <MetricCard 
        title="Pending Meter Readings" 
        value={summary.meterReadingsPending} 
        icon={SearchCode} 
        href={ROUTES.MANAGER.METER_READINGS} 
        isAlert
      />
      <MetricCard 
        title="Pending Sales Reconciliation" 
        value={summary.salesPendingReconciliation} 
        icon={ScrollText} 
        href={ROUTES.MANAGER.SALES} 
        isAlert
      />
      <MetricCard 
        title="Inventory Alerts" 
        value={summary.inventoryAlerts} 
        icon={Droplets} 
        href={ROUTES.MANAGER.INVENTORY} 
        isAlert
      />
      <MetricCard 
        title="Delivery Discrepancies" 
        value={summary.deliveryDiscrepancies} 
        icon={AlertTriangle} 
        href={ROUTES.MANAGER.DELIVERIES} 
        isAlert
      />
      <MetricCard 
        title="Open Variances" 
        value={summary.openVariances} 
        icon={ClipboardList} 
        href={ROUTES.MANAGER.AUDIT} 
        isAlert
      />
      <MetricCard 
        title="Maintenance / Compliance" 
        value={summary.maintenanceIssues + summary.complianceAlerts} 
        icon={AlertTriangle} 
        href={ROUTES.MANAGER.MAINTENANCE} 
        isAlert
      />
    </div>
  );
}
