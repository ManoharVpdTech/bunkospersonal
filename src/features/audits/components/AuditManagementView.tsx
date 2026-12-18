import { TableSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { useAudits } from "../hooks/useAudits";
import { AuditSummaryCards } from "./AuditSummaryCards";
import { AuditToolbar } from "./AuditToolbar";
import { AuditLogTable } from "./AuditLogTable";
import { AuditLogDetailsSheet } from "./AuditLogDetailsSheet";
import { ReconciliationView } from "./ReconciliationView";
import { AuditLog } from "@/types/audit";

export function AuditManagementView() {
  const {
    auditLogs,
    reconciliations,
    summary,
    loading,
    error,
    auditFilter,
    reconFilter,
    stations,
    users,
    isDealer,
    handleAuditFilter,
    handleReconFilter,
    reviewReconciliation,
    resolveReconciliation,
    dismissReconciliation,
  } = useAudits();

  const [selectedAudit, setSelectedAudit] = React.useState<AuditLog | null>(null);
  const [auditDetailsOpen, setAuditDetailsOpen] = React.useState(false);

  const handleViewAudit = (doc: AuditLog) => {
    setSelectedAudit(doc);
    setAuditDetailsOpen(true);
  };

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error Loading Data</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <AuditSummaryCards summary={summary} loading={loading} />

      <Tabs defaultValue="audit-trail" className="space-y-4">
        <TabsList className="bg-card w-full justify-start h-12 overflow-x-auto overflow-y-hidden">
          <TabsTrigger value="audit-trail" className="text-sm px-6">
            Audit Trail
          </TabsTrigger>
          <TabsTrigger value="reconciliation" className="text-sm px-6">
            Reconciliation
            {summary && summary.openReconciliations > 0 && (
              <span className="ml-2 inline-flex items-center justify-center rounded-full bg-rose-500 px-2 py-0.5 text-xs font-medium text-white">
                {summary.openReconciliations}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="audit-trail" className="space-y-4 outline-none">
          <AuditToolbar
            filter={auditFilter}
            onFilterChange={handleAuditFilter}
            stations={stations}
            isDealer={isDealer}
          />
          
          {loading && !auditLogs.length ? (
          <TableSkeleton />
        ) : (
            <div className="overflow-x-auto">
              <AuditLogTable
                records={auditLogs}
                stations={stations}
                users={users}
                onView={handleViewAudit}
              />
            </div>
          )}
        </TabsContent>

        <TabsContent value="reconciliation" className="outline-none">
          <ReconciliationView
            records={reconciliations}
            stations={stations}
            users={users}
            filter={reconFilter}
            onFilterChange={handleReconFilter}
            isDealer={isDealer}
            loading={loading}
            onReview={reviewReconciliation}
            onResolve={resolveReconciliation}
            onDismiss={dismissReconciliation}
          />
        </TabsContent>
      </Tabs>

      <AuditLogDetailsSheet
        document={selectedAudit}
        stations={stations}
        users={users}
        open={auditDetailsOpen}
        onOpenChange={setAuditDetailsOpen}
      />
    </div>
  );
}
