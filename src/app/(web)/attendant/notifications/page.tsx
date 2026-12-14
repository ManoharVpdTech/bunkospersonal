"use client";

import { AppShell } from "@/components/layout/AppShell";
import { NotificationCenter } from "@/features/notifications/components/NotificationCenter";

export default function AttendantNotificationsPage() {
  return (
    <AppShell>
      <div className="p-4 sm:p-6 md:p-8 w-full max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Notifications</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Review status updates and operational instructions for your shift.
          </p>
        </div>
        
        <NotificationCenter />
      </div>
    </AppShell>
  );
}
