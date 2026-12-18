import { MetricsSkeleton, ListSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import { useDailyOperations } from "../hooks/useDailyOperations";
import { DailyOperationsSummaryCards } from "./DailyOperationsSummaryCards";
import { OperationalTaskList } from "./OperationalTaskList";
import { OperationalActivityList } from "./OperationalActivityList";
import { Button } from "@/components/ui/button";
import { RefreshCw, ChevronLeft, ChevronRight, Calendar } from "lucide-react";
import { format } from "date-fns";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";

export function DailyOperationsView() {
  const {
    isManager,
    targetStationId,
    selectedDate,
    summary,
    tasks,
    activities,
    loading,
    error,
    refresh,
    changeDate
  } = useDailyOperations();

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
        <AlertDescription>Please select a station to view daily operations.</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Date Controls & Refresh */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-card p-2 rounded-lg border border-border shadow-sm">
        <div className="flex items-center gap-2 px-2">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">Operational Date:</span>
        </div>
        
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => changeDate(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="w-32 text-center text-sm font-semibold">
            {format(selectedDate, "dd MMM yyyy")}
          </div>
          <Button variant="outline" size="sm" onClick={() => changeDate(1)} disabled={selectedDate >= new Date(new Date().setHours(0,0,0,0))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <Button variant="ghost" size="sm" onClick={refresh} disabled={loading} className="ml-auto sm:ml-0">
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Error Loading Operations</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {loading && !summary ? (
          <>
          <MetricsSkeleton />
          <div className="grid gap-6 lg:grid-cols-2"><ListSkeleton /><ListSkeleton /></div>
        </>
        ) : summary ? (
        <>
          <DailyOperationsSummaryCards summary={summary} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="flex flex-col h-[500px]">
              <OperationalTaskList tasks={tasks} />
            </div>
            <div className="flex flex-col h-[500px]">
              <OperationalActivityList activities={activities} />
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
