"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { MetricsSkeleton, TableSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import {
  Users,
  Search,
  Building2,
  Shield,
  Eye,
  CheckCircle2,
  UserX,
  UserCheck,
  Fuel,
} from "lucide-react";
import { usePlatformUsers, useOrganizations } from "../hooks/useControl";
import { PlatformUser } from "@/types/control";
import { PageHeader } from "@/components/layout/PageHeader";
import { MetricCard } from "@/components/common/MetricCard";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ControlStatusBadge } from "./ControlStatusBadge";
import { EmptyState } from "@/components/common/EmptyState";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

export function ControlUsersView() {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedOrgId, setSelectedOrgId] = React.useState<string>("ALL");
  const [selectedRole, setSelectedRole] = React.useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = React.useState<string>("ALL");

  const { organizations, isLoading: organizationsLoading } = useOrganizations();
  const { users, isLoading, setUserStatus } = usePlatformUsers({
    search: searchQuery,
    organizationId: selectedOrgId,
    role: selectedRole,
    status: selectedStatus as "Active" | "Inactive" | "Suspended" | "ALL",
  });

  const [selectedUser, setSelectedUser] = React.useState<PlatformUser | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = React.useState(false);

  const totalUsers = users.length;
  const activeUsers = users.filter((u) => u.status === "Active").length;
  const dealerOwners = users.filter((u) => u.role === "DEALER_OWNER").length;
  const managers = users.filter((u) => u.role === "STATION_MANAGER").length;

  const handleOpenDetails = (u: PlatformUser) => {
    setSelectedUser(u);
    setIsDetailsOpen(true);
  };

  const handleToggleStatus = async (user: PlatformUser) => {
    const newStatus = user.status === "Active" ? "Inactive" : "Active";
    await setUserStatus(user.id, newStatus);
    if (selectedUser && selectedUser.id === user.id) {
      setSelectedUser({ ...selectedUser, status: newStatus });
    }
  };

  const formatRoleLabel = (role: string) => {
    switch (role) {
      case "DEALER_OWNER":
        return "Dealer / Owner";
      case "STATION_MANAGER":
        return "Station Manager";
      case "PUMP_OPERATOR":
        return "Pump Attendant";
      default:
        return role;
    }
  };

  return (
    <div className="space-y-6 select-none pb-8">
      {/* 1. Page Header */}
      <PageHeader
        title="Platform Users"
        description="Review user roles, assigned stations and account access"
      />

      {/* 2. Metrics */}
      {isLoading && !users.length ? (
        <MetricsSkeleton count={4} grid="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Total Users"
            value={totalUsers}
            secondaryValue="Across all tenants"
            icon={<Users className="h-4 w-4 text-primary" />}
          />
          <MetricCard
            title="Active Accounts"
            value={activeUsers}
            secondaryValue={`${Math.round((activeUsers / (totalUsers || 1)) * 100)}% Active`}
            badge={{ text: "Normal", variant: "success" }}
            icon={<CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
          />
          <MetricCard
            title="Dealer / Owners"
            value={dealerOwners}
            secondaryValue="Tenant Administrators"
            icon={<Shield className="h-4 w-4 text-primary" />}
          />
          <MetricCard
            title="Station Managers"
            value={managers}
            secondaryValue="Operational Supervisors"
            icon={<Building2 className="h-4 w-4 text-primary" />}
          />
        </div>
      )}

      {/* 3. Filter Bar */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search user name, email, organization..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-9 text-xs bg-background"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {organizationsLoading && !organizations.length ? (
              <Skeleton className="h-9 w-[180px]" />
            ) : (
              <Select value={selectedOrgId} onValueChange={setSelectedOrgId}>
                <SelectTrigger className="h-9 text-xs w-[170px] bg-background">
                  <SelectValue placeholder="All Organizations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Organizations ({organizations.length})</SelectItem>
                  {organizations.map((org) => (
                    <SelectItem key={org.id} value={org.id}>
                      {org.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            <Select value={selectedRole} onValueChange={setSelectedRole}>
              <SelectTrigger className="h-9 text-xs w-[140px] bg-background">
                <SelectValue placeholder="All Roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Roles</SelectItem>
                <SelectItem value="DEALER_OWNER">Dealer / Owner</SelectItem>
                <SelectItem value="STATION_MANAGER">Station Manager</SelectItem>
                <SelectItem value="PUMP_OPERATOR">Pump Attendant</SelectItem>
              </SelectContent>
            </Select>

            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger className="h-9 text-xs w-[120px] bg-background">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Inactive">Inactive</SelectItem>
                <SelectItem value="Suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* 4. Users Table / Mobile Cards */}
      {isLoading && users.length === 0 ? (
        <TableSkeleton />
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No users found"
          description="No platform users match your search and filter criteria."
          actionLabel="Reset Filters"
          onAction={() => {
            setSearchQuery("");
            setSelectedOrgId("ALL");
            setSelectedRole("ALL");
            setSelectedStatus("ALL");
          }}
        />
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden md:block rounded-lg border border-border bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[200px]">User Name</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Tenant Organization</TableHead>
                  <TableHead>Assigned Stations</TableHead>
                  <TableHead>Last Active</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => (
                  <TableRow
                    key={u.id}
                    className="cursor-pointer hover:bg-muted/40 transition-colors"
                    onClick={() => handleOpenDetails(u)}
                  >
                    <TableCell className="font-medium text-xs">
                      <div>
                        <p className="font-semibold text-foreground leading-tight">{u.name}</p>
                        <p className="text-xs text-muted-foreground font-mono">{u.email}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" size="sm" className="font-mono text-xs">
                        {formatRoleLabel(u.role)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="flex items-center gap-1.5">
                        <Building2 className="h-3 w-3 text-muted-foreground" />
                        <span className="font-medium text-foreground">{u.organizationName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground font-mono">
                      {u.stationNames.length > 0 ? u.stationNames.join(", ") : "All Stations (Owner)"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground font-mono">
                      {new Date(u.lastLoginAt).toLocaleDateString([], { month: "short", day: "numeric" })}
                    </TableCell>
                    <TableCell className="text-center">
                      <ControlStatusBadge status={u.status} size="sm" />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs gap-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenDetails(u);
                        }}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Inspect
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Card List View (<768px) */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {users.map((u) => (
              <Card
                key={u.id}
                className="border-border hover:border-primary/40 transition-colors cursor-pointer"
                onClick={() => handleOpenDetails(u)}
              >
                <CardHeader className="p-4 pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-foreground">{u.name}</h4>
                      <p className="text-xs text-muted-foreground font-mono">{u.email}</p>
                    </div>
                    <ControlStatusBadge status={u.status} size="sm" />
                  </div>
                </CardHeader>
                <CardContent className="p-4 pt-1 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Role:</span>
                    <Badge variant="outline" size="sm" className="font-mono text-xs">
                      {formatRoleLabel(u.role)}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Organization:</span>
                    <span className="font-medium text-foreground">{u.organizationName}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      {/* 5. User Details Sheet */}
      <Sheet open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <SheetContent className="sm:max-w-md overflow-y-auto">
          {selectedUser && (
            <div className="space-y-6">
              <SheetHeader className="pb-3 border-b border-border">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs bg-muted px-2 py-0.5 rounded font-semibold">
                    {selectedUser.id}
                  </span>
                  <ControlStatusBadge status={selectedUser.status} size="sm" />
                </div>
                <SheetTitle className="text-lg font-semibold text-foreground pt-1">
                  {selectedUser.name}
                </SheetTitle>
                <SheetDescription className="text-xs font-mono text-muted-foreground">
                  {selectedUser.email}
                </SheetDescription>
              </SheetHeader>

              {/* Status Action Bar */}
              <div className="rounded-lg border border-border p-3 bg-muted/30 flex items-center justify-between">
                <div>
                  <span className="text-xs text-muted-foreground block">Account Access:</span>
                  <span className="text-sm font-semibold text-foreground">{selectedUser.status}</span>
                </div>
                <Button
                  variant={selectedUser.status === "Active" ? "outline" : "default"}
                  size="sm"
                  className="h-7 text-xs gap-1 font-medium"
                  onClick={() => handleToggleStatus(selectedUser)}
                >
                  {selectedUser.status === "Active" ? (
                    <>
                      <UserX className="h-3.5 w-3.5 text-rose-500" />
                      Deactivate
                    </>
                  ) : (
                    <>
                      <UserCheck className="h-3.5 w-3.5 text-emerald-500" />
                      Activate
                    </>
                  )}
                </Button>
              </div>

              {/* Role & Organization Information */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold tracking-normal text-muted-foreground">
                  Tenant & Role Profile
                </h4>
                <div className="rounded-lg border border-border p-3.5 space-y-2 bg-card text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Organization:</span>
                    <span className="font-semibold text-foreground">{selectedUser.organizationName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tenant ID:</span>
                    <span className="font-mono text-muted-foreground">{selectedUser.organizationId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Assigned Role:</span>
                    <Badge variant="outline" size="sm" className="font-mono font-semibold">
                      {formatRoleLabel(selectedUser.role)}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Contact Phone:</span>
                    <span className="font-mono text-foreground">{selectedUser.phone}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Last Login:</span>
                    <span className="font-mono text-foreground">
                      {new Date(selectedUser.lastLoginAt).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Station Associations */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold tracking-normal text-muted-foreground">
                  Assigned Fuel Stations
                </h4>
                <div className="rounded-lg border border-border p-3.5 space-y-1.5 bg-card text-xs">
                  {selectedUser.stationNames.length > 0 ? (
                    selectedUser.stationNames.map((stnName, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <Fuel className="h-3.5 w-3.5 text-primary shrink-0" />
                        <span className="font-medium text-foreground">{stnName}</span>
                      </div>
                    ))
                  ) : (
                    <span className="text-muted-foreground">All stations in tenant network (Dealer Owner)</span>
                  )}
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
