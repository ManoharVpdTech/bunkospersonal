"use client";

import * as React from "react";
import { Gauge, Droplets } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ManagerTabbedWorkspace } from "@/features/dashboard/manager/ManagerTabbedWorkspace";
import { MeterReadingManagementView } from "@/features/meter-readings/components/MeterReadingManagementView";
import { FuelDispensingManagementView } from "@/features/fuel-dispensing/components/FuelDispensingManagementView";

export default function ManagerMeterReadingsPage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <ManagerTabbedWorkspace
          title="Meter Readings & Fuel Dispensing"
          description="Verify shift opening/closing nozzle meters alongside live fuel dispensing records."
          basePath="/manager/meter-readings"
          defaultTab="meters"
          tabs={[
            {
              value: "meters",
              label: "Meter Readings",
              icon: <Gauge className="h-3.5 w-3.5" />,
              content: <MeterReadingManagementView forcedRole="STATION_MANAGER" />,
            },
            {
              value: "dispensing",
              label: "Fuel Dispensing",
              icon: <Droplets className="h-3.5 w-3.5" />,
              content: <FuelDispensingManagementView forcedRole="STATION_MANAGER" />,
            },
          ]}
        />
      </AuthGuard>
    </AppShell>
  );
}
