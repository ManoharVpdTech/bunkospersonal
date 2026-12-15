"use client";

import * as React from "react";
import { Receipt, Scale } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { useShell } from "@/components/layout/ShellContext";
import { ManagerTabbedWorkspace } from "@/features/dashboard/manager/ManagerTabbedWorkspace";
import { SalesManagementView } from "@/features/sales/components/SalesManagementView";
import { ShiftReconciliationView } from "@/features/shift-reconciliation/ShiftReconciliationView";

function ManagerSalesContent() {
  const { currentStation } = useShell();
  const stationId = currentStation?.id || "stn-01";

  return (
    <ManagerTabbedWorkspace
      title="Sales & Shift Reconciliation"
      description="Reconcile each shift by matching sales with cash, UPI and card payments"
      basePath="/manager/sales"
      defaultTab="collections"
      tabs={[
        {
          value: "collections",
          label: "Sales & Collections",
          icon: <Receipt className="h-3.5 w-3.5" />,
          content: <SalesManagementView forcedRole="STATION_MANAGER" />,
        },
        {
          value: "shift-reconciliation",
          label: "Shift Reconciliation",
          icon: <Scale className="h-3.5 w-3.5" />,
          content: <ShiftReconciliationView stationId={stationId} />,
        },
      ]}
    />
  );
}

export default function ManagerSalesPage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <ManagerSalesContent />
      </AuthGuard>
    </AppShell>
  );
}
