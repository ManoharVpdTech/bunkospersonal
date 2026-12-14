"use client";

import * as React from "react";
import { Fuel, Package, BookOpenCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ManagerTabbedWorkspace } from "@/features/dashboard/manager/ManagerTabbedWorkspace";
import { InventoryManagementView } from "@/features/inventory/components/InventoryManagementView";
import { DailyFuelRegisterView } from "@/features/inventory/components/DailyFuelRegisterView";
import { ManagerLubricantsView } from "@/features/lubricants/components/ManagerLubricantsView";

export default function ManagerInventoryPage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <ManagerTabbedWorkspace
          title="Inventory & Lubricants"
          description="Tank fuel stock, daily stock register (DSR), movement ledger, and lubricant catalog and sales."
          basePath="/manager/inventory"
          defaultTab="fuel"
          tabs={[
            {
              value: "fuel",
              label: "Fuel Inventory",
              icon: <Fuel className="h-3.5 w-3.5" />,
              content: <InventoryManagementView forcedRole="STATION_MANAGER" />,
            },
            {
              value: "dsr",
              label: "Daily Register (DSR)",
              icon: <BookOpenCheck className="h-3.5 w-3.5" />,
              content: <DailyFuelRegisterView />,
            },
            {
              value: "lubricants",
              label: "Lubricants & Sales",
              icon: <Package className="h-3.5 w-3.5" />,
              content: <ManagerLubricantsView />,
            },
          ]}
        />
      </AuthGuard>
    </AppShell>
  );
}
