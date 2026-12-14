"use client";

import * as React from "react";
import { Plus, Fuel, SearchX, AlertCircle, RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import {
  MeterReading,
  ShiftMeterReadingsFormData,
  MeterReadingType,
} from "@/types/meter-reading";
import { UserRole } from "@/types/common";
import { useMeterReadings } from "../hooks/useMeterReadings";
import { MeterReadingSummaryCards } from "./MeterReadingSummaryCards";
import { MeterReadingToolbar } from "./MeterReadingToolbar";
import { MeterReadingTable } from "./MeterReadingTable";
import { MeterReadingMobileCardList } from "./MeterReadingMobileCardList";
import { MeterReadingFormDialog } from "./MeterReadingFormDialog";
import { MeterReadingDetailsSheet } from "./MeterReadingDetailsSheet";
import { MeterReadingVerificationDialog } from "./MeterReadingVerificationDialog";

interface MeterReadingManagementViewProps {
  forcedRole?: UserRole;
}

export function MeterReadingManagementView({ forcedRole }: MeterReadingManagementViewProps) {
  const {
    readings,
    filteredAndSortedReadings,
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
    readingTypeFilter,
    setReadingTypeFilter,
    statusFilter,
    setStatusFilter,
    dateFilter,
    setDateFilter,
    sortField,
    sortDirection,
    handleSort,
    refetch,
    saveShiftReadings,
    verifyShiftReadings,
    returnShiftReadings,
    getDispensersForStation,
    role: detectedRole,
    currentUserId,
  } = useMeterReadings();

  const role: UserRole | null = forcedRole || detectedRole;

  // Dialog & Sheet States
  const [formOpen, setFormOpen] = React.useState(false);
  const [preselectedShiftId, setPreselectedShiftId] = React.useState<string | undefined>(undefined);
  const [preselectedReadingType, setPreselectedReadingType] = React.useState<MeterReadingType | undefined>(undefined);

  const [viewingReading, setViewingReading] = React.useState<MeterReading | null>(null);

  // Manager Verification Dialog State
  const [verificationReading, setVerificationReading] = React.useState<MeterReading | null>(null);
  const [verificationAction, setVerificationAction] = React.useState<"VERIFY" | "RETURN">("VERIFY");
  const [verificationDialogOpen, setVerificationDialogOpen] = React.useState(false);

  // Handlers
  const handleOpenRecordForm = (shiftId?: string, type?: MeterReadingType) => {
    setPreselectedShiftId(shiftId);
    setPreselectedReadingType(type || "OPENING");
    setFormOpen(true);
  };

  const handleViewDetails = (reading: MeterReading) => {
    setViewingReading(reading);
  };

  const handleOpenVerification = (reading: MeterReading, action: "VERIFY" | "RETURN") => {
    setVerificationReading(reading);
    setVerificationAction(action);
    setVerificationDialogOpen(true);
  };

  const handleEditReading = (reading: MeterReading) => {
    setPreselectedShiftId(reading.shiftId);
    setPreselectedReadingType(reading.readingType);
    setFormOpen(true);
  };

  const handleSaveForm = async (data: ShiftMeterReadingsFormData) => {
    await saveShiftReadings(data);
  };

  const handleVerify = async (shiftId: string, readingType: MeterReadingType, notes?: string) => {
    await verifyShiftReadings(shiftId, readingType, notes);
  };

  const handleReturn = async (shiftId: string, readingType: MeterReadingType, reason: string) => {
    await returnShiftReadings(shiftId, readingType, reason);
  };

  // Determine Title & Subtitle according to role
  const isAttendant = role === "PUMP_OPERATOR";
  const isManager = role === "STATION_MANAGER";

  const pageTitle = isAttendant
    ? "My Meter Readings"
    : isManager
    ? "Shift Meter Readings"
    : "Meter Readings & Calibration Logs";

  const pageDescription = isAttendant
    ? "Record and submit opening and closing nozzle meter readings for your active shifts."
    : isManager
    ? "Review, verify, and monitor calibrated nozzle readings across station shifts."
    : "Organization-wide audit logs and verification status of opening and closing dispenser readings.";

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
              onClick={() => handleOpenRecordForm()}
              size="sm"
              className="gap-1.5 text-xs bg-primary hover:bg-primary/90 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Record Readings
            </Button>
          </div>
        }
      />

      {/* Summary Metric Cards */}
      <MeterReadingSummaryCards summary={summary} isLoading={isLoading} role={role} />

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Failed to load meter readings</AlertTitle>
          <AlertDescription className="flex items-center justify-between">
            <span>{error}</span>
            <Button variant="outline" size="sm" onClick={refetch} className="ml-4 h-7 text-xs">
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Filters Toolbar */}
      <MeterReadingToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        stationFilter={stationFilter}
        onStationFilterChange={setStationFilter}
        shiftFilter={shiftFilter}
        onShiftFilterChange={setShiftFilter}
        readingTypeFilter={readingTypeFilter}
        onReadingTypeFilterChange={setReadingTypeFilter}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        dateFilter={dateFilter}
        onDateFilterChange={setDateFilter}
        stations={stations}
        shifts={shifts}
        onRecordReadings={() => handleOpenRecordForm()}
        onRefresh={refetch}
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
      ) : filteredAndSortedReadings.length === 0 ? (
        <div className="rounded-lg border bg-card p-6">
          {searchQuery ||
          stationFilter !== "ALL" ||
          shiftFilter !== "ALL" ||
          readingTypeFilter !== "ALL" ||
          statusFilter !== "ALL" ||
          dateFilter ? (
            <EmptyState
              icon={SearchX}
              title="No meter readings match filters"
              description="Try a different search or clear the filters."
              actionLabel="Clear All Filters"
              onAction={() => {
                setSearchQuery("");
                setStationFilter("ALL");
                setShiftFilter("ALL");
                setReadingTypeFilter("ALL");
                setStatusFilter("ALL");
                setDateFilter("");
              }}
            />
          ) : (
            <EmptyState
              icon={Fuel}
              title="No meter readings recorded"
              description={
                isAttendant
                  ? "Record opening or closing meter readings for your active shift."
                  : "Nozzle meter readings will appear here once recorded by pump attendants."
              }
              actionLabel="Record First Reading"
              onAction={() => handleOpenRecordForm()}
            />
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Desktop & Tablet Table */}
          <div className="hidden md:block">
            <MeterReadingTable
              readings={filteredAndSortedReadings}
              sortField={sortField}
              sortDirection={sortDirection}
              onSort={handleSort}
              stationMap={stationMap}
              shiftMap={shiftMap}
              userMap={userMap}
              getDispensersForStation={getDispensersForStation}
              onViewDetails={handleViewDetails}
              onOpenVerification={handleOpenVerification}
              onEditReading={handleEditReading}
              userRole={role || undefined}
            />
          </div>

          {/* Mobile Card List */}
          <MeterReadingMobileCardList
            readings={filteredAndSortedReadings}
            stationMap={stationMap}
            shiftMap={shiftMap}
            userMap={userMap}
            getDispensersForStation={getDispensersForStation}
            onViewDetails={handleViewDetails}
            onOpenVerification={handleOpenVerification}
            onEditReading={handleEditReading}
            userRole={role || undefined}
          />
        </div>
      )}

      {/* Record Meter Reading Dialog */}
      <MeterReadingFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        stations={stations}
        shifts={allShifts}
        existingReadings={readings}
        getDispensersForStation={getDispensersForStation}
        currentUserId={currentUserId}
        onSave={handleSaveForm}
        preselectedShiftId={preselectedShiftId}
        preselectedReadingType={preselectedReadingType}
      />

      {/* Slide-Over Details Sheet */}
      <MeterReadingDetailsSheet
        open={!!viewingReading}
        onOpenChange={(open) => {
          if (!open) setViewingReading(null);
        }}
        reading={viewingReading}
        stationMap={stationMap}
        shiftMap={shiftMap}
        userMap={userMap}
        getDispensersForStation={getDispensersForStation}
        onOpenVerification={handleOpenVerification}
        onEditReading={handleEditReading}
        userRole={role || undefined}
      />

      {/* Manager Verification Dialog */}
      <MeterReadingVerificationDialog
        open={verificationDialogOpen}
        onOpenChange={setVerificationDialogOpen}
        reading={verificationReading}
        actionType={verificationAction}
        stationMap={stationMap}
        shiftMap={shiftMap}
        userMap={userMap}
        getDispensersForStation={getDispensersForStation}
        onVerify={handleVerify}
        onReturn={handleReturn}
      />
    </div>
  );
}
