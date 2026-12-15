"use client";

import { AppShell } from "@/components/layout/AppShell";
import { SettingsManagementView } from "@/features/settings/components/SettingsManagementView";

export default function AttendantProfilePage() {
  return (
    <AppShell>
      <div className="p-4 sm:p-6 w-full max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">My Profile</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your personal information and preferences.
          </p>
        </div>
        
        <SettingsManagementView roleMode="ATTENDANT" />
      </div>
    </AppShell>
  );
}
