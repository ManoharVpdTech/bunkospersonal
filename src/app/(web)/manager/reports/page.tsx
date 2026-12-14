"use client";

import * as React from "react";
import { Layers, FileText } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ManagerTabbedWorkspace } from "@/features/dashboard/manager/ManagerTabbedWorkspace";
import { ReportsManagementView } from "@/features/reports/components/ReportsManagementView";
import { DailyWorkReportsView } from "@/features/daily-work-reports/components/DailyWorkReportsView";

export default function ManagerReportsPage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <ManagerTabbedWorkspace
          title="Reports & PDF"
          description="Review station activity by day or shift and download PDF reports"
          basePath="/manager/reports"
          defaultTab="reports"
          tabs={[
            {
              value: "reports",
              label: "Station Reports",
              icon: <Layers className="h-3.5 w-3.5" />,
              content: <ReportsManagementView />,
            },
            {
              value: "daily-work",
              label: "Daily Work & PDF",
              icon: <FileText className="h-3.5 w-3.5" />,
              content: <DailyWorkReportsView />,
            },
          ]}
        />
      </AuthGuard>
    </AppShell>
  );
}
