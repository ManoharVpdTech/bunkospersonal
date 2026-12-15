"use client";

import { AppShell } from "@/components/layout/AppShell";
import { DailyOperationsView } from "@/features/daily-operations/components/DailyOperationsView";

export default function ManagerOperationsPage() {
  return (
    <AppShell>
      <div className="p-4 sm:p-6 md:p-8 w-full max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Daily Operations</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Station operational overview and exception management.
          </p>
        </div>
        
        <DailyOperationsView />
      </div>
    </AppShell>
  );
}
