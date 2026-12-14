"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Database,
  SearchX,
  AlertCircle,
  RefreshCw,
  Building2,
  MapPin,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { FuelStation } from "@/types/station";
import { FuelTank, TankFormData } from "@/types/tank";
import { useTanks } from "../hooks/useTanks";
import { TankSummaryCards } from "./TankSummaryCards";
import { TankToolbar } from "./TankToolbar";
import { TankTable } from "./TankTable";
import { TankMobileCardList } from "./TankMobileCardList";
import { TankFormDialog } from "./TankFormDialog";
import { TankDetailsSheet } from "./TankDetailsSheet";
import { TankStatusConfirmDialog } from "./TankStatusConfirmDialog";

interface TankManagementViewProps {
  station: FuelStation;
}

export function TankManagementView({ station }: TankManagementViewProps) {
  const {
    tanks,
    filteredAndSortedTanks,
    summary,
    fuelTypes,
    isLoading,
    isMutating,
    error,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    fuelTypeFilter,
    setFuelTypeFilter,
    sortField,
    sortDirection,
    handleSort,
    refetch,
    createTank,
    updateTank,
    toggleTankStatus,
  } = useTanks(station.id);

  // Dialog & Sheet States
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingTank, setEditingTank] = React.useState<FuelTank | null>(null);
  const [viewingTank, setViewingTank] = React.useState<FuelTank | null>(null);
  const [statusConfirmTank, setStatusConfirmTank] = React.useState<FuelTank | null>(null);

  // Handlers
  const handleOpenAddModal = () => {
    setEditingTank(null);
    setFormOpen(true);
  };

  const handleOpenEditModal = (tank: FuelTank) => {
    setEditingTank(tank);
    setFormOpen(true);
  };

  const handleOpenViewSheet = (tank: FuelTank) => {
    setViewingTank(tank);
  };

  const handleOpenStatusConfirm = (tank: FuelTank) => {
    setStatusConfirmTank(tank);
  };

  const handleFormSubmit = async (data: TankFormData) => {
    if (editingTank) {
      await updateTank(editingTank.id, data);
    } else {
      await createTank(data);
    }
  };

  const handleConfirmStatusToggle = async () => {
    if (!statusConfirmTank) return;
    const nextStatus = statusConfirmTank.status === "Active" ? "Inactive" : "Active";
    await toggleTankStatus(statusConfirmTank.id, nextStatus);
    setStatusConfirmTank(null);
    if (viewingTank && viewingTank.id === statusConfirmTank.id) {
      setViewingTank((prev) => (prev ? { ...prev, status: nextStatus } : null));
    }
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setStatusFilter("ALL");
    setFuelTypeFilter("ALL");
  };

  return (
    <div className="flex flex-col min-h-full">
      {/* Station Context Banner */}
      <div className="bg-muted/40 border-b border-border px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <Link
            href="/dealer/stations"
            className="inline-flex items-center gap-1 font-medium text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Back to stations"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All Stations</span>
          </Link>
          <span className="text-muted-foreground/60">/</span>
          <div className="flex items-center gap-1.5 font-semibold text-foreground truncate">
            <Building2 className="h-3.5 w-3.5 text-primary shrink-0" />
            <span className="truncate">{station.name}</span>
          </div>
          <span className="font-mono text-xs font-semibold px-1.5 py-0.2 rounded bg-muted text-muted-foreground border border-border/70 hidden sm:inline">
            {station.code}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 bg-background/80 p-0.5 rounded-md border border-border/70">
            <Link
              href={`/dealer/stations/${station.id}/dispensers`}
              className="px-2 py-1 rounded text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
            >
              Dispensers & Nozzles
            </Link>
            <span className="px-2 py-1 rounded text-xs font-semibold bg-primary/10 text-primary">
              Fuel Storage Tanks
            </span>
          </div>
          <div className="flex items-center gap-1 text-muted-foreground text-xs truncate hidden md:flex ml-2">
            <MapPin className="h-3 w-3 text-muted-foreground shrink-0" />
            <span className="truncate">{station.city}, {station.state}</span>
          </div>
        </div>
      </div>

      {/* Page Header */}
      <PageHeader
        title="Tank & Fuel Configuration"
        description={`Configure physical fuel storage tanks and define assigned fuel grades for ${station.name}.`}
        actions={
          <Button
            onClick={handleOpenAddModal}
            size="sm"
            className="gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-medium shadow-2xs"
            aria-label="Add new fuel storage tank"
          >
            <Plus className="h-4 w-4" />
            <span>Add Tank</span>
          </Button>
        }
      />

      {/* Main Workspace Body */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl w-full mx-auto">
        {/* Error Alert */}
        {error && (
          <Alert variant="destructive" className="border-destructive/50">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle className="text-sm font-semibold">Error Loading Tanks</AlertTitle>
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
        <TankSummaryCards summary={summary} isLoading={isLoading} />

        {/* Search, Filter & Action Toolbar */}
        <TankToolbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          fuelTypeFilter={fuelTypeFilter}
          onFuelTypeFilterChange={setFuelTypeFilter}
          fuelTypes={fuelTypes}
          onRefresh={refetch}
          onAddTank={handleOpenAddModal}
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
                  <Skeleton className="h-8 w-8 rounded-md" />
                  <div className="space-y-1">
                    <Skeleton className="h-4 w-44" />
                    <Skeleton className="h-3 w-28" />
                  </div>
                </div>
                <Skeleton className="h-5 w-20 rounded-full" />
                <Skeleton className="h-4 w-24 hidden md:block" />
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-6 w-8 rounded-md" />
              </div>
            ))}
          </div>
        ) : tanks.length === 0 ? (
          /* Zero tanks configured at this station */
          <EmptyState
            icon={Database}
            title="No Storage Tanks Configured"
            description={`You haven't configured any fuel storage tanks for ${station.name} yet. Add a tank to define fuel capacity and grades.`}
            actionLabel="Add First Tank"
            onAction={handleOpenAddModal}
          />
        ) : filteredAndSortedTanks.length === 0 ? (
          /* Filter/search empty state */
          <EmptyState
            icon={SearchX}
            title="No Matching Storage Tanks Found"
            description="No fuel tanks match your current search term, status filter, or fuel grade filter."
            actionLabel="Clear Search & Filters"
            onAction={handleClearFilters}
          />
        ) : (
          /* Tank Listing */
          <div className="space-y-4">
            {/* Desktop / Tablet Table View */}
            <div className="hidden sm:block">
              <TankTable
                tanks={filteredAndSortedTanks}
                sortField={sortField}
                sortDirection={sortDirection}
                onSort={handleSort}
                onViewTank={handleOpenViewSheet}
                onEditTank={handleOpenEditModal}
                onToggleStatus={handleOpenStatusConfirm}
              />
            </div>

            {/* Mobile Cards View */}
            <TankMobileCardList
              tanks={filteredAndSortedTanks}
              onViewTank={handleOpenViewSheet}
              onEditTank={handleOpenEditModal}
              onToggleStatus={handleOpenStatusConfirm}
            />

            {/* Footer Summary */}
            <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
              <span>
                Showing <strong className="text-foreground">{filteredAndSortedTanks.length}</strong> of{" "}
                <strong className="text-foreground">{tanks.length}</strong> storage tanks
              </span>
              {(searchQuery || statusFilter !== "ALL" || fuelTypeFilter !== "ALL") && (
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

      {/* Tank Form Dialog */}
      <TankFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        tank={editingTank}
        stationName={station.name}
        fuelTypes={fuelTypes}
        onSubmit={handleFormSubmit}
      />

      {/* Tank Details Slide-Over Sheet */}
      <TankDetailsSheet
        open={Boolean(viewingTank)}
        onOpenChange={(open) => !open && setViewingTank(null)}
        tank={viewingTank}
        stationName={station.name}
        onEdit={(t) => {
          setViewingTank(null);
          handleOpenEditModal(t);
        }}
        onToggleStatus={(t) => {
          setViewingTank(null);
          handleOpenStatusConfirm(t);
        }}
      />

      {/* Tank Status Confirmation Dialog */}
      <TankStatusConfirmDialog
        open={Boolean(statusConfirmTank)}
        onOpenChange={(open) => !open && setStatusConfirmTank(null)}
        tank={statusConfirmTank}
        onConfirm={handleConfirmStatusToggle}
        isProcessing={isMutating}
      />
    </div>
  );
}
