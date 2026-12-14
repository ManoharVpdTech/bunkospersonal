import * as React from "react";
import { SystemNotification } from "@/types/notification";
import { FuelStation } from "@/types/station";
import { AlertTriangle, Info, XOctagon, BellOff, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface NotificationListProps {
  notifications: SystemNotification[];
  stations: FuelStation[];
  onMarkAsRead: (id: string) => void;
}

export function NotificationList({ notifications, stations, onMarkAsRead }: NotificationListProps) {
  if (notifications.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center bg-card rounded-lg border border-border h-64">
        <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center text-muted-foreground mb-4">
          <BellOff className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-semibold text-foreground">You're all caught up!</h3>
        <p className="text-sm text-muted-foreground mt-1 max-w-md">
          There are no notifications matching your current filters.
        </p>
      </div>
    );
  }

  const formatTime = (dateStr: string) => {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(dateStr));
  };

  const getStationName = (id?: string) => {
    if (!id) return null;
    const station = stations.find(s => s.id === id);
    return station ? station.name : id;
  };

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="divide-y divide-border/60">
        {notifications.map((item) => {
          const isUnread = item.status === "UNREAD";
          const stationName = getStationName(item.stationId);
          
          return (
            <div
              key={item.id}
              onClick={() => isUnread && onMarkAsRead(item.id)}
              className={cn(
                "p-4 sm:p-5 transition-colors hover:bg-muted/30 flex gap-4 cursor-pointer relative group",
                isUnread ? "bg-primary/[0.02]" : "bg-card"
              )}
            >
              {/* Status icon */}
              <div className="mt-1 shrink-0 hidden sm:block">
                <div className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-full",
                  item.severity === "WARNING" ? "bg-amber-100 text-amber-600 dark:bg-amber-900/30" :
                  item.severity === "INFO" ? "bg-sky-100 text-sky-600 dark:bg-sky-900/30" :
                  "bg-rose-100 text-rose-600 dark:bg-rose-900/30"
                )}>
                  {item.severity === "WARNING" && <AlertTriangle className="h-5 w-5" />}
                  {item.severity === "INFO" && <Info className="h-5 w-5" />}
                  {item.severity === "CRITICAL" && <XOctagon className="h-5 w-5" />}
                </div>
              </div>
              
              {/* Mobile Status indicator */}
              <div className="mt-0.5 shrink-0 sm:hidden">
                {item.severity === "WARNING" && <AlertTriangle className="h-4 w-4 text-amber-600" />}
                {item.severity === "INFO" && <Info className="h-4 w-4 text-sky-600" />}
                {item.severity === "CRITICAL" && <XOctagon className="h-4 w-4 text-rose-600" />}
              </div>

              {/* Content */}
              <div className="flex-1 space-y-1.5 min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "text-sm leading-tight truncate",
                        isUnread ? "font-semibold text-foreground" : "font-medium text-foreground/80"
                      )}
                    >
                      {item.title}
                    </span>
                    {isUnread && (
                      <Badge variant="destructive" className="h-4 px-1 py-0 text-xs">NEW</Badge>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {formatTime(item.createdAt)}
                  </span>
                </div>

                <p className="text-muted-foreground text-sm leading-relaxed max-w-3xl">
                  {item.message}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <Badge variant="outline" className="text-xs font-mono text-muted-foreground bg-muted/30">
                    {item.type.replace(/_/g, " ")}
                  </Badge>
                  
                  {stationName && (
                    <Badge variant="outline" className="text-xs text-muted-foreground">
                      {stationName}
                    </Badge>
                  )}
                  
                  {item.actionUrl && (
                    <Button asChild variant="link" className="h-auto p-0 text-xs ml-auto">
                      <Link href={item.actionUrl} onClick={(e) => e.stopPropagation()}>
                        View Details <ExternalLink className="h-3 w-3 ml-1" />
                      </Link>
                    </Button>
                  )}
                </div>
              </div>

              {/* Unread dot */}
              {isUnread && (
                <span className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
