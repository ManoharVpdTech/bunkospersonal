import * as React from "react";
import { VarianceMetrics } from "@/types/variance-management";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, FileSearch, CheckCircle, Flame, Gauge, Boxes } from "lucide-react";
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

export function VarianceManagementSummaryCards({ metrics }: { metrics: VarianceMetrics }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      <MetricCard title="Open Variances" value={metrics.openVariances} icon={AlertCircle} isAlert />
      <MetricCard title="Under Review" value={metrics.underReview} icon={FileSearch} />
      <MetricCard title="Resolved" value={metrics.resolved} icon={CheckCircle} />
      <MetricCard title="Critical/High" value={metrics.criticalHighSeverity} icon={Flame} isAlert />
      <MetricCard title="Meter Variances" value={metrics.meterVariances} icon={Gauge} />
      <MetricCard title="Inventory Variances" value={metrics.inventoryVariances} icon={Boxes} />
    </div>
  );
}
