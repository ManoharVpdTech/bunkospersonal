import { TableSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import { ReconciliationRecord } from "@/types/audit";
import { FuelStation } from "@/types/station";
import { ManagedUser } from "@/types/user";
import { ReconciliationToolbar } from "./ReconciliationToolbar";
import { ReconciliationMobileCardList } from "./ReconciliationMobileCardList";
import { ReconciliationDetailsSheet } from "./ReconciliationDetailsSheet";
import { ReconciliationReviewDialog } from "./ReconciliationReviewDialog";
import { ReconciliationResolutionDialog } from "./ReconciliationResolutionDialog";
import { ReconciliationFilter } from "@/types/audit";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";

interface ReconciliationViewProps {
  records: ReconciliationRecord[];
  stations: FuelStation[];
  users: ManagedUser[];
  filter: ReconciliationFilter;
  onFilterChange: (f: Partial<ReconciliationFilter>) => void;
  isDealer: boolean;
  loading: boolean;
  onReview: (id: string) => Promise<any>;
  onResolve: (id: string, notes: string) => Promise<any>;
  onDismiss: (id: string, notes: string) => Promise<any>;
}

export function ReconciliationView({
  records,
  stations,
  users,
  filter,
  onFilterChange,
  isDealer,
  loading,
  onReview,
  onResolve,
  onDismiss,
}: ReconciliationViewProps) {
  const [selectedDoc, setSelectedDoc] = React.useState<ReconciliationRecord | null>(null);
  const [detailsOpen, setDetailsOpen] = React.useState(false);
  
  const [reviewOpen, setReviewOpen] = React.useState(false);
  const [resolutionOpen, setResolutionOpen] = React.useState(false);
  const [resolutionMode, setResolutionMode] = React.useState<"RESOLVE" | "DISMISS">("RESOLVE");

  const handleView = (doc: ReconciliationRecord) => {
    setSelectedDoc(doc);
    setDetailsOpen(true);
  };

  const handleReviewClick = (doc: ReconciliationRecord) => {
    setSelectedDoc(doc);
    setReviewOpen(true);
  };

  const handleResolveClick = (doc: ReconciliationRecord) => {
    setSelectedDoc(doc);
    setResolutionMode("RESOLVE");
    setResolutionOpen(true);
  };

  const handleDismissClick = (doc: ReconciliationRecord) => {
    setSelectedDoc(doc);
    setResolutionMode("DISMISS");
    setResolutionOpen(true);
  };

  return (
    <div className="space-y-4">
      <ReconciliationToolbar
        filter={filter}
        onFilterChange={onFilterChange}
        stations={stations}
        isDealer={isDealer}
      />
      
      {loading && !records.length ? (
          <TableSkeleton />
        ) : (
        <ReconciliationMobileCardList
          records={records}
          stations={stations}
          users={users}
          onView={handleView}
          onReview={handleReviewClick}
          onResolve={handleResolveClick}
          onDismiss={handleDismissClick}
        />
      )}

      <ReconciliationDetailsSheet
        document={selectedDoc}
        stations={stations}
        users={users}
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
      />
      
      <ReconciliationReviewDialog
        open={reviewOpen}
        onOpenChange={setReviewOpen}
        record={selectedDoc}
        onSubmit={() => selectedDoc ? onReview(selectedDoc.id) : Promise.resolve()}
      />
      
      <ReconciliationResolutionDialog
        open={resolutionOpen}
        onOpenChange={setResolutionOpen}
        record={selectedDoc}
        mode={resolutionMode}
        onSubmit={(notes) => {
          if (!selectedDoc) return Promise.resolve();
          return resolutionMode === "RESOLVE" 
            ? onResolve(selectedDoc.id, notes) 
            : onDismiss(selectedDoc.id, notes);
        }}
      />
    </div>
  );
}
