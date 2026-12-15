"use client";

import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AuditManagementView } from "@/features/audits/components/AuditManagementView";

export default function ManagerAuditPage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <div className="p-4 sm:p-6 md:p-8 w-full max-w-7xl mx-auto space-y-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Audit & Reconciliation</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Review operational events and manage variances for your station.
            </p>
          </div>
          
          <AuditManagementView />
        </div>
      </AuthGuard>
    </AppShell>
  );
}
