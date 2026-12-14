"use client";

import * as React from "react";
import {
  Plus,
  Truck,
  SearchX,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { FuelSupplier, SupplierFormData } from "@/types/supplier";
import { useSuppliers } from "../hooks/useSuppliers";
import { SupplierSummaryCards } from "./SupplierSummaryCards";
import { SupplierToolbar } from "./SupplierToolbar";
import { SupplierTable } from "./SupplierTable";
import { SupplierMobileCardList } from "./SupplierMobileCardList";
import { SupplierFormDialog } from "./SupplierFormDialog";
import { SupplierDetailsSheet } from "./SupplierDetailsSheet";
import { SupplierStatusConfirmDialog } from "./SupplierStatusConfirmDialog";

interface SupplierManagementViewProps {
  dealerId?: string;
}

export function SupplierManagementView({ dealerId = "dealer-01" }: SupplierManagementViewProps) {
  const {
    suppliers,
    filteredAndSortedSuppliers,
    summary,
    cities,
    isLoading,
    isMutating,
    error,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    cityFilter,
    setCityFilter,
    sortField,
    sortDirection,
    handleSort,
    refetch,
    createSupplier,
    updateSupplier,
    toggleSupplierStatus,
  } = useSuppliers(dealerId);

  // Dialog & Sheet States
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingSupplier, setEditingSupplier] = React.useState<FuelSupplier | null>(null);
  const [viewingSupplier, setViewingSupplier] = React.useState<FuelSupplier | null>(null);
  const [statusConfirmSupplier, setStatusConfirmSupplier] = React.useState<FuelSupplier | null>(null);

  // Handlers
  const handleOpenAddModal = () => {
    setEditingSupplier(null);
    setFormOpen(true);
  };

  const handleOpenEditModal = (supplier: FuelSupplier) => {
    setEditingSupplier(supplier);
    setFormOpen(true);
  };

  const handleOpenViewSheet = (supplier: FuelSupplier) => {
    setViewingSupplier(supplier);
  };

  const handleOpenStatusConfirm = (supplier: FuelSupplier) => {
    setStatusConfirmSupplier(supplier);
  };

  const handleFormSubmit = async (data: SupplierFormData) => {
    if (editingSupplier) {
      await updateSupplier(editingSupplier.id, data);
    } else {
      await createSupplier(data);
    }
  };

  const handleConfirmStatusToggle = async () => {
    if (!statusConfirmSupplier) return;
    const nextStatus = statusConfirmSupplier.status === "Active" ? "Inactive" : "Active";
    await toggleSupplierStatus(statusConfirmSupplier.id, nextStatus);
    setStatusConfirmSupplier(null);
    if (viewingSupplier && viewingSupplier.id === statusConfirmSupplier.id) {
      setViewingSupplier((prev) => (prev ? { ...prev, status: nextStatus } : null));
    }
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setStatusFilter("ALL");
    setCityFilter("ALL");
  };

  return (
    <div className="flex flex-col min-h-full">
      {/* Page Header */}
      <PageHeader
        title="Tanker / Supplier Management"
        description="Manage fuel suppliers and OMCs used for future fuel procurement and tanker delivery workflows."
        actions={
          <Button
            onClick={handleOpenAddModal}
            size="sm"
            className="gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-medium shadow-2xs"
            aria-label="Add new fuel supplier"
          >
            <Plus className="h-4 w-4" />
            <span>Add Supplier</span>
          </Button>
        }
      />

      {/* Main Workspace Body */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl w-full mx-auto">
        {/* Error Alert */}
        {error && (
          <Alert variant="destructive" className="border-destructive/50">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle className="text-sm font-semibold">Error Loading Suppliers</AlertTitle>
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
        <SupplierSummaryCards summary={summary} isLoading={isLoading} />

        {/* Search, Filter & Action Toolbar */}
        <SupplierToolbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          cityFilter={cityFilter}
          onCityFilterChange={setCityFilter}
          cities={cities}
          onRefresh={refetch}
          isRefreshing={isLoading || isMutating}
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
        ) : suppliers.length === 0 ? (
          /* Zero suppliers configured in dealer organization */
          <EmptyState
            icon={Truck}
            title="No Fuel Suppliers Configured"
            description="You haven't configured any fuel suppliers or Oil Marketing Companies (OMCs) yet. Add a supplier to enable fuel delivery and procurement workflows."
            actionLabel="Add First Supplier"
            onAction={handleOpenAddModal}
          />
        ) : filteredAndSortedSuppliers.length === 0 ? (
          /* Filter/search empty state */
          <EmptyState
            icon={SearchX}
            title="No Matching Suppliers Found"
            description="No fuel suppliers match your current search term, status filter, or location filter."
            actionLabel="Clear Search & Filters"
            onAction={handleClearFilters}
          />
        ) : (
          /* Supplier Listing */
          <div className="space-y-4">
            {/* Desktop / Tablet Table View */}
            <div className="hidden sm:block">
              <SupplierTable
                suppliers={filteredAndSortedSuppliers}
                sortField={sortField}
                sortDirection={sortDirection}
                onSort={handleSort}
                onViewSupplier={handleOpenViewSheet}
                onEditSupplier={handleOpenEditModal}
                onToggleStatus={handleOpenStatusConfirm}
              />
            </div>

            {/* Mobile Cards View */}
            <SupplierMobileCardList
              suppliers={filteredAndSortedSuppliers}
              onViewSupplier={handleOpenViewSheet}
              onEditSupplier={handleOpenEditModal}
              onToggleStatus={handleOpenStatusConfirm}
            />

            {/* Footer Summary */}
            <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
              <span>
                Showing <strong className="text-foreground">{filteredAndSortedSuppliers.length}</strong> of{" "}
                <strong className="text-foreground">{suppliers.length}</strong> fuel suppliers
              </span>
              {(searchQuery || statusFilter !== "ALL" || cityFilter !== "ALL") && (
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

      {/* Supplier Form Dialog (Add / Edit) */}
      <SupplierFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        supplier={editingSupplier}
        onSubmit={handleFormSubmit}
      />

      {/* Supplier Details Slide-Over Sheet */}
      <SupplierDetailsSheet
        open={Boolean(viewingSupplier)}
        onOpenChange={(open) => !open && setViewingSupplier(null)}
        supplier={viewingSupplier}
        onEdit={(s) => {
          setViewingSupplier(null);
          handleOpenEditModal(s);
        }}
        onToggleStatus={(s) => {
          setViewingSupplier(null);
          handleOpenStatusConfirm(s);
        }}
      />

      {/* Supplier Status Confirmation Dialog */}
      <SupplierStatusConfirmDialog
        open={Boolean(statusConfirmSupplier)}
        onOpenChange={(open) => !open && setStatusConfirmSupplier(null)}
        supplier={statusConfirmSupplier}
        onConfirm={handleConfirmStatusToggle}
        isProcessing={isMutating}
      />
    </div>
  );
}
