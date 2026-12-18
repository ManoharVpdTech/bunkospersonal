import { MetricsSkeleton, TableSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import { useVarianceManagement } from "../hooks/useVarianceManagement";
import { VarianceManagementSummaryCards } from "./VarianceManagementSummaryCards";
import { VarianceManagementTable } from "./VarianceManagementTable";
import { VarianceDetailsSheet } from "./VarianceDetailsSheet";
import { VarianceManagementItem } from "@/types/variance-management";
import { ReconciliationStatus } from "@/types/audit";
import { Button } from "@/components/ui/button";
import { RefreshCw, Filter } from "lucide-react";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function VarianceManagementView() {
  const {
    isManager,
    targetStationId,
    items,
    metrics,
    filters,
    setFilters,
    loading,
    error,
    mutatingId,
    refresh,
    startReview,
    resolveVariance,
    dismissVariance
  } = useVarianceManagement();

  const [selectedItem, setSelectedItem] = React.useState<VarianceManagementItem | null>(null);

  if (!isManager) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Access Denied</AlertTitle>
        <AlertDescription>This view is restricted to Station Managers.</AlertDescription>
      </Alert>
    );
  }

  if (!targetStationId) {
    return (
      <Alert>
        <AlertTitle>No Station Selected</AlertTitle>
        <AlertDescription>Please select a station to view variances.</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-card p-2 rounded-lg border border-border shadow-sm">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="h-4 w-4 text-muted-foreground ml-2" />
          <Select 
            value={filters.status?.[0] || "ALL"} 
            onValueChange={(v) => setFilters(f => ({ ...f, status: v === "ALL" ? undefined : [v as ReconciliationStatus] }))}
          >
            <SelectTrigger className="w-[180px] h-8 text-sm">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="OPEN">Open</SelectItem>
              <SelectItem value="UNDER_REVIEW">Under Review</SelectItem>
              <SelectItem value="RESOLVED">Resolved</SelectItem>
              <SelectItem value="DISMISSED">Dismissed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button variant="ghost" size="sm" onClick={refresh} disabled={loading} className="ml-auto sm:ml-0">
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Error Loading Variances</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {loading && !metrics ? (
          <>
          <MetricsSkeleton count={6} grid="grid-cols-2 lg:grid-cols-6 gap-4" />
          <TableSkeleton />
        </>
        ) : metrics ? (
        <>
          <VarianceManagementSummaryCards metrics={metrics} />
          
          <VarianceManagementTable 
            items={items} 
            onViewItem={(item) => setSelectedItem(item)} 
          />
        </>
      ) : null}

      <VarianceDetailsSheet
        item={selectedItem}
        isOpen={!!selectedItem}
        onOpenChange={(open) => !open && setSelectedItem(null)}
        onStartReview={startReview}
        onResolve={resolveVariance}
        onDismiss={dismissVariance}
        isMutating={!!mutatingId}
      />
    </div>
  );
}
