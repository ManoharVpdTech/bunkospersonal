import * as React from "react";
import { Users, UserCheck, ShieldCheck, Fuel } from "lucide-react";
import { MetricCard } from "@/components/common/MetricCard";
import { Skeleton } from "@/components/ui/skeleton";
import { UserSummaryMetrics } from "@/types/user";

interface UserSummaryCardsProps {
  summary: UserSummaryMetrics;
  isLoading: boolean;
}

export function UserSummaryCards({ summary, isLoading }: UserSummaryCardsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="p-5 rounded-lg border border-border bg-card space-y-3">
            <div className="flex justify-between items-center">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-8 w-8 rounded-md" />
            </div>
            <Skeleton className="h-7 w-16" />
            <Skeleton className="h-3 w-32" />
          </div>
        ))}
      </div>
    );
  }

  const inactiveCount = summary.totalUsers - summary.activeUsers;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <MetricCard
        title="Total Organization Users"
        value={summary.totalUsers}
        secondaryValue="Registered"
        icon={<Users className="h-4 w-4" />}
        badge={{
          text: `${summary.activeUsers} Active`,
          variant: "neutral",
        }}
      />

      <MetricCard
        title="Active Operational Users"
        value={summary.activeUsers}
        secondaryValue={`of ${summary.totalUsers}`}
        icon={<UserCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
        badge={{
          text: inactiveCount > 0 ? `${inactiveCount} Inactive` : "All Active",
          variant: inactiveCount > 0 ? "warning" : "success",
        }}
      />

      <MetricCard
        title="Station Managers"
        value={summary.stationManagers}
        secondaryValue="Bunk In-Charge"
        icon={<ShieldCheck className="h-4 w-4 text-primary dark:text-primary" />}
        badge={{
          text: "Operations",
          variant: "info",
        }}
      />

      <MetricCard
        title="Pump Attendants / Operators"
        value={summary.pumpAttendants}
        secondaryValue="Dispensing Staff"
        icon={<Fuel className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
        badge={{
          text: "Forecourt",
          variant: "success",
        }}
      />
    </div>
  );
}
