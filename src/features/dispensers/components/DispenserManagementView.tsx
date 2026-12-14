"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Fuel,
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
import { FuelTank } from "@/types/tank";
import {
  FuelDispenser,
  FuelNozzle,
  DispenserFormData,
  NozzleFormData,
} from "@/types/dispenser";
import { tankService } from "@/features/tanks/services/tankService";
import { useDispensers } from "../hooks/useDispensers";
import { DispenserSummaryCards } from "./DispenserSummaryCards";
import { DispenserToolbar } from "./DispenserToolbar";
import { DispenserCard } from "./DispenserCard";
import { DispenserFormDialog } from "./DispenserFormDialog";
import { NozzleFormDialog } from "./NozzleFormDialog";
import { DispenserDetailsSheet } from "./DispenserDetailsSheet";
import { DispenserStatusConfirmDialog } from "./DispenserStatusConfirmDialog";
import { NozzleStatusConfirmDialog } from "./NozzleStatusConfirmDialog";

interface DispenserManagementViewProps {
  station: FuelStation;
}

export function DispenserManagementView({ station }: DispenserManagementViewProps) {
  const {
    dispensers,
    filteredDispensers,
    summary,
    fuelTypes,
    isLoading,
    isMutating,
    error,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    refetch,
    createDispenser,
    updateDispenser,
    toggleDispenserStatus,
    addNozzle,
    updateNozzle,
    toggleNozzleStatus,
  } = useDispensers(station.id);

  const [tanks, setTanks] = React.useState<FuelTank[]>([]);
  React.useEffect(() => {
    let active = true;
    tankService
      .getTanks(station.id)
      .then((list) => {
        if (active) setTanks(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [station.id]);

  const tankMap = React.useMemo(() => new Map(tanks.map((t) => [t.id, t])), [tanks]);

  // Dispenser Modals State
  const [dispenserFormOpen, setDispenserFormOpen] = React.useState(false);
  const [editingDispenser, setEditingDispenser] = React.useState<FuelDispenser | null>(null);
  const [viewingDispenser, setViewingDispenser] = React.useState<FuelDispenser | null>(null);
  const [statusConfirmDispenser, setStatusConfirmDispenser] = React.useState<FuelDispenser | null>(null);

  // Nozzle Modals State
  const [nozzleFormOpen, setNozzleFormOpen] = React.useState(false);
  const [targetDispenserForNozzle, setTargetDispenserForNozzle] = React.useState<FuelDispenser | null>(null);
  const [editingNozzle, setEditingNozzle] = React.useState<FuelNozzle | null>(null);
  const [statusConfirmNozzle, setStatusConfirmNozzle] = React.useState<{
    dispenser: FuelDispenser;
    nozzle: FuelNozzle;
  } | null>(null);

  // Dispenser Handlers
  const handleOpenAddDispenser = () => {
    setEditingDispenser(null);
    setDispenserFormOpen(true);
  };

  const handleOpenEditDispenser = (d: FuelDispenser) => {
    setEditingDispenser(d);
    setDispenserFormOpen(true);
  };

  const handleDispenserFormSubmit = async (data: DispenserFormData) => {
    if (editingDispenser) {
      await updateDispenser(editingDispenser.id, data);
    } else {
      await createDispenser(data);
    }
  };

  const handleConfirmDispenserStatusToggle = async () => {
    if (!statusConfirmDispenser) return;
    const nextStatus = statusConfirmDispenser.status === "Active" ? "Inactive" : "Active";
    await toggleDispenserStatus(statusConfirmDispenser.id, nextStatus);
    setStatusConfirmDispenser(null);
  };

  // Nozzle Handlers
  const handleOpenAddNozzle = (dispenser: FuelDispenser) => {
    setTargetDispenserForNozzle(dispenser);
    setEditingNozzle(null);
    setNozzleFormOpen(true);
  };

  const handleOpenEditNozzle = (dispenser: FuelDispenser, nozzle: FuelNozzle) => {
    setTargetDispenserForNozzle(dispenser);
    setEditingNozzle(nozzle);
    setNozzleFormOpen(true);
  };

  const handleNozzleFormSubmit = async (data: NozzleFormData) => {
    if (!targetDispenserForNozzle) return;
    if (editingNozzle) {
      await updateNozzle(targetDispenserForNozzle.id, editingNozzle.id, data);
    } else {
      await addNozzle(targetDispenserForNozzle.id, data);
    }
  };

  const handleConfirmNozzleStatusToggle = async () => {
    if (!statusConfirmNozzle) return;
    const nextStatus = statusConfirmNozzle.nozzle.status === "Active" ? "Inactive" : "Active";
    await toggleNozzleStatus(
      statusConfirmNozzle.dispenser.id,
      statusConfirmNozzle.nozzle.id,
      nextStatus
    );
    setStatusConfirmNozzle(null);
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setStatusFilter("ALL");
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
          <span className="font-mono text-[10px] font-semibold px-1.5 py-0.2 rounded bg-muted text-muted-foreground border border-border/70 hidden sm:inline">
            {station.code}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 bg-background/80 p-0.5 rounded-md border border-border/70">
            <span className="px-2 py-1 rounded text-[11px] font-semibold bg-primary/10 text-primary">
              Dispensers & Nozzles
            </span>
            <Link
              href={`/dealer/stations/${station.id}/tanks`}
              className="px-2 py-1 rounded text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
            >
              Fuel Storage Tanks
            </Link>
          </div>
          <div className="flex items-center gap-1 text-muted-foreground text-[11px] truncate hidden md:flex ml-2">
            <MapPin className="h-3 w-3 text-muted-foreground shrink-0" />
            <span className="truncate">{station.city}, {station.state}</span>
          </div>
        </div>
      </div>

      {/* Page Header */}
      <PageHeader
        title="Dispensers & Nozzles"
        description={`Configure physical fuel dispensers and nozzle attachments for ${station.name}.`}
        actions={
          <Button
            onClick={handleOpenAddDispenser}
            size="sm"
            className="gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-medium shadow-2xs"
            aria-label="Add new fuel dispenser"
          >
            <Plus className="h-4 w-4" />
            <span>Add Dispenser</span>
          </Button>
        }
      />

      {/* Main Workspace Body */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl w-full mx-auto">
        {/* Error Alert */}
        {error && (
          <Alert variant="destructive" className="border-destructive/50">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle className="text-sm font-semibold">Error Loading Dispensers</AlertTitle>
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
        <DispenserSummaryCards summary={summary} isLoading={isLoading} />

        {/* Search, Filter & Action Toolbar */}
        <DispenserToolbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          onRefresh={refetch}
          onAddDispenser={handleOpenAddDispenser}
          isRefreshing={isLoading}
        />

        {/* Content Listing & Empty States */}
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="rounded-lg border border-border bg-card p-5 space-y-4"
              >
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-lg" />
                    <div className="space-y-1.5">
                      <Skeleton className="h-4 w-48" />
                      <Skeleton className="h-3 w-32" />
                    </div>
                  </div>
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-3 border-t border-border">
                  <Skeleton className="h-10 w-full rounded" />
                  <Skeleton className="h-10 w-full rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : dispensers.length === 0 ? (
          /* Zero dispensers at this station */
          <EmptyState
            icon={Fuel}
            title="No Dispensers Configured"
            description={`You haven't configured any fuel dispensers for ${station.name} yet. Add a dispenser to set up fuel nozzles.`}
            actionLabel="Add First Dispenser"
            onAction={handleOpenAddDispenser}
          />
        ) : filteredDispensers.length === 0 ? (
          /* Filter/search empty state */
          <EmptyState
            icon={SearchX}
            title="No Matching Dispensers Found"
            description="No dispensers or nozzles match your current search query or status filter."
            actionLabel="Clear Search & Filters"
            onAction={handleClearFilters}
          />
        ) : (
          /* Dispenser Cards List */
          <div className="space-y-4">
            <div className="space-y-3">
              {filteredDispensers.map((dispenser) => (
                <DispenserCard
                  key={dispenser.id}
                  dispenser={dispenser}
                  tankMap={tankMap}
                  onViewDetails={setViewingDispenser}
                  onEditDispenser={handleOpenEditDispenser}
                  onToggleDispenserStatus={setStatusConfirmDispenser}
                  onAddNozzle={handleOpenAddNozzle}
                  onEditNozzle={handleOpenEditNozzle}
                  onToggleNozzleStatus={(d, nz) =>
                    setStatusConfirmNozzle({ dispenser: d, nozzle: nz })
                  }
                />
              ))}
            </div>

            {/* Footer Summary */}
            <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
              <span>
                Showing <strong className="text-foreground">{filteredDispensers.length}</strong> of{" "}
                <strong className="text-foreground">{dispensers.length}</strong> dispensers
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

      {/* Dispenser Form Dialog */}
      <DispenserFormDialog
        open={dispenserFormOpen}
        onOpenChange={setDispenserFormOpen}
        dispenser={editingDispenser}
        stationName={station.name}
        onSubmit={handleDispenserFormSubmit}
      />

      {/* Nozzle Form Dialog */}
      <NozzleFormDialog
        open={nozzleFormOpen}
        onOpenChange={setNozzleFormOpen}
        dispenser={targetDispenserForNozzle}
        nozzle={editingNozzle}
        fuelTypes={fuelTypes}
        tanks={tanks}
        onSubmit={handleNozzleFormSubmit}
      />

      {/* Dispenser Details Slide-Over Sheet */}
      <DispenserDetailsSheet
        open={Boolean(viewingDispenser)}
        onOpenChange={(open) => !open && setViewingDispenser(null)}
        dispenser={viewingDispenser}
        tankMap={tankMap}
        stationName={station.name}
        onEdit={(d) => {
          setViewingDispenser(null);
          handleOpenEditDispenser(d);
        }}
        onToggleStatus={(d) => {
          setViewingDispenser(null);
          setStatusConfirmDispenser(d);
        }}
        onAddNozzle={(d) => {
          handleOpenAddNozzle(d);
        }}
        onEditNozzle={(d, nz) => {
          handleOpenEditNozzle(d, nz);
        }}
        onToggleNozzleStatus={(d, nz) => {
          setStatusConfirmNozzle({ dispenser: d, nozzle: nz });
        }}
      />

      {/* Dispenser Status Confirmation Dialog */}
      <DispenserStatusConfirmDialog
        open={Boolean(statusConfirmDispenser)}
        onOpenChange={(open) => !open && setStatusConfirmDispenser(null)}
        dispenser={statusConfirmDispenser}
        onConfirm={handleConfirmDispenserStatusToggle}
        isProcessing={isMutating}
      />

      {/* Nozzle Status Confirmation Dialog */}
      <NozzleStatusConfirmDialog
        open={Boolean(statusConfirmNozzle)}
        onOpenChange={(open) => !open && setStatusConfirmNozzle(null)}
        dispenser={statusConfirmNozzle?.dispenser || null}
        nozzle={statusConfirmNozzle?.nozzle || null}
        onConfirm={handleConfirmNozzleStatusToggle}
        isProcessing={isMutating}
      />
    </div>
  );
}
