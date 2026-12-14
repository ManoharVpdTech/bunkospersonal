"use client";

import * as React from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status/StatusBadge";
import { RoleBadge } from "./RoleBadge";
import { ManagedUser } from "@/types/user";
import { FuelStation } from "@/types/station";
import {
  Building2,
  Calendar,
  Clock,
  Globe,
  Mail,
  Pencil,
  Phone,
  PowerOff,
  CheckCircle2,
  Shield,
  ShieldAlert,
} from "lucide-react";

interface UserDetailsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: ManagedUser | null;
  stationMap: Map<string, FuelStation>;
  onEdit: (user: ManagedUser) => void;
  onToggleStatus: (user: ManagedUser) => void;
  isCurrentUser: (userId: string) => boolean;
}

export function UserDetailsSheet({
  open,
  onOpenChange,
  user,
  stationMap,
  onEdit,
  onToggleStatus,
  isCurrentUser,
}: UserDetailsSheetProps) {
  if (!user) return null;

  const isSelf = isCurrentUser(user.id);

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "N/A";
    try {
      const date = new Date(dateStr);
      return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }).format(date);
    } catch {
      return dateStr;
    }
  };

  const getInitials = (name: string) => {
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const assignedStations = (user.stationIds || [])
    .map((id) => stationMap.get(id))
    .filter((stn): stn is FuelStation => Boolean(stn));

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex flex-col sm:max-w-md w-full overflow-y-auto">
        <SheetHeader className="space-y-2 pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-base border border-primary/20">
              {getInitials(user.name)}
            </div>
            <div className="space-y-0.5 min-w-0">
              <SheetTitle className="text-base font-semibold text-foreground flex items-center gap-2">
                <span className="truncate">{user.name}</span>
                {isSelf && (
                  <span className="text-xs font-semibold px-1.5 py-0.2 rounded-full bg-primary/15 text-primary border border-primary/30">
                    You
                  </span>
                )}
              </SheetTitle>
              <SheetDescription className="text-xs text-muted-foreground truncate">
                {user.email}
              </SheetDescription>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <RoleBadge role={user.role} />
            <StatusBadge status={user.status} />
          </div>
        </SheetHeader>

        {/* Details Content */}
        <div className="flex-1 py-4 space-y-5 text-xs">
          {/* Contact Information */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold text-muted-foreground tracking-normal">
              Contact Details
            </h4>
            <div className="rounded-md border border-border bg-card p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" />
                  <span>Email Address</span>
                </span>
                <span className="font-medium text-foreground">{user.email}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" />
                  <span>Phone Number</span>
                </span>
                <span className="font-medium text-foreground tabular-nums">{user.phone}</span>
              </div>
            </div>
          </div>

          {/* Assigned Station Access */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold text-muted-foreground tracking-normal">
              Station Access Scope
            </h4>

            {user.role === "DEALER_OWNER" ? (
              <div className="rounded-md border border-purple-200 bg-purple-50/50 dark:bg-purple-950/20 dark:border-purple-900/60 p-3 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-purple-900 dark:text-purple-300">
                  <Globe className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                  <span>Organization-Wide Access</span>
                </div>
                <p className="text-xs text-purple-700/80 dark:text-purple-400">
                  This user holds Dealer / Owner authority with unrestricted visibility and management over all stations in the organization.
                </p>
              </div>
            ) : assignedStations.length === 0 ? (
              <div className="rounded-md border border-border bg-muted/30 p-3 text-center text-muted-foreground">
                No stations currently assigned to this user.
              </div>
            ) : (
              <div className="space-y-2">
                {assignedStations.map((stn) => (
                  <div
                    key={stn.id}
                    className="rounded-md border border-border bg-card p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 font-semibold text-foreground text-xs">
                        <Building2 className="h-3.5 w-3.5 text-primary" />
                        <span>{stn.name}</span>
                      </div>
                      <span className="font-mono text-xs font-semibold px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border/70">
                        {stn.code}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground pl-5">
                      {stn.address}, {stn.city}, {stn.state}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* System & Audit Metadata */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold text-muted-foreground tracking-normal">
              Audit & Activity
            </h4>
            <div className="rounded-md border border-border bg-card p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Created Date</span>
                </span>
                <span className="font-mono text-muted-foreground">{formatDate(user.createdAt)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Last Updated</span>
                </span>
                <span className="font-mono text-muted-foreground">{formatDate(user.updatedAt)}</span>
              </div>
              {user.lastActiveAt && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Shield className="h-3.5 w-3.5" />
                    <span>Last Active Session</span>
                  </span>
                  <span className="font-mono text-muted-foreground">{formatDate(user.lastActiveAt)}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <SheetFooter className="gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onEdit(user)}
            className="flex-1 gap-1.5 text-xs"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit User</span>
          </Button>

          {isSelf && user.status === "Active" ? (
            <Button
              variant="outline"
              size="sm"
              disabled
              className="flex-1 gap-1.5 text-xs opacity-50 cursor-not-allowed"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Deactivate (Self)</span>
            </Button>
          ) : (
            <Button
              variant={user.status === "Active" ? "destructive" : "default"}
              size="sm"
              onClick={() => onToggleStatus(user)}
              className="flex-1 gap-1.5 text-xs"
            >
              {user.status === "Active" ? (
                <>
                  <PowerOff className="h-3.5 w-3.5" />
                  <span>Deactivate User</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Activate User</span>
                </>
              )}
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
