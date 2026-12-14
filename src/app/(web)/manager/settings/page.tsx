"use client";

import { AppShell } from "@/components/layout/AppShell";
import { SettingsManagementView } from "@/features/settings/components/SettingsManagementView";

export default function ManagerSettingsPage() {
  return (
    <AppShell>
      <div className="p-4 sm:p-6 md:p-8 w-full max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Station Settings</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your personal profile and view operational settings for your assigned station.
          </p>
        </div>
        
        <SettingsManagementView roleMode="MANAGER" />
      </div>
    </AppShell>
  );
}
