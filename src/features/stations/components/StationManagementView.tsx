"use client";

import * as React from "react";
import { Plus, Building2, SearchX, AlertCircle, RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { FuelStation, StationFormData } from "@/types/station";
import { useStations } from "../hooks/useStations";
import { StationSummaryCards } from "./StationSummaryCards";
import { StationToolbar } from "./StationToolbar";
import { StationTable } from "./StationTable";
import { StationMobileCardList } from "./StationMobileCardList";
import { StationFormDialog } from "./StationFormDialog";
import { StationDetailsSheet } from "./StationDetailsSheet";
import { StationStatusConfirmDialog } from "./StationStatusConfirmDialog";

export function StationManagementView() {
  const {
    stations,
    filteredAndSortedStations,
    summary,
    isLoading,
    isMutating,
    error,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    sortField,
    sortDirection,
    handleSort,
    refetch,
    createStation,
    updateStation,
    toggleStationStatus,
  } = useStations();

  // Dialog & Sheet States
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingStation, setEditingStation] = React.useState<FuelStation | null>(null);
  const [viewingStation, setViewingStation] = React.useState<FuelStation | null>(null);
  const [statusConfirmStation, setStatusConfirmStation] = React.useState<FuelStation | null>(null);

  // Handlers
  const handleOpenAddModal = () => {
    setEditingStation(null);
    setFormOpen(true);
  };

  const handleOpenEditModal = (station: FuelStation) => {
    setEditingStation(station);
    setFormOpen(true);
  };

  const handleOpenViewSheet = (station: FuelStation) => {
    setViewingStation(station);
  };

  const handleOpenStatusConfirm = (station: FuelStation) => {
    setStatusConfirmStation(station);
  };

  const handleFormSubmit = async (data: StationFormData) => {
    if (editingStation) {
      await updateStation(editingStation.id, data);
    } else {
      await createStation(data);
    }
  };

  const handleConfirmStatusToggle = async () => {
    if (!statusConfirmStation) return;
    const newStatus = statusConfirmStation.status === "Active" ? "Inactive" : "Active";
    await toggleStationStatus(statusConfirmStation.id, newStatus);
    setStatusConfirmStation(null);
    // If viewing this station, update sheet state as well
    if (viewingStation && viewingStation.id === statusConfirmStation.id) {
      setViewingStation((prev) => (prev ? { ...prev, status: newStatus } : null));
    }
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setStatusFilter("ALL");
  };

  return (
    <div className="flex flex-col min-h-full">
      {/* Page Header */}
      <PageHeader
        title="Stations"
        description="Choose a station to manage its tanks, dispensers and nozzles"
        actions={
          <Button
            onClick={handleOpenAddModal}
            size="sm"
            className="gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-medium shadow-2xs"
            aria-label="Add new fuel station"
          >
            <Plus className="h-4 w-4" />
            <span>Add Station</span>
          </Button>
        }
      />

      {/* Main Workspace Body */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl w-full mx-auto">
        {/* Error Alert */}
        {error && (
          <Alert variant="destructive" className="border-destructive/50">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle className="text-sm font-semibold">Error Loading Stations</AlertTitle>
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

        {/* Station Metrics Overview */}
        <StationSummaryCards summary={summary} isLoading={isLoading} />

        {/* Search, Filter & Action Toolbar */}
        <StationToolbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          onRefresh={refetch}
          onAddStation={handleOpenAddModal}
          isRefreshing={isLoading}
        />

        {/* Station Listing / Empty States */}
        {isLoading ? (
          <div className="space-y-2 rounded-lg border border-border bg-card p-4">
            <div className="flex justify-between items-center pb-2 border-b border-border">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-20" />
            </div>
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-8 w-8 rounded-md" />
                  <div className="space-y-1">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                </div>
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-4 w-24 hidden md:block" />
                <Skeleton className="h-6 w-8 rounded-md" />
              </div>
            ))}
          </div>
        ) : stations.length === 0 ? (
          /* Zero stations configured */
          <EmptyState
            icon={Building2}
            title="No Fuel Stations Configured"
            description="You haven't added any fuel stations to your dealer organization yet. Add your first station to begin managing dispensers, tanks, and shifts."
            actionLabel="Add First Station"
            onAction={handleOpenAddModal}
          />
        ) : filteredAndSortedStations.length === 0 ? (
          /* Filter or search yielded no results */
          <EmptyState
            icon={SearchX}
            title="No Matching Stations Found"
            description="No fuel stations match your current search term or status filter. Try clearing filters to see all stations."
            actionLabel="Clear Search & Filters"
            onAction={handleClearFilters}
          />
        ) : (
          /* Active Results View */
          <div className="space-y-4">
            {/* Desktop and Tablet View */}
            <div className="hidden sm:block">
              <StationTable
                stations={filteredAndSortedStations}
                sortField={sortField}
                sortDirection={sortDirection}
                onSort={handleSort}
                onViewStation={handleOpenViewSheet}
                onEditStation={handleOpenEditModal}
                onToggleStatus={handleOpenStatusConfirm}
              />
            </div>

            {/* Mobile Cards View */}
            <StationMobileCardList
              stations={filteredAndSortedStations}
              onViewStation={handleOpenViewSheet}
              onEditStation={handleOpenEditModal}
              onToggleStatus={handleOpenStatusConfirm}
            />

            {/* Table Footer Status */}
            <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
              <span>
                Showing <strong className="text-foreground">{filteredAndSortedStations.length}</strong> of{" "}
                <strong className="text-foreground">{stations.length}</strong> stations
              </span>
              {(searchQuery || statusFilter !== "ALL") && (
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

      {/* Add / Edit Station Dialog Modal */}
      <StationFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        station={editingStation}
        onSubmit={handleFormSubmit}
      />

      {/* Station Details Sheet */}
      <StationDetailsSheet
        open={Boolean(viewingStation)}
        onOpenChange={(open) => !open && setViewingStation(null)}
        station={viewingStation}
        onEdit={(stn) => {
          setViewingStation(null);
          handleOpenEditModal(stn);
        }}
        onToggleStatus={(stn) => {
          handleOpenStatusConfirm(stn);
        }}
      />

      {/* Deactivation / Activation Confirmation Dialog */}
      <StationStatusConfirmDialog
        open={Boolean(statusConfirmStation)}
        onOpenChange={(open) => !open && setStatusConfirmStation(null)}
        station={statusConfirmStation}
        onConfirm={handleConfirmStatusToggle}
        isProcessing={isMutating}
      />
    </div>
  );
}
