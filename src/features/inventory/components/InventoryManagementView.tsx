"use client";

import * as React from "react";
import Link from "next/link";
import { Plus, SearchX, AlertCircle, RefreshCw, SlidersHorizontal, Fuel, History, Ruler } from "lucide-react";
import { ROUTES } from "@/lib/constants/routes";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { FuelInventory, InventoryAdjustmentFormData } from "@/types/inventory";
import { UserRole } from "@/types/common";
import { useInventory } from "../hooks/useInventory";
import { InventorySummaryCards } from "./InventorySummaryCards";
import { InventoryToolbar } from "./InventoryToolbar";
import { InventoryTable } from "./InventoryTable";
import { InventoryMobileCardList } from "./InventoryMobileCardList";
import { InventoryMovementTable } from "./InventoryMovementTable";
import { InventoryDetailsSheet } from "./InventoryDetailsSheet";
import { InventoryAdjustmentDialog } from "./InventoryAdjustmentDialog";
import { InventoryAdjustmentRequestsSheet } from "./InventoryAdjustmentRequestsSheet";

interface InventoryManagementViewProps {
  forcedRole?: UserRole;
}

export function InventoryManagementView({ forcedRole }: InventoryManagementViewProps = {}) {
  const {
    inventories,
    movements,
    adjustmentRequests,
    summary,
    loading,
    error,
    isMutating,
    stations,
    tanks,
    fuelTypes,
    stationMap,
    tankMap,
    userMap,
    isDealer,
    isManager,
    isAttendant,
    filter,
    setFilter,
    movementFilter,
    setMovementFilter,
    sortField,
    sortDirection,
    handleSort,
    fetchData,
    submitAdjustment,
    approveAdjustment,
    rejectAdjustment,
  } = useInventory({ forcedRole });

  // Dialog & Sheet states
  const [activeTab, setActiveTab] = React.useState<string>("tanks");
  const [selectedInventory, setSelectedInventory] = React.useState<FuelInventory | null>(null);
  const [detailsOpen, setDetailsOpen] = React.useState<boolean>(false);
  const [adjustmentDialogOpen, setAdjustmentDialogOpen] = React.useState<boolean>(false);
  const [adjustmentRequestsSheetOpen, setAdjustmentRequestsSheetOpen] =
    React.useState<boolean>(false);

  // Success flash message
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  const handleOpenDetails = (inv: FuelInventory) => {
    setSelectedInventory(inv);
    setDetailsOpen(true);
  };

  const handleOpenAdjustmentForTank = (inv: FuelInventory) => {
    setSelectedInventory(inv);
    setAdjustmentDialogOpen(true);
  };

  const handleSubmitAdjustment = async (formData: InventoryAdjustmentFormData) => {
    await submitAdjustment(formData);
    setSuccessMessage("Physical stock adjustment request submitted for review.");
    setTimeout(() => setSuccessMessage(null), 5000);
  };

  const handleApproveAdjustment = async (id: string, notes?: string) => {
    await approveAdjustment(id, notes);
    setSuccessMessage("Stock adjustment approved and applied to inventory position.");
    setTimeout(() => setSuccessMessage(null), 5000);
  };

  const handleRejectAdjustment = async (id: string, notes?: string) => {
    await rejectAdjustment(id, notes);
    setSuccessMessage("Stock adjustment request rejected.");
    setTimeout(() => setSuccessMessage(null), 5000);
  };

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8 max-w-7xl mx-auto w-full">
      {/* Page Header */}
      <PageHeader
        title={isAttendant ? "Fuel Availability" : "Fuel Inventory Management"}
        description={
          isDealer
            ? "Organization-wide fuel storage tanks, real-time volume positions, and physical stock movement ledgers."
            : isManager
            ? "Station storage tanks, current dip volume, tanker receipts, and physical stock adjustment requests."
            : "Current operational fuel availability across station underground storage tanks."
        }
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchData()}
              disabled={loading}
              className="h-9"
            >
              <RefreshCw className={`h-4 w-4 mr-1.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>

            {!isAttendant && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAdjustmentRequestsSheetOpen(true)}
                className="h-9 relative"
              >
                <SlidersHorizontal className="h-4 w-4 mr-1.5" />
                Adjustments
                {summary.pendingAdjustmentsCount > 0 && (
                  <span className="ml-1.5 px-1.5 py-0.2 text-xs font-semibold rounded-full bg-amber-500 text-amber-950">
                    {summary.pendingAdjustmentsCount}
                  </span>
                )}
              </Button>
            )}

            {isManager && (
              <>
                <Button variant="outline" size="sm" asChild className="h-9">
                  <Link href={ROUTES.MANAGER.DIP_READINGS}>
                    <Ruler className="h-4 w-4 mr-1.5" />
                    Daily Dip Readings
                  </Link>
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => {
                    setSelectedInventory(null);
                    setAdjustmentDialogOpen(true);
                  }}
                  className="h-9"
                >
                  <Plus className="h-4 w-4 mr-1.5" />
                  Request Adjustment
                </Button>
              </>
            )}
          </div>
        }
      />

      {/* Success alert banner */}
      {successMessage && (
        <Alert className="border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300">
          <AlertTitle className="font-semibold text-xs">Success</AlertTitle>
          <AlertDescription className="text-xs">{successMessage}</AlertDescription>
        </Alert>
      )}

      {/* Error alert banner */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle className="font-semibold text-xs">Error Loading Inventory</AlertTitle>
          <AlertDescription className="text-xs flex items-center justify-between">
            <span>{error}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchData()}
              className="h-7 text-xs ml-4"
            >
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Summary KPI Cards (Dealer & Manager) */}
      {!isAttendant && (
        <InventorySummaryCards summary={summary} loading={loading} />
      )}

      {/* Main Tabs / Views */}
      {isAttendant ? (
        // Attendant View: simplified availability cards
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
              <Fuel className="h-5 w-5 text-primary" />
              Station Tank Stock Availability
            </h3>
            <span className="text-xs text-muted-foreground">
              {inventories.length} Storage Tanks
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-36 w-full rounded-lg" />
              ))}
            </div>
          ) : inventories.length === 0 ? (
            <EmptyState
              icon={Fuel}
              title="No storage tanks configured"
              description="No tank inventory data is available for this station."
            />
          ) : (
            <InventoryMobileCardList
              inventories={inventories}
              stationMap={stationMap}
              tankMap={tankMap}
              onViewDetails={handleOpenDetails}
              isManager={false}
            />
          )}
        </div>
      ) : (
        // Dealer & Manager View: full tabs
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 max-w-md">
            <TabsTrigger value="tanks" className="flex items-center gap-2 text-xs">
              <Fuel className="h-4 w-4" />
              Tank Stock Position
            </TabsTrigger>
            <TabsTrigger value="movements" className="flex items-center gap-2 text-xs">
              <History className="h-4 w-4" />
              Movement Ledger ({movements.length})
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: Storage Tanks Stock */}
          <TabsContent value="tanks" className="flex flex-col gap-4 mt-4">
            <InventoryToolbar
              filter={filter}
              onFilterChange={setFilter}
              stations={stations}
              tanks={tanks}
              fuelTypes={fuelTypes}
              isDealer={isDealer}
              isManager={isManager}
              onRequestAdjustment={() => {
                setSelectedInventory(null);
                setAdjustmentDialogOpen(true);
              }}
              onViewAdjustmentRequests={() => setAdjustmentRequestsSheetOpen(true)}
              pendingAdjustmentsCount={summary.pendingAdjustmentsCount}
            />

            {loading ? (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-10 w-full rounded-lg" />
                <Skeleton className="h-64 w-full rounded-lg" />
              </div>
            ) : inventories.length === 0 ? (
              <EmptyState
                icon={SearchX}
                title="No inventory records found"
                description="Clear the filters to see all tanks at this station."
              />
            ) : (
              <>
                {/* Desktop & Tablet Table */}
                <div className="hidden md:block">
                  <InventoryTable
                    inventories={inventories}
                    stationMap={stationMap}
                    tankMap={tankMap}
                    sortField={sortField}
                    sortDirection={sortDirection}
                    onSort={handleSort}
                    onViewDetails={handleOpenDetails}
                    onRequestAdjustment={handleOpenAdjustmentForTank}
                    isManager={isManager}
                  />
                </div>

                {/* Mobile Cards */}
                <div className="block md:hidden">
                  <InventoryMobileCardList
                    inventories={inventories}
                    stationMap={stationMap}
                    tankMap={tankMap}
                    onViewDetails={handleOpenDetails}
                    onRequestAdjustment={handleOpenAdjustmentForTank}
                    isManager={isManager}
                  />
                </div>
              </>
            )}
          </TabsContent>

          {/* TAB 2: Physical Movement Ledger */}
          <TabsContent value="movements" className="flex flex-col gap-4 mt-4">
            <InventoryMovementTable
              movements={movements}
              filter={movementFilter}
              onFilterChange={setMovementFilter}
              stations={stations}
              tanks={tanks}
              fuelTypes={fuelTypes}
              stationMap={stationMap}
              tankMap={tankMap}
              userMap={userMap}
              isDealer={isDealer}
            />
          </TabsContent>
        </Tabs>
      )}

      {/* Details Slide-over Sheet */}
      <InventoryDetailsSheet
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        inventory={selectedInventory}
        movements={movements}
        stationMap={stationMap}
        tankMap={tankMap}
        userMap={userMap}
        onRequestAdjustment={handleOpenAdjustmentForTank}
        isManager={isManager}
      />

      {/* Request Stock Adjustment Dialog */}
      <InventoryAdjustmentDialog
        open={adjustmentDialogOpen}
        onOpenChange={setAdjustmentDialogOpen}
        selectedInventory={selectedInventory}
        inventories={inventories}
        stations={stations}
        tanks={tanks}
        stationMap={stationMap}
        tankMap={tankMap}
        onSubmit={handleSubmitAdjustment}
        isMutating={isMutating}
      />

      {/* Review Adjustments Sheet */}
      <InventoryAdjustmentRequestsSheet
        open={adjustmentRequestsSheetOpen}
        onOpenChange={setAdjustmentRequestsSheetOpen}
        adjustmentRequests={adjustmentRequests}
        stationMap={stationMap}
        tankMap={tankMap}
        userMap={userMap}
        onApprove={handleApproveAdjustment}
        onReject={handleRejectAdjustment}
        isDealer={isDealer}
        isManager={isManager}
        isMutating={isMutating}
      />
    </div>
  );
}
