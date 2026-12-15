"use client";

import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AnalyticsManagementView } from "@/features/analytics/components/AnalyticsManagementView";

export default function ManagerAnalyticsPage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <div className="p-4 sm:p-6 md:p-8 w-full max-w-7xl mx-auto space-y-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Station Analytics</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Visualize operational trends for your assigned station.
            </p>
          </div>
          
          <AnalyticsManagementView />
        </div>
      </AuthGuard>
    </AppShell>
  );
}
