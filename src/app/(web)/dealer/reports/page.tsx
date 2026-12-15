"use client";

import { AppShell } from "@/components/layout/AppShell";
import { ReportsManagementView } from "@/features/reports/components/ReportsManagementView";

export default function DealerReportsPage() {
  return (
    <AppShell>
      <div className="p-4 sm:p-6 md:p-8 w-full max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Operational Reports</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Generate and view detailed reports across your organization.
          </p>
        </div>
        
        <ReportsManagementView />
      </div>
    </AppShell>
  );
}
