"use client";

import * as React from "react";
import { Plus, Clock, SearchX, AlertCircle, RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { Shift, ShiftFormData } from "@/types/shift";
import { useShifts } from "../hooks/useShifts";
import { ShiftSummaryCards } from "./ShiftSummaryCards";
import { ShiftToolbar } from "./ShiftToolbar";
import { ShiftTable } from "./ShiftTable";
import { ShiftMobileCardList } from "./ShiftMobileCardList";
import { ShiftFormDialog } from "./ShiftFormDialog";
import { ShiftDetailsSheet } from "./ShiftDetailsSheet";
import { ShiftActionDialog, ShiftActionType } from "./ShiftActionDialog";

export function ShiftManagementView() {
  const {
    shifts,
    filteredAndSortedShifts,
    stations,
    users,
    stationMap,
    userMap,
    summary,
    isLoading,
    isMutating,
    error,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    stationFilter,
    setStationFilter,
    dateFilter,
    setDateFilter,
    sortField,
    sortDirection,
    handleSort,
    refetch,
    createShift,
    startShift,
    submitShift,
    beginVerification,
    verifyShift,
    returnShiftForRevision,
    closeShift,
    cancelShift,
    canCreateShift,
    canStartShift,
    canSubmitShift,
    canVerifyShift,
    canCloseShift,
    canCancelShift,
    role,
  } = useShifts();

  // Dialog & Sheet States
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingShift, setEditingShift] = React.useState<Shift | null>(null);
  const [viewingShift, setViewingShift] = React.useState<Shift | null>(null);

  // Lifecycle Action State
  const [actionShift, setActionShift] = React.useState<Shift | null>(null);
  const [activeActionType, setActiveActionType] = React.useState<ShiftActionType | null>(null);

  // Handlers
  const handleOpenAddModal = () => {
    setEditingShift(null);
    setFormOpen(true);
  };

  const handleOpenViewSheet = (shift: Shift) => {
    setViewingShift(shift);
  };

  const handleOpenAction = (shift: Shift, action: ShiftActionType) => {
    setActionShift(shift);
    setActiveActionType(action);
  };

  const handleFormSubmit = async (data: ShiftFormData) => {
    await createShift(data);
  };

  const handleConfirmAction = async (notes?: string) => {
    if (!actionShift || !activeActionType) return;

    try {
      let updated: Shift | null = null;
      switch (activeActionType) {
        case "START":
          updated = await startShift(actionShift.id);
          break;
        case "SUBMIT":
          updated = await submitShift(actionShift.id, notes);
          break;
        case "BEGIN_VERIFY":
          updated = await beginVerification(actionShift.id);
          break;
        case "VERIFY":
          updated = await verifyShift(actionShift.id, notes);
          break;
        case "RETURN_REVISION":
          updated = await returnShiftForRevision(actionShift.id, notes || "Discrepancy found");
          break;
        case "CLOSE":
          updated = await closeShift(actionShift.id);
          break;
        case "CANCEL":
          updated = await cancelShift(actionShift.id, notes);
          break;
      }

      if (viewingShift && updated && viewingShift.id === updated.id) {
        setViewingShift(updated);
      }
      setActionShift(null);
      setActiveActionType(null);
    } catch {
      // Errors handled by hook state
    }
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setStatusFilter("ALL");
    setStationFilter("ALL");
    setDateFilter("");
  };

  // Dynamic titles tailored to role
  const pageTitle =
    role === "PUMP_OPERATOR"
      ? "My Shifts"
      : role === "STATION_MANAGER"
      ? "Shift Operations"
      : "Shift Management";

  const pageDescription =
    role === "PUMP_OPERATOR"
      ? "View and manage your assigned operational dispensing shifts and submit shift handovers."
      : role === "STATION_MANAGER"
      ? "Manage, schedule, verify, and reconcile operational fuel shifts for your station."
      : "Monitor operational shifts, lifecycle transitions, and staff rosters across your stations.";

  return (
    <div className="flex flex-col min-h-full">
      {/* Page Header */}
      <PageHeader
        title={pageTitle}
        description={pageDescription}
        actions={
          canCreateShift ? (
            <Button
              onClick={handleOpenAddModal}
              size="sm"
              className="gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-medium shadow-2xs"
              aria-label="Create operational shift"
            >
              <Plus className="h-4 w-4" />
              <span>Create Shift</span>
            </Button>
          ) : undefined
        }
      />

      {/* Main Workspace */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl w-full mx-auto">
        {/* Error Alert */}
        {error && (
          <Alert variant="destructive" className="border-destructive/50">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle className="text-sm font-semibold">Error Loading Shifts</AlertTitle>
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
        <ShiftSummaryCards summary={summary} isLoading={isLoading} role={role} />

        {/* Search, Filter & Action Toolbar */}
        <ShiftToolbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          stationFilter={stationFilter}
          onStationFilterChange={setStationFilter}
          dateFilter={dateFilter}
          onDateFilterChange={setDateFilter}
          stations={stations}
          onRefresh={refetch}
          canCreateShift={canCreateShift}
          isRefreshing={isLoading}
          role={role}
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
                  <Skeleton className="h-8 w-8 rounded-md" />
                  <div className="space-y-1">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-28" />
                  </div>
                </div>
                <Skeleton className="h-5 w-20 rounded-md" />
                <Skeleton className="h-4 w-32 hidden md:block" />
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-6 w-8 rounded-md" />
              </div>
            ))}
          </div>
        ) : shifts.length === 0 ? (
          /* Zero shifts recorded */
          <EmptyState
            icon={Clock}
            title="No Shifts Configured"
            description={
              role === "PUMP_OPERATOR"
                ? "You have no assigned shifts at this time. Contact your Station Manager."
                : "No operational shifts have been created yet. Create a shift to start forecourt duty assignments."
            }
            actionLabel={canCreateShift ? "Create First Shift" : undefined}
            onAction={canCreateShift ? handleOpenAddModal : undefined}
          />
        ) : filteredAndSortedShifts.length === 0 ? (
          /* Filtered empty state */
          <EmptyState
            icon={SearchX}
            title="No Matching Shifts Found"
            description="No shifts match your search term, status filter, station filter, or date criteria."
            actionLabel="Clear Search & Filters"
            onAction={handleClearFilters}
          />
        ) : (
          /* Shift Listing */
          <div className="space-y-4">
            {/* Desktop / Tablet Table */}
            <div className="hidden sm:block">
              <ShiftTable
                shifts={filteredAndSortedShifts}
                sortField={sortField}
                sortDirection={sortDirection}
                onSort={handleSort}
                stationMap={stationMap}
                userMap={userMap}
                onViewDetails={handleOpenViewSheet}
                onAction={handleOpenAction}
                canStartShift={canStartShift}
                canSubmitShift={canSubmitShift}
                canVerifyShift={canVerifyShift}
                canCloseShift={canCloseShift}
                canCancelShift={canCancelShift}
              />
            </div>

            {/* Mobile Cards View */}
            <ShiftMobileCardList
              shifts={filteredAndSortedShifts}
              stationMap={stationMap}
              userMap={userMap}
              onViewDetails={handleOpenViewSheet}
              onAction={handleOpenAction}
              canStartShift={canStartShift}
              canSubmitShift={canSubmitShift}
              canVerifyShift={canVerifyShift}
              canCloseShift={canCloseShift}
              canCancelShift={canCancelShift}
              role={role}
            />

            {/* Footer Summary */}
            <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
              <span>
                Showing <strong className="text-foreground">{filteredAndSortedShifts.length}</strong> of{" "}
                <strong className="text-foreground">{shifts.length}</strong> operational shifts
              </span>
              {(searchQuery || statusFilter !== "ALL" || stationFilter !== "ALL" || dateFilter !== "") && (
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

      {/* Shift Form Dialog (Add / Edit) */}
      <ShiftFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        shift={editingShift}
        stations={stations}
        users={users}
        onSubmit={handleFormSubmit}
      />

      {/* Shift Details Sheet */}
      <ShiftDetailsSheet
        open={Boolean(viewingShift)}
        onOpenChange={(open) => !open && setViewingShift(null)}
        shift={viewingShift}
        stationMap={stationMap}
        userMap={userMap}
        onAction={(s, act) => {
          handleOpenAction(s, act);
        }}
        canStartShift={canStartShift}
        canSubmitShift={canSubmitShift}
        canVerifyShift={canVerifyShift}
        canCloseShift={canCloseShift}
        canCancelShift={canCancelShift}
        role={role}
      />

      {/* Shift Lifecycle Action Dialog */}
      <ShiftActionDialog
        open={Boolean(actionShift && activeActionType)}
        onOpenChange={(open) => {
          if (!open) {
            setActionShift(null);
            setActiveActionType(null);
          }
        }}
        shift={actionShift}
        actionType={activeActionType}
        onConfirm={handleConfirmAction}
        isProcessing={isMutating}
      />
    </div>
  );
}
