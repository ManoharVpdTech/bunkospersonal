"use client";

import { AppShell } from "@/components/layout/AppShell";
import { AnalyticsManagementView } from "@/features/analytics/components/AnalyticsManagementView";

export default function DealerAnalyticsPage() {
  return (
    <AppShell>
      <div className="p-4 sm:p-6 md:p-8 w-full max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Business Analytics</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Visualize organizational performance and operational trends.
          </p>
        </div>
        
        <AnalyticsManagementView />
      </div>
    </AppShell>
  );
}
