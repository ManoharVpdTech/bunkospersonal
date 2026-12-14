"use client";

import * as React from "react";
import {
  Plus,
  Users,
  SearchX,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { ManagedUser, UserFormData } from "@/types/user";
import { useUsers } from "../hooks/useUsers";
import { UserSummaryCards } from "./UserSummaryCards";
import { UserToolbar } from "./UserToolbar";
import { UserTable } from "./UserTable";
import { UserMobileCardList } from "./UserMobileCardList";
import { UserFormDialog } from "./UserFormDialog";
import { UserDetailsSheet } from "./UserDetailsSheet";
import { UserStatusConfirmDialog } from "./UserStatusConfirmDialog";

interface UserManagementViewProps {
  dealerId?: string;
}

export function UserManagementView({ dealerId = "dealer-01" }: UserManagementViewProps) {
  const {
    users,
    filteredAndSortedUsers,
    summary,
    stations,
    stationMap,
    isLoading,
    isMutating,
    error,
    searchQuery,
    setSearchQuery,
    roleFilter,
    setRoleFilter,
    statusFilter,
    setStatusFilter,
    stationFilter,
    setStationFilter,
    sortField,
    sortDirection,
    handleSort,
    refetch,
    createUser,
    updateUser,
    toggleUserStatus,
    isCurrentUser,
  } = useUsers(dealerId);

  // Dialog & Sheet States
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingUser, setEditingUser] = React.useState<ManagedUser | null>(null);
  const [viewingUser, setViewingUser] = React.useState<ManagedUser | null>(null);
  const [statusConfirmUser, setStatusConfirmUser] = React.useState<ManagedUser | null>(null);

  // Handlers
  const handleOpenAddModal = () => {
    setEditingUser(null);
    setFormOpen(true);
  };

  const handleOpenEditModal = (user: ManagedUser) => {
    setEditingUser(user);
    setFormOpen(true);
  };

  const handleOpenViewSheet = (user: ManagedUser) => {
    setViewingUser(user);
  };

  const handleOpenStatusConfirm = (user: ManagedUser) => {
    setStatusConfirmUser(user);
  };

  const handleFormSubmit = async (data: UserFormData) => {
    if (editingUser) {
      await updateUser(editingUser.id, data);
    } else {
      await createUser(data);
    }
  };

  const handleConfirmStatusToggle = async () => {
    if (!statusConfirmUser) return;
    const nextStatus = statusConfirmUser.status === "Active" ? "Inactive" : "Active";
    await toggleUserStatus(statusConfirmUser.id, nextStatus);
    setStatusConfirmUser(null);
    if (viewingUser && viewingUser.id === statusConfirmUser.id) {
      setViewingUser((prev) => (prev ? { ...prev, status: nextStatus } : null));
    }
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setRoleFilter("ALL");
    setStatusFilter("ALL");
    setStationFilter("ALL");
  };

  return (
    <div className="flex flex-col min-h-full">
      {/* Page Header */}
      <PageHeader
        title="User Management"
        description="Assign staff roles and choose which stations each person can access"
        actions={
          <Button
            onClick={handleOpenAddModal}
            size="sm"
            className="gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-medium shadow-2xs"
            aria-label="Add new operational user"
          >
            <Plus className="h-4 w-4" />
            <span>Add User</span>
          </Button>
        }
      />

      {/* Main Content Workspace */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl w-full mx-auto">
        {/* Error Alert */}
        {error && (
          <Alert variant="destructive" className="border-destructive/50">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle className="text-sm font-semibold">Error Loading Users</AlertTitle>
            <AlertDescription className="text-xs flex items-center justify-between mt-1">
              <span>{error}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={refetch}
                className="h-7 text-xs gap-1 ml-4"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Retry</span>
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Metric Summary Cards */}
        <UserSummaryCards summary={summary} isLoading={isLoading} />

        {/* Search, Filter & Action Toolbar */}
        <UserToolbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          roleFilter={roleFilter}
          onRoleFilterChange={setRoleFilter}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          stationFilter={stationFilter}
          onStationFilterChange={setStationFilter}
          stations={stations}
          onRefresh={refetch}
          onAddUser={handleOpenAddModal}
          isRefreshing={isLoading}
        />

        {/* Content Listing & Empty States */}
        {isLoading ? (
          <div className="space-y-2 rounded-lg border border-border bg-card p-4">
            <div className="flex justify-between items-center pb-2 border-b border-border">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-20" />
            </div>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-9 w-9 rounded-full" />
                  <div className="space-y-1">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-28" />
                  </div>
                </div>
                <Skeleton className="h-5 w-24 rounded-md" />
                <Skeleton className="h-4 w-32 hidden md:block" />
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-6 w-8 rounded-md" />
              </div>
            ))}
          </div>
        ) : users.length === 0 ? (
          /* Zero users configured */
          <EmptyState
            icon={Users}
            title="No Users Configured"
            description="You haven't configured any operational users for your organization yet. Add a user to assign station roles and permissions."
            actionLabel="Add First User"
            onAction={handleOpenAddModal}
          />
        ) : filteredAndSortedUsers.length === 0 ? (
          /* Search / Filter empty state */
          <EmptyState
            icon={SearchX}
            title="No Matching Users Found"
            description="No operational users match your current search term, role filter, status filter, or station filter."
            actionLabel="Clear Search & Filters"
            onAction={handleClearFilters}
          />
        ) : (
          /* User Listing */
          <div className="space-y-4">
            {/* Desktop / Tablet Table */}
            <div className="hidden sm:block">
              <UserTable
                users={filteredAndSortedUsers}
                sortField={sortField}
                sortDirection={sortDirection}
                onSort={handleSort}
                stationMap={stationMap}
                onViewUser={handleOpenViewSheet}
                onEditUser={handleOpenEditModal}
                onToggleStatus={handleOpenStatusConfirm}
                isCurrentUser={isCurrentUser}
              />
            </div>

            {/* Mobile Cards */}
            <UserMobileCardList
              users={filteredAndSortedUsers}
              stationMap={stationMap}
              onViewUser={handleOpenViewSheet}
              onEditUser={handleOpenEditModal}
              onToggleStatus={handleOpenStatusConfirm}
              isCurrentUser={isCurrentUser}
            />

            {/* Footer Summary */}
            <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
              <span>
                Showing <strong className="text-foreground">{filteredAndSortedUsers.length}</strong> of{" "}
                <strong className="text-foreground">{users.length}</strong> operational users
              </span>
              {(searchQuery || roleFilter !== "ALL" || statusFilter !== "ALL" || stationFilter !== "ALL") && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="text-primary hover:underline font-medium text-xs cursor-pointer"
                >
                  Reset filters
                </button>
              )}
            </div>
          </div>
        )}
      </main>

      {/* User Form Dialog (Add / Edit) */}
      <UserFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        user={editingUser}
        stations={stations}
        onSubmit={handleFormSubmit}
      />

      {/* User Details Slide-Over Sheet */}
      <UserDetailsSheet
        open={Boolean(viewingUser)}
        onOpenChange={(open) => !open && setViewingUser(null)}
        user={viewingUser}
        stationMap={stationMap}
        onEdit={(u) => {
          setViewingUser(null);
          handleOpenEditModal(u);
        }}
        onToggleStatus={(u) => {
          setViewingUser(null);
          handleOpenStatusConfirm(u);
        }}
        isCurrentUser={isCurrentUser}
      />

      {/* User Status Confirmation Dialog */}
      <UserStatusConfirmDialog
        open={Boolean(statusConfirmUser)}
        onOpenChange={(open) => !open && setStatusConfirmUser(null)}
        user={statusConfirmUser}
        onConfirm={handleConfirmStatusToggle}
        isProcessing={isMutating}
        isCurrentUser={isCurrentUser}
      />
    </div>
  );
}
