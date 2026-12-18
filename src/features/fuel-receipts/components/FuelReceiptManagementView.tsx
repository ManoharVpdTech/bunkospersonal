"use client";

import { MetricsSkeleton, TableSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import { Plus, SearchX, AlertCircle, RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { EmptyState } from "@/components/common/EmptyState";
import { FuelReceipt, FuelReceiptFormData, FuelReceiptDiscrepancyData, FuelReceiptVerificationData } from "@/types/fuel-receipt";
import { UserRole } from "@/types/common";
import { useFuelReceipts } from "../hooks/useFuelReceipts";
import { FuelReceiptSummaryCards } from "./FuelReceiptSummaryCards";
import { FuelReceiptToolbar } from "./FuelReceiptToolbar";
import { FuelReceiptTable } from "./FuelReceiptTable";
import { FuelReceiptMobileCardList } from "./FuelReceiptMobileCardList";
import { FuelReceiptDetailsSheet } from "./FuelReceiptDetailsSheet";
import { FuelReceiptFormDialog } from "./FuelReceiptFormDialog";
import { FuelReceiptDiscrepancyDialog } from "./FuelReceiptDiscrepancyDialog";
import { FuelReceiptVerificationDialog } from "./FuelReceiptVerificationDialog";

interface FuelReceiptManagementViewProps {
  forcedRole?: UserRole;
}

export function FuelReceiptManagementView({
  forcedRole,
}: FuelReceiptManagementViewProps = {}) {
  const {
    receipts,
    summary,
    loading,
    error,
    isMutating,
    stations,
    suppliers,
    fuelTypes,
    stationMap,
    tankMap,
    userMap,
    isDealer,
    isManager,
    isAttendant,
    userStationId,
    filter,
    setFilter,
    sortField,
    sortDirection,
    handleSort,
    fetchData,
    createReceipt,
    recordDiscrepancy,
    verifyReceipt,
    getTanksForStation,
  } = useFuelReceipts({ forcedRole });

  // Dialog / Sheet states
  const [selectedReceipt, setSelectedReceipt] = React.useState<FuelReceipt | null>(null);
  const [detailsOpen, setDetailsOpen] = React.useState(false);
  const [formDialogOpen, setFormDialogOpen] = React.useState(false);
  const [discrepancyDialogOpen, setDiscrepancyDialogOpen] = React.useState(false);
  const [verificationDialogOpen, setVerificationDialogOpen] = React.useState(false);

  // Success flash message
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  const handleOpenDetails = (receipt: FuelReceipt) => {
    setSelectedReceipt(receipt);
    setDetailsOpen(true);
  };

  const handleOpenVerification = (receipt: FuelReceipt) => {
    setSelectedReceipt(receipt);
    setVerificationDialogOpen(true);
  };

  const handleOpenDiscrepancy = (receipt: FuelReceipt) => {
    setSelectedReceipt(receipt);
    setDiscrepancyDialogOpen(true);
  };

  const handleCreateReceipt = async (data: FuelReceiptFormData) => {
    await createReceipt(data);
    setSuccessMessage("Fuel receipt recorded successfully.");
    setTimeout(() => setSuccessMessage(null), 4000);
  };

  const handleRecordDiscrepancy = async (
    id: string,
    data: FuelReceiptDiscrepancyData
  ) => {
    await recordDiscrepancy(id, data);
    setSuccessMessage("Discrepancy recorded successfully.");
    setTimeout(() => setSuccessMessage(null), 4000);
  };

  const handleVerify = async (
    id: string,
    data: FuelReceiptVerificationData
  ) => {
    await verifyReceipt(id, data);
    const msg =
      data.action === "verify"
        ? "Delivery verified successfully."
        : "Delivery returned for correction.";
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 4000);
  };

  // Page titles per role
  const pageTitle = isAttendant ? "Recent Deliveries" : "Fuel Receipts";
  const pageDescription = isDealer
    ? "Monitor tanker deliveries and fuel receipts across all stations."
    : isManager
    ? "Record, verify, and manage tanker deliveries for your station."
    : "View recent fuel deliveries to the station.";

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title={pageTitle}
          description={pageDescription}
        />

        {/* Primary Action (Manager only) */}
        {isManager && (
          <Button
            onClick={() => setFormDialogOpen(true)}
            className="shrink-0"
          >
            <Plus className="h-4 w-4 mr-2" />
            Record Fuel Receipt
          </Button>
        )}
      </div>

      {/* Success Message */}
      {successMessage && (
        <Alert className="bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800">
          <AlertTitle className="text-emerald-700 dark:text-emerald-300">
            Success
          </AlertTitle>
          <AlertDescription className="text-emerald-600 dark:text-emerald-400">
            {successMessage}
          </AlertDescription>
        </Alert>
      )}

      {/* Error State */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription className="flex items-center gap-2">
            {error}
            <Button variant="outline" size="sm" onClick={fetchData}>
              <RefreshCw className="h-3.5 w-3.5 mr-1" />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Loading State */}
      {loading && !receipts.length ? (
          <>
          <MetricsSkeleton count={5} grid="grid-cols-2 lg:grid-cols-5 gap-4" />
          <TableSkeleton columns={8} />
        </>
        ) : (
        <>
          {/* Summary Cards */}
          <FuelReceiptSummaryCards summary={summary} />

          {/* Toolbar */}
          {!isAttendant && (
            <FuelReceiptToolbar
              filter={filter}
              onFilterChange={setFilter}
              stations={stations}
              suppliers={suppliers}
              fuelTypes={fuelTypes}
              isDealer={isDealer}
            />
          )}

          {/* Table / Cards */}
          {receipts.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No fuel receipts found"
              description={
                filter.search || filter.status !== "ALL" || filter.supplierId !== "ALL"
                  ? "Try adjusting your filters or search terms."
                  : "No deliveries have been recorded yet."
              }
            />
          ) : (
            <>
              <FuelReceiptTable
                receipts={receipts}
                stationMap={stationMap}
                tankMap={tankMap}
                sortField={sortField}
                sortDirection={sortDirection}
                onSort={handleSort}
                onViewDetails={handleOpenDetails}
                onVerify={isManager ? handleOpenVerification : undefined}
                onRecordDiscrepancy={isManager ? handleOpenDiscrepancy : undefined}
                isDealer={isDealer}
                isManager={isManager}
              />
              <FuelReceiptMobileCardList
                receipts={receipts}
                stationMap={stationMap}
                tankMap={tankMap}
                onViewDetails={handleOpenDetails}
                onVerify={isManager ? handleOpenVerification : undefined}
                isDealer={isDealer}
                isManager={isManager}
              />
            </>
          )}
        </>
      )}

      {/* Details Sheet */}
      <FuelReceiptDetailsSheet
        receipt={selectedReceipt}
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        stationMap={stationMap}
        tankMap={tankMap}
        userMap={userMap}
      />

      {/* Form Dialog (Manager) */}
      {isManager && (
        <FuelReceiptFormDialog
          open={formDialogOpen}
          onOpenChange={setFormDialogOpen}
          onSubmit={handleCreateReceipt}
          stations={stations}
          suppliers={suppliers}
          getTanksForStation={getTanksForStation}
          defaultStationId={userStationId}
          isMutating={isMutating}
        />
      )}

      {/* Discrepancy Dialog (Manager) */}
      {isManager && (
        <FuelReceiptDiscrepancyDialog
          receipt={selectedReceipt}
          open={discrepancyDialogOpen}
          onOpenChange={setDiscrepancyDialogOpen}
          onSubmit={handleRecordDiscrepancy}
          isMutating={isMutating}
        />
      )}

      {/* Verification Dialog (Manager) */}
      {isManager && (
        <FuelReceiptVerificationDialog
          receipt={selectedReceipt}
          open={verificationDialogOpen}
          onOpenChange={setVerificationDialogOpen}
          onSubmit={handleVerify}
          stationMap={stationMap}
          tankMap={tankMap}
          isMutating={isMutating}
        />
      )}
    </div>
  );
}
