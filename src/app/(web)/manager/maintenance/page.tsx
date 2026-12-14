"use client";

import * as React from "react";
import { Wrench, Gauge, FileCheck2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ManagerTabbedWorkspace } from "@/features/dashboard/manager/ManagerTabbedWorkspace";
import { MaintenanceManagementView } from "@/features/maintenance";
import { ManagerDispenserView } from "@/features/dispensers";
import { ComplianceManagementView } from "@/features/compliance";

export default function ManagerMaintenancePage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <ManagerTabbedWorkspace
          title="Equipment & Compliance"
          description="Pump maintenance tickets, dispenser/nozzle configuration, and station statutory compliance."
          basePath="/manager/maintenance"
          defaultTab="maintenance"
          tabs={[
            {
              value: "maintenance",
              label: "Maintenance",
              icon: <Wrench className="h-3.5 w-3.5" />,
              content: <MaintenanceManagementView />,
            },
            {
              value: "dispensers",
              label: "Dispensers & Nozzles",
              icon: <Gauge className="h-3.5 w-3.5" />,
              content: <ManagerDispenserView />,
            },
            {
              value: "compliance",
              label: "Compliance & Safety",
              icon: <FileCheck2 className="h-3.5 w-3.5" />,
              content: <ComplianceManagementView />,
            },
          ]}
        />
      </AuthGuard>
    </AppShell>
  );
}
