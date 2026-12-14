import * as React from "react";
import { VerificationMetrics } from "@/types/attendant-verification";
import { Card, CardContent } from "@/components/ui/card";
import { FileCheck, Gauge, Droplets, ScrollText, AlertTriangle, ArrowLeftRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  title: string;
  value: number;
  icon: React.ElementType;
  isAlert?: boolean;
}

function MetricCard({ title, value, icon: Icon, isAlert }: MetricCardProps) {
  return (
    <Card className={cn(
      "border-l-4",
      isAlert && value > 0 ? "border-l-rose-500" : "border-l-primary"
    )}>
      <CardContent className="p-4 flex items-center justify-between">
        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="text-2xl font-semibold text-foreground">{value}</p>
        </div>
        <div className={cn(
          "p-3 rounded-full",
          isAlert && value > 0 ? "bg-rose-100 text-rose-600 dark:bg-rose-900/30" : "bg-primary/10 text-primary"
        )}>
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
}

interface AttendantVerificationSummaryCardsProps {
  metrics: VerificationMetrics;
}

export function AttendantVerificationSummaryCards({ metrics }: AttendantVerificationSummaryCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      <MetricCard 
        title="Total Pending" 
        value={metrics.pendingTotal} 
        icon={FileCheck} 
      />
      <MetricCard 
        title="Meter Readings" 
        value={metrics.meterReadings} 
        icon={Gauge} 
      />
      <MetricCard 
        title="Fuel Dispensing" 
        value={metrics.fuelDispensing} 
        icon={Droplets} 
      />
      <MetricCard 
        title="Sales/Recon" 
        value={metrics.salesReconciliation} 
        icon={ScrollText} 
      />
      <MetricCard 
        title="Returned" 
        value={metrics.returnedForCorrection} 
        icon={ArrowLeftRight} 
        isAlert
      />
      <MetricCard 
        title="Variances" 
        value={metrics.variances} 
        icon={AlertTriangle} 
        isAlert
      />
    </div>
  );
}
