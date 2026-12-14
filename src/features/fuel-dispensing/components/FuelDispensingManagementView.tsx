"use client";

import * as React from "react";
import { Plus, SearchX, AlertCircle, RefreshCw, Droplets } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import {
  FuelDispensingRecord,
  FuelDispensingFormData,
} from "@/types/fuel-dispensing";
import { UserRole } from "@/types/common";
import { useFuelDispensing } from "../hooks/useFuelDispensing";
import { FuelDispensingSummaryCards } from "./FuelDispensingSummaryCards";
import { FuelDispensingToolbar } from "./FuelDispensingToolbar";
import { FuelDispensingTable } from "./FuelDispensingTable";
import { FuelDispensingMobileCardList } from "./FuelDispensingMobileCardList";
import { FuelDispensingFormDialog } from "./FuelDispensingFormDialog";
import { FuelDispensingDetailsSheet } from "./FuelDispensingDetailsSheet";
import { FuelDispensingReviewDialog } from "./FuelDispensingReviewDialog";

interface FuelDispensingManagementViewProps {
  forcedRole?: UserRole;
}

export function FuelDispensingManagementView({ forcedRole }: FuelDispensingManagementViewProps) {
  const {
    records,
    filteredAndSortedRecords,
    stations,
    shifts,
    allShifts,
    stationMap,
    shiftMap,
    userMap,
    summary,
    isLoading,
    isMutating,
    error,
    searchQuery,
    setSearchQuery,
    stationFilter,
    setStationFilter,
    shiftFilter,
    setShiftFilter,
    statusFilter,
    setStatusFilter,
    fuelTypeFilter,
    setFuelTypeFilter,
    dispenserFilter,
    setDispenserFilter,
    dateFilter,
    setDateFilter,
    sortField,
    sortDirection,
    handleSort,
    refetch,
    createOrUpdateRecord,
    reviewShiftRecords,
    getDispensersForStation,
    role: detectedRole,
  } = useFuelDispensing();

  const role: UserRole | null = forcedRole || detectedRole;

  // Dialog & Sheet States
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingRecord, setEditingRecord] = React.useState<FuelDispensingRecord | null>(null);
  const [viewingRecord, setViewingRecord] = React.useState<FuelDispensingRecord | null>(null);
  const [reviewRecord, setReviewRecord] = React.useState<FuelDispensingRecord | null>(null);

  // Handlers
  const handleOpenAddForm = () => {
    setEditingRecord(null);
    setFormOpen(true);
  };

  const handleEditRecord = (record: FuelDispensingRecord) => {
    setEditingRecord(record);
    setFormOpen(true);
  };

  const handleViewDetails = (record: FuelDispensingRecord) => {
    setViewingRecord(record);
  };

  const handleOpenReview = (record: FuelDispensingRecord) => {
    setReviewRecord(record);
  };

  const handleSaveForm = async (data: FuelDispensingFormData) => {
    await createOrUpdateRecord(data);
  };

  const handleConfirmReview = async (shiftId: string, reviewNotes?: string) => {
    await reviewShiftRecords(shiftId, reviewNotes);
  };

  const isAttendant = role === "PUMP_OPERATOR";
  const isManager = role === "STATION_MANAGER";

  const pageTitle = isAttendant
    ? "My Fuel Dispensing"
    : isManager
    ? "Shift Fuel Dispensing Operations"
    : "Fuel Dispensing & Sales Logs";

  const pageDescription = isAttendant
    ? "Track and record shift fuel dispensing quantities across assigned dispensers and nozzles."
    : isManager
    ? "Review, verify, and inspect nozzle dispensing volumes before sales and payment reconciliation."
    : "Organization-wide oversight of calibrated fuel dispensing volumes across all station shifts.";

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title={pageTitle}
        description={pageDescription}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={refetch}
              disabled={isLoading || isMutating}
              className="gap-1.5 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
              Refresh
            </Button>

            <Button
              onClick={handleOpenAddForm}
              size="sm"
              className="gap-1.5 text-xs bg-primary hover:bg-primary/90 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Record Dispensing
            </Button>
          </div>
        }
      />

      {/* Summary Metric Cards */}
      <FuelDispensingSummaryCards summary={summary} isLoading={isLoading} role={role} />

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Failed to load fuel dispensing records</AlertTitle>
          <AlertDescription className="flex items-center justify-between">
            <span>{error}</span>
            <Button variant="outline" size="sm" onClick={refetch} className="ml-4 h-7 text-xs">
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Toolbar Filters */}
      <FuelDispensingToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        fuelTypeFilter={fuelTypeFilter}
        onFuelTypeFilterChange={setFuelTypeFilter}
        stationFilter={stationFilter}
        onStationFilterChange={setStationFilter}
        shiftFilter={shiftFilter}
        onShiftFilterChange={setShiftFilter}
        dateFilter={dateFilter}
        onDateFilterChange={setDateFilter}
        stations={stations}
        shifts={shifts}
        onRefresh={refetch}
        onRecordDispensing={handleOpenAddForm}
        isRefreshing={isLoading}
        role={role}
      />

      {/* Main Content Area */}
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : filteredAndSortedRecords.length === 0 ? (
        <div className="rounded-lg border bg-card p-6">
          {searchQuery ||
          stationFilter !== "ALL" ||
          shiftFilter !== "ALL" ||
          statusFilter !== "ALL" ||
          fuelTypeFilter !== "ALL" ||
          dispenserFilter !== "ALL" ||
          dateFilter ? (
            <EmptyState
              icon={SearchX}
              title="No dispensing records match filters"
              description="Try a different search or clear the filters."
              actionLabel="Clear All Filters"
              onAction={() => {
                setSearchQuery("");
                setStationFilter("ALL");
                setShiftFilter("ALL");
                setStatusFilter("ALL");
                setFuelTypeFilter("ALL");
                setDispenserFilter("ALL");
                setDateFilter("");
              }}
            />
          ) : (
            <EmptyState
              icon={Droplets}
              title="No fuel dispensing records found"
              description={
                isAttendant
                  ? "Log your shift dispensing records to track operational fuel sales."
                  : "Fuel dispensing operational records will appear here as recorded by attendants."
              }
              actionLabel="Record First Entry"
              onAction={handleOpenAddForm}
            />
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Desktop & Tablet Table */}
          <div className="hidden md:block">
            <FuelDispensingTable
              records={filteredAndSortedRecords}
              sortField={sortField}
              sortDirection={sortDirection}
              onSort={handleSort}
              stationMap={stationMap}
              shiftMap={shiftMap}
              userMap={userMap}
              getDispensersForStation={getDispensersForStation}
              onViewDetails={handleViewDetails}
              onOpenReview={handleOpenReview}
              onEditRecord={handleEditRecord}
              userRole={role || undefined}
            />
          </div>

          {/* Mobile Card List */}
          <FuelDispensingMobileCardList
            records={filteredAndSortedRecords}
            stationMap={stationMap}
            shiftMap={shiftMap}
            userMap={userMap}
            getDispensersForStation={getDispensersForStation}
            onViewDetails={handleViewDetails}
            onOpenReview={handleOpenReview}
            onEditRecord={handleEditRecord}
            userRole={role || undefined}
          />
        </div>
      )}

      {/* Record / Edit Dialog */}
      <FuelDispensingFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        stations={stations}
        shifts={allShifts}
        getDispensersForStation={getDispensersForStation}
        editingRecord={editingRecord}
        onSave={handleSaveForm}
      />

      {/* Slide-over Details Sheet */}
      <FuelDispensingDetailsSheet
        open={!!viewingRecord}
        onOpenChange={(open) => {
          if (!open) setViewingRecord(null);
        }}
        record={viewingRecord}
        stationMap={stationMap}
        shiftMap={shiftMap}
        userMap={userMap}
        getDispensersForStation={getDispensersForStation}
        onOpenReview={handleOpenReview}
        onEditRecord={handleEditRecord}
        userRole={role || undefined}
      />

      {/* Manager Shift Review Dialog */}
      <FuelDispensingReviewDialog
        open={!!reviewRecord}
        onOpenChange={(open) => {
          if (!open) setReviewRecord(null);
        }}
        record={reviewRecord}
        shiftRecords={records}
        stationMap={stationMap}
        shiftMap={shiftMap}
        userMap={userMap}
        onReview={handleConfirmReview}
      />
    </div>
  );
}
