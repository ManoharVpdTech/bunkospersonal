"use client";

import { ListSkeleton, TableSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { useCompliance } from "../hooks/useCompliance";
import { ComplianceSummaryCards } from "./ComplianceSummaryCards";
import { ComplianceToolbar } from "./ComplianceToolbar";
import { ComplianceDocumentTable } from "./ComplianceDocumentTable";
import { ComplianceDocumentMobileCardList } from "./ComplianceDocumentMobileCardList";
import { ComplianceDocumentFormDialog } from "./ComplianceDocumentFormDialog";
import { ComplianceDocumentDetailsSheet } from "./ComplianceDocumentDetailsSheet";
import { ComplianceDocument, ComplianceDocumentFormData } from "@/types/compliance";

export function ComplianceManagementView() {
  const {
    loading,
    documents,
    summary,
    stations,
    filter,
    sortField,
    sortDirection,
    isDealer,
    handleFilter,
    handleSort,
    createDocument,
    updateDocument,
    archiveDocument,
    getDocumentVersions,
  } = useCompliance();

  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [editingDoc, setEditingDoc] = React.useState<ComplianceDocument | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = React.useState(false);
  const [selectedDoc, setSelectedDoc] = React.useState<ComplianceDocument | null>(null);
  const [detailsTab, setDetailsTab] = React.useState<"details" | "history">("details");

  const handleCreateNew = () => {
    setEditingDoc(null);
    setIsFormOpen(true);
  };

  const handleEdit = (doc: ComplianceDocument) => {
    setEditingDoc(doc);
    setIsFormOpen(true);
    if (isDetailsOpen) setIsDetailsOpen(false); // Close details if open when editing
  };

  const handleView = (doc: ComplianceDocument) => {
    setSelectedDoc(doc);
    setDetailsTab("details");
    setIsDetailsOpen(true);
  };

  const handleHistory = (doc: ComplianceDocument) => {
    setSelectedDoc(doc);
    setDetailsTab("history");
    setIsDetailsOpen(true);
  };

  const handleArchive = async (id: string) => {
    await archiveDocument(id);
    if (selectedDoc?.id === id) {
      setSelectedDoc(prev => prev ? { ...prev, status: "ARCHIVED" } : null);
    }
  };

  const handleFormSubmit = async (data: ComplianceDocumentFormData, isRenewal: boolean) => {
    if (editingDoc) {
      await updateDocument(editingDoc.id, data, isRenewal);
      // We don't technically get the new doc from the hook mutation in this pattern easily without changing hook, 
      // but if the UI refetches, `documents` updates. 
      // We can rely on the hook's optimistic or refetched update.
      if (selectedDoc?.id === editingDoc.id && !isRenewal) {
        setSelectedDoc(prev => prev ? { ...prev, ...data } : null);
      } else if (isRenewal) {
        setIsDetailsOpen(false); // Close details since the old version is now archived.
      }
    } else {
      await createDocument(data);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Compliance & Documents"
        description={isDealer ? "Manage regulatory and operational documents across your organization." : "Manage station compliance and safety documents."}
        actions={
          <Button onClick={handleCreateNew}>
            <Plus className="h-4 w-4 mr-2" />
            Add Document
          </Button>
        }
      />

      <ComplianceSummaryCards summary={summary} loading={loading} />

      <div className="space-y-4">
        <ComplianceToolbar
          filter={filter}
          onFilterChange={handleFilter}
          stations={stations}
          isDealer={isDealer}
        />

        {/* Desktop View */}
        <div className="hidden md:block">
          {loading && !documents.length ? <TableSkeleton /> : (
            <ComplianceDocumentTable
            documents={documents}
            stations={stations}
            sortField={sortField}
            sortDirection={sortDirection}
            onSort={handleSort}
            onView={handleView}
            onEdit={handleEdit}
            onHistory={handleHistory}
            onArchive={handleArchive}
          />
        )}
        </div>

        {/* Mobile View */}
        <div className="block md:hidden">
          {loading && !documents.length ? (
            <ListSkeleton rows={4} />
          ) : (
            <ComplianceDocumentMobileCardList
              documents={documents}
              stations={stations}
              onView={handleView}
              onEdit={handleEdit}
              onHistory={handleHistory}
            />
          )}
        </div>
      </div>

      <ComplianceDocumentFormDialog
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        onSubmit={handleFormSubmit}
        isMutating={false}
        document={editingDoc}
        stations={stations}
        isDealer={isDealer}
      />

      <ComplianceDocumentDetailsSheet
        open={isDetailsOpen}
        onOpenChange={setIsDetailsOpen}
        document={selectedDoc}
        stations={stations}
        onEdit={handleEdit}
        onArchive={handleArchive}
        getVersions={getDocumentVersions}
        defaultTab={detailsTab}
      />
    </div>
  );
}
