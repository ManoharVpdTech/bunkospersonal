"use client";

import * as React from "react";
import {
  Eye,
  Pencil,
  PowerOff,
  CheckCircle2,
  Phone,
  Mail,
  MoreVertical,
  ShieldAlert,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status/StatusBadge";
import { RoleBadge } from "./RoleBadge";
import { StationAssignmentDisplay } from "./StationAssignmentDisplay";
import { ManagedUser } from "@/types/user";
import { FuelStation } from "@/types/station";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface UserMobileCardListProps {
  users: ManagedUser[];
  stationMap: Map<string, FuelStation>;
  onViewUser: (user: ManagedUser) => void;
  onEditUser: (user: ManagedUser) => void;
  onToggleStatus: (user: ManagedUser) => void;
  isCurrentUser: (userId: string) => boolean;
}

export function UserMobileCardList({
  users,
  stationMap,
  onViewUser,
  onEditUser,
  onToggleStatus,
  isCurrentUser,
}: UserMobileCardListProps) {
  const getInitials = (name: string) => {
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <div className="space-y-3 sm:hidden">
      {users.map((user) => {
        const isSelf = isCurrentUser(user.id);

        return (
          <Card
            key={user.id}
            className="border-border bg-card shadow-2xs hover:border-border/80 transition-colors"
          >
            <CardContent className="p-4 space-y-3.5">
              {/* Header: Avatar, Name, Role, Actions */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-xs border border-primary/20 mt-0.5">
                    {getInitials(user.name)}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h4 className="font-semibold text-foreground text-sm truncate">
                        {user.name}
                      </h4>
                      {isSelf && (
                        <span className="text-xs font-semibold px-1.5 py-0.2 rounded-full bg-primary/15 text-primary border border-primary/30">
                          You
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <RoleBadge role={user.role} size="sm" />
                      <StatusBadge status={user.status} size="sm" />
                    </div>
                  </div>
                </div>

                {/* Dropdown Menu */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                      aria-label={`Actions for ${user.name}`}
                    >
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    <DropdownMenuItem
                      onClick={() => onViewUser(user)}
                      className="gap-2 cursor-pointer"
                    >
                      <Eye className="h-4 w-4 text-muted-foreground" />
                      <span>View Details</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onEditUser(user)}
                      className="gap-2 cursor-pointer"
                    >
                      <Pencil className="h-4 w-4 text-muted-foreground" />
                      <span>Edit User</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />

                    {isSelf && user.status === "Active" ? (
                      <DropdownMenuItem
                        disabled
                        className="gap-2 text-muted-foreground opacity-50 cursor-not-allowed"
                      >
                        <ShieldAlert className="h-4 w-4 text-muted-foreground" />
                        <span>Deactivate (Self)</span>
                      </DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem
                        onClick={() => onToggleStatus(user)}
                        className={`gap-2 cursor-pointer ${
                          user.status === "Active"
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-emerald-600 dark:text-emerald-400"
                        }`}
                      >
                        {user.status === "Active" ? (
                          <>
                            <PowerOff className="h-4 w-4" />
                            <span>Deactivate</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Activate</span>
                          </>
                        )}
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Station Assignment */}
              <div className="pt-2 border-t border-border/50 text-xs">
                <span className="text-muted-foreground block text-xs mb-1 font-medium">
                  Station Access:
                </span>
                <StationAssignmentDisplay
                  stationIds={user.stationIds}
                  role={user.role}
                  stationMap={stationMap}
                  maxDisplay={3}
                />
              </div>

              {/* Contact Info */}
              <div className="grid grid-cols-1 gap-1 text-xs text-muted-foreground pt-1">
                <div className="flex items-center gap-1.5 truncate">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground/70 shrink-0" />
                  <span className="truncate">{user.email}</span>
                </div>
                <div className="flex items-center gap-1.5 tabular-nums">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground/70 shrink-0" />
                  <span>{user.phone}</span>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex items-center gap-2 pt-2 border-t border-border/50">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onViewUser(user)}
                  className="flex-1 h-8 text-xs gap-1"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Details</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onEditUser(user)}
                  className="flex-1 h-8 text-xs gap-1"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
