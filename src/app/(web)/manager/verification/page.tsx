"use client";

import * as React from "react";
import { CheckSquare, AlertTriangle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ManagerTabbedWorkspace } from "@/features/dashboard/manager/ManagerTabbedWorkspace";
import { AttendantVerificationView } from "@/features/attendant-verification/components/AttendantVerificationView";
import { VarianceManagementView } from "@/features/variance-management/components/VarianceManagementView";

export default function ManagerVerificationPage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <ManagerTabbedWorkspace
          title="Verification & Exceptions"
          description="Check submitted shifts and investigate variances (differences between expected and recorded amounts)"
          basePath="/manager/verification"
          defaultTab="attendants"
          tabs={[
            {
              value: "attendants",
              label: "Attendant Verification",
              icon: <CheckSquare className="h-3.5 w-3.5" />,
              content: <AttendantVerificationView />,
            },
            {
              value: "variances",
              label: "Variance Management",
              icon: <AlertTriangle className="h-3.5 w-3.5" />,
              content: <VarianceManagementView />,
            },
          ]}
        />
      </AuthGuard>
    </AppShell>
  );
}
