import * as React from "react";
import { useReports } from "../hooks/useReports";
import { ReportFilterBar } from "./ReportFilterBar";
import { ReportSummaryCards } from "./ReportSummaryCards";
import { ReportTable } from "./ReportTable";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

function escapeCsvCell(val: unknown): string {
  const s = val === null || val === undefined ? "" : String(val);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function ReportsManagementView() {
  const {
    category,
    setCategory,
    filter,
    handleFilter,
    resetFilters,
    dataset,
    loading,
    error,
    stations,
    isDealer,
    refresh,
  } = useReports();

  const handleExportCsv = React.useCallback(() => {
    if (!dataset || dataset.rows.length === 0) return;

    const header = dataset.columns.map((c) => escapeCsvCell(c.label)).join(",");
    const lines = dataset.rows.map((row) =>
      dataset.columns.map((c) => escapeCsvCell(row[c.key])).join(",")
    );
    const csv = [header, ...lines].join("\r\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const dateTag = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `bunkos-${category.toLowerCase()}-report-${dateTag}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [dataset, category]);

  return (
    <div className="space-y-6">
      <ReportFilterBar
        category={category}
        onCategoryChange={setCategory}
        filter={filter}
        onFilterChange={handleFilter}
        stations={stations}
        isDealer={isDealer}
        isLoading={loading}
        canExport={Boolean(dataset && dataset.rows.length > 0)}
        onApply={refresh}
        onReset={resetFilters}
        onExportCsv={handleExportCsv}
      />

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error Loading Report</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {loading || !dataset ? (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-muted/50 animate-pulse rounded-xl" />
            ))}
          </div>
          <div className="h-64 bg-muted/50 animate-pulse rounded-xl mt-4" />
        </div>
      ) : (
        <div className="space-y-6">
          <ReportSummaryCards metrics={dataset.metrics} />
          <ReportTable dataset={dataset} />
        </div>
      )}
    </div>
  );
}
