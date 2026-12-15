"use client";

import * as React from "react";
import {
  MoreHorizontal,
  Eye,
  Pencil,
  PowerOff,
  CheckCircle2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Phone,
  Mail,
  ShieldAlert,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status/StatusBadge";
import { RoleBadge } from "./RoleBadge";
import { StationAssignmentDisplay } from "./StationAssignmentDisplay";
import { ManagedUser, UserSortField, SortDirection } from "@/types/user";
import { FuelStation } from "@/types/station";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface UserTableProps {
  users: ManagedUser[];
  sortField: UserSortField;
  sortDirection: SortDirection;
  onSort: (field: UserSortField) => void;
  stationMap: Map<string, FuelStation>;
  onViewUser: (user: ManagedUser) => void;
  onEditUser: (user: ManagedUser) => void;
  onToggleStatus: (user: ManagedUser) => void;
  isCurrentUser: (userId: string) => boolean;
}

export function UserTable({
  users,
  sortField,
  sortDirection,
  onSort,
  stationMap,
  onViewUser,
  onEditUser,
  onToggleStatus,
  isCurrentUser,
}: UserTableProps) {
  const renderSortIcon = (field: UserSortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground/60" />;
    }
    return sortDirection === "asc" ? (
      <ArrowUp className="h-3.5 w-3.5 text-primary" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-primary" />
    );
  };

  const formatDate = (dateStr: string) => {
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

  return (
    <div className="w-full rounded-lg border border-border bg-card overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {/* User Name & Profile */}
            <TableHead className="min-w-[260px]">
              <button
                type="button"
                onClick={() => onSort("name")}
                className="flex items-center gap-1.5 font-semibold text-foreground hover:text-primary transition-colors text-xs"
                aria-label="Sort by user name"
              >
                <span>User</span>
                {renderSortIcon("name")}
              </button>
            </TableHead>

            {/* Operational Role */}
            <TableHead className="w-[200px]">
              <button
                type="button"
                onClick={() => onSort("role")}
                className="flex items-center gap-1.5 font-semibold text-foreground hover:text-primary transition-colors text-xs"
                aria-label="Sort by role"
              >
                <span>Role</span>
                {renderSortIcon("role")}
              </button>
            </TableHead>

            {/* Assigned Fuel Stations */}
            <TableHead className="min-w-[220px]">
              <span className="font-semibold text-foreground text-xs">Assigned Station(s)</span>
            </TableHead>

            {/* Contact Information */}
            <TableHead className="w-[180px]">
              <span className="font-semibold text-foreground text-xs">Contact</span>
            </TableHead>

            {/* Status */}
            <TableHead className="w-[120px]">
              <button
                type="button"
                onClick={() => onSort("status")}
                className="flex items-center gap-1.5 font-semibold text-foreground hover:text-primary transition-colors text-xs"
                aria-label="Sort by status"
              >
                <span>Status</span>
                {renderSortIcon("status")}
              </button>
            </TableHead>

            {/* Last Updated */}
            <TableHead className="w-[170px]">
              <button
                type="button"
                onClick={() => onSort("updatedAt")}
                className="flex items-center gap-1.5 font-semibold text-foreground hover:text-primary transition-colors text-xs"
                aria-label="Sort by updated date"
              >
                <span>Last Updated</span>
                {renderSortIcon("updatedAt")}
              </button>
            </TableHead>

            {/* Actions Column */}
            <TableHead className="w-[80px] text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {users.map((user) => {
            const isSelf = isCurrentUser(user.id);

            return (
              <TableRow
                key={user.id}
                className="group hover:bg-muted/40 transition-colors cursor-pointer"
                onClick={() => onViewUser(user)}
              >
                {/* User Identity */}
                <TableCell className="py-3.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-xs border border-primary/20">
                      {getInitials(user.name)}
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground text-sm">
                          {user.name}
                        </span>
                        {isSelf && (
                          <span className="text-xs font-semibold px-1.5 py-0.2 rounded-full bg-primary/15 text-primary border border-primary/30">
                            You
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground flex items-center gap-1">
                        <Mail className="h-3 w-3 text-muted-foreground/70 shrink-0" />
                        <span className="truncate max-w-[190px]">{user.email}</span>
                      </div>
                    </div>
                  </div>
                </TableCell>

                {/* Role */}
                <TableCell className="py-3.5">
                  <RoleBadge role={user.role} size="sm" />
                </TableCell>

                {/* Assigned Stations */}
                <TableCell className="py-3.5">
                  <StationAssignmentDisplay
                    stationIds={user.stationIds}
                    role={user.role}
                    stationMap={stationMap}
                  />
                </TableCell>

                {/* Contact Phone & Email */}
                <TableCell className="py-3.5">
                  <div className="space-y-0.5 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1 text-foreground font-medium tabular-nums">
                      <Phone className="h-3 w-3 text-muted-foreground shrink-0" />
                      <span>{user.phone}</span>
                    </div>
                  </div>
                </TableCell>

                {/* Status */}
                <TableCell className="py-3.5">
                  <StatusBadge status={user.status} size="sm" />
                </TableCell>

                {/* Updated At */}
                <TableCell className="py-3.5 text-xs text-muted-foreground font-mono tabular-nums">
                  {formatDate(user.updatedAt)}
                </TableCell>

                {/* Actions Dropdown */}
                <TableCell
                  className="py-3.5 text-right"
                  onClick={(e) => e.stopPropagation()}
                >
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                        aria-label={`Actions for ${user.name}`}
                      >
                        <MoreHorizontal className="h-4 w-4" />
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
                        <TooltipProvider delayDuration={150}>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div>
                                <DropdownMenuItem
                                  disabled
                                  className="gap-2 text-muted-foreground opacity-50 cursor-not-allowed"
                                >
                                  <ShieldAlert className="h-4 w-4 text-muted-foreground" />
                                  <span>Deactivate</span>
                                </DropdownMenuItem>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent side="left" className="text-xs max-w-[200px]">
                              You cannot deactivate your own active Dealer account.
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      ) : (
                        <DropdownMenuItem
                          onClick={() => onToggleStatus(user)}
                          className={`gap-2 cursor-pointer ${
                            user.status === "Active"
                              ? "text-rose-600 dark:text-rose-400 focus:text-rose-600"
                              : "text-emerald-600 dark:text-emerald-400 focus:text-emerald-600"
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
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
