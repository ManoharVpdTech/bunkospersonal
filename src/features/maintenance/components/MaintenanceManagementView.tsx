"use client";

import { ListSkeleton, TableSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { useMaintenance } from "../hooks/useMaintenance";
import { MaintenanceSummaryCards } from "./MaintenanceSummaryCards";
import { MaintenanceToolbar } from "./MaintenanceToolbar";
import { MaintenanceTable } from "./MaintenanceTable";
import { MaintenanceMobileCardList } from "./MaintenanceMobileCardList";
import { MaintenanceFormDialog } from "./MaintenanceFormDialog";
import { MaintenanceAssignmentDialog } from "./MaintenanceAssignmentDialog";
import { MaintenanceCompletionDialog } from "./MaintenanceCompletionDialog";
import { MaintenanceVerificationDialog } from "./MaintenanceVerificationDialog";
import { MaintenanceDetailsSheet } from "./MaintenanceDetailsSheet";
import { MaintenanceRecord } from "@/types/maintenance";

export function MaintenanceManagementView() {
  const {
    records,
    summary,
    loading,
    stations,
    users,
    filter,
    sortField,
    sortDirection,
    isDealer,
    handleFilter,
    handleSort,
    createRecord,
    assignRecord,
    startWork,
    completeWork,
    verifyWork,
    returnWork,
    closeRecord,
  } = useMaintenance();

  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [selectedDoc, setSelectedDoc] = React.useState<MaintenanceRecord | null>(null);
  
  const [isDetailsOpen, setIsDetailsOpen] = React.useState(false);
  const [isAssignOpen, setIsAssignOpen] = React.useState(false);
  const [isCompleteOpen, setIsCompleteOpen] = React.useState(false);
  const [isVerifyOpen, setIsVerifyOpen] = React.useState(false);

  const handleCreateNew = () => {
    setIsFormOpen(true);
  };

  const handleView = (doc: MaintenanceRecord) => {
    setSelectedDoc(doc);
    setIsDetailsOpen(true);
  };

  const handleAssign = (doc: MaintenanceRecord) => {
    setSelectedDoc(doc);
    setIsAssignOpen(true);
  };

  const handleStart = async (doc: MaintenanceRecord) => {
    if (confirm("Start work on this issue?")) {
      await startWork(doc.id);
    }
  };

  const handleComplete = (doc: MaintenanceRecord) => {
    setSelectedDoc(doc);
    setIsCompleteOpen(true);
  };

  const handleVerifyDialog = (doc: MaintenanceRecord) => {
    setSelectedDoc(doc);
    setIsVerifyOpen(true);
  };

  const handleClose = async (doc: MaintenanceRecord) => {
    if (confirm("Close this maintenance issue permanently?")) {
      await closeRecord(doc.id);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Equipment & Maintenance"
        description={isDealer ? "Monitor and manage organization-wide maintenance activities." : "Report and track station equipment issues."}
        actions={
          <Button onClick={handleCreateNew}>
            <Plus className="h-4 w-4 mr-2" />
            Report Issue
          </Button>
        }
      />

      <MaintenanceSummaryCards summary={summary} loading={loading} />

      <div className="space-y-4">
        <MaintenanceToolbar
          filter={filter}
          onFilterChange={handleFilter}
          stations={stations}
          isDealer={isDealer}
        />

        {/* Desktop View */}
        <div className="hidden md:block">
          {loading && !records.length ? <TableSkeleton /> : (
            <MaintenanceTable
            records={records}
            stations={stations}
            users={users}
            sortField={sortField}
            sortDirection={sortDirection}
            onSort={handleSort}
            onView={handleView}
            onAssign={handleAssign}
            onStart={handleStart}
            onComplete={handleComplete}
            onVerify={handleVerifyDialog}
            onReturn={(d) => handleVerifyDialog(d)} // Same dialog for both
            onClose={handleClose}
            isDealer={isDealer}
          />
        )}
        </div>

        {/* Mobile View */}
        <div className="block md:hidden">
          {loading && !records.length ? (
            <ListSkeleton rows={4} />
          ) : (
            <MaintenanceMobileCardList
              records={records}
              stations={stations}
              users={users}
              onView={handleView}
              onAssign={handleAssign}
              onStart={handleStart}
              onComplete={handleComplete}
              onVerify={handleVerifyDialog}
              onReturn={(d) => handleVerifyDialog(d)}
              onClose={handleClose}
              isDealer={isDealer}
            />
          )}
        </div>
      </div>

      <MaintenanceFormDialog
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        onSubmit={createRecord}
        stations={stations}
        isDealer={isDealer}
      />

      <MaintenanceAssignmentDialog
        open={isAssignOpen}
        onOpenChange={setIsAssignOpen}
        record={selectedDoc}
        users={users}
        onSubmit={async (assignedTo) => {
          if (selectedDoc) await assignRecord(selectedDoc.id, assignedTo);
        }}
      />

      <MaintenanceCompletionDialog
        open={isCompleteOpen}
        onOpenChange={setIsCompleteOpen}
        record={selectedDoc}
        onSubmit={async (notes) => {
          if (selectedDoc) await completeWork(selectedDoc.id, notes);
        }}
      />

      <MaintenanceVerificationDialog
        open={isVerifyOpen}
        onOpenChange={setIsVerifyOpen}
        record={selectedDoc}
        onVerify={async (notes) => {
          if (selectedDoc) await verifyWork(selectedDoc.id, notes);
        }}
        onReturn={async (notes) => {
          if (selectedDoc) await returnWork(selectedDoc.id, notes);
        }}
      />

      <MaintenanceDetailsSheet
        open={isDetailsOpen}
        onOpenChange={setIsDetailsOpen}
        document={selectedDoc}
        stations={stations}
        users={users}
      />
    </div>
  );
}
