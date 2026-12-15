"use client";

import * as React from "react";
import {
  Bell,
  AlertTriangle,
  CheckCircle2,
  Info,
  XOctagon,
  CheckCheck,
  BellOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { useShell } from "@/components/layout/ShellContext";
import { SystemNotification } from "@/types/notification";
import { cn } from "@/lib/utils";

export function NotificationBell({ className }: { className?: string }) {
  const {
    notifications,
    unreadNotificationCount,
    markAllNotificationsAsRead,
    markNotificationAsRead,
  } = useShell();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="icon-sm"
          className={cn(
            "relative rounded-md border-border bg-card focus-visible:ring-2 focus-visible:ring-ring",
            className
          )}
          aria-label={`Notifications (${unreadNotificationCount} unread)`}
        >
          <Bell className="h-4 w-4 text-foreground/80" />
          {unreadNotificationCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-xs font-semibold text-white animate-in zoom-in">
              {unreadNotificationCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-80 sm:w-96 p-0" align="end">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border p-3 bg-muted/30">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold tracking-normal text-foreground">
              Notifications
            </span>
            {unreadNotificationCount > 0 ? (
              <Badge variant="destructive" size="sm">
                {unreadNotificationCount} New
              </Badge>
            ) : (
              <Badge variant="neutral" size="sm">
                All Read
              </Badge>
            )}
          </div>

          {unreadNotificationCount > 0 && (
            <button
              onClick={markAllNotificationsAsRead}
              className="text-xs text-primary hover:underline font-medium cursor-pointer flex items-center gap-1"
            >
              <CheckCheck className="h-3 w-3" /> Mark all read
            </button>
          )}
        </div>

        {/* List / Empty State */}
        <div className="max-h-80 overflow-y-auto divide-y divide-border/60">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
              <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center text-muted-foreground mb-2">
                <BellOff className="h-5 w-5" />
              </div>
              <p className="text-xs font-semibold text-foreground">No notifications</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Operational alerts and telemetry notices will appear here.
              </p>
            </div>
          ) : (
            notifications.map((item: SystemNotification) => {
              const isUnread = item.status === "UNREAD";
              
              const formatTimestamp = (dateStr: string) => {
                const date = new Date(dateStr);
                return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              };
              return (
                <div
                  key={item.id}
                  onClick={() => markNotificationAsRead(item.id)}
                  className={cn(
                    "p-3 text-xs transition-colors hover:bg-muted/50 flex gap-2.5 cursor-pointer relative",
                    isUnread ? "bg-primary/5" : "bg-card"
                  )}
                >
                  {/* Status icon */}
                  <div className="mt-0.5 shrink-0">
                    {item.severity === "WARNING" && (
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                    )}
                    {item.severity === "INFO" && (
                      <Info className="h-4 w-4 text-sky-600" />
                    )}
                    {item.severity === "CRITICAL" && (
                      <XOctagon className="h-4 w-4 text-rose-600" />
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 space-y-0.5 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={cn(
                          "text-xs leading-tight truncate",
                          isUnread ? "font-semibold text-foreground" : "font-medium text-foreground/80"
                        )}
                      >
                        {item.title}
                      </span>
                      <span className="text-xs text-muted-foreground whitespace-nowrap pl-1">
                        {formatTimestamp(item.createdAt)}
                      </span>
                    </div>

                    <p className="text-muted-foreground text-xs leading-relaxed line-clamp-2">
                      {item.message}
                    </p>

                    {item.stationId && (
                      <span className="inline-block text-xs font-mono text-muted-foreground/80 pt-0.5">
                        {item.stationId}
                      </span>
                    )}
                  </div>

                  {/* Unread dot */}
                  {isUnread && (
                    <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0 self-center" />
                  )}
                </div>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
