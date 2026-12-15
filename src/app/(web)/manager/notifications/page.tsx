"use client";

import { AppShell } from "@/components/layout/AppShell";
import { NotificationCenter } from "@/features/notifications/components/NotificationCenter";

export default function ManagerNotificationsPage() {
  return (
    <AppShell>
      <div className="p-4 sm:p-6 md:p-8 w-full max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Notifications</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Review alerts, operational verifications, and compliance warnings for your station.
          </p>
        </div>
        
        <NotificationCenter />
      </div>
    </AppShell>
  );
}
