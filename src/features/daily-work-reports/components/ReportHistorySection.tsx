"use client";

import * as React from "react";
import { History, Search, Eye, Download, X, FileText } from "lucide-react";
import { GeneratedReportHistoryItem } from "@/types/daily-work-reports";
import { formatDisplayDate } from "../services/dailyWorkReportService";
import { formatCurrency } from "@/lib/utils";
import { EmptyState } from "@/components/common/EmptyState";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface ReportHistorySectionProps {
  history: GeneratedReportHistoryItem[];
  onViewPdf: (item: GeneratedReportHistoryItem) => void;
  onDownloadPdf: (item: GeneratedReportHistoryItem) => void;
}

export function ReportHistorySection({
  history,
  onViewPdf,
  onDownloadPdf,
}: ReportHistorySectionProps) {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [dateFilter, setDateFilter] = React.useState("");

  const filtered = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return history.filter((item) => {
      const matchesQuery =
        !q ||
        item.reportId.toLowerCase().includes(q) ||
        item.reportTypeLabel.toLowerCase().includes(q) ||
        item.bunkName.toLowerCase().includes(q) ||
        item.generatedBy.toLowerCase().includes(q);

      const matchesDate =
        !dateFilter ||
        item.generatedDate.slice(0, 10) === dateFilter ||
        (dateFilter >= item.fromDate && dateFilter <= item.toDate);

      return matchesQuery && matchesDate;
    });
  }, [history, searchQuery, dateFilter]);

  return (
    <Card className="border-border bg-card">
      <CardHeader className="pb-3 border-b border-border/60">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <History className="h-4 w-4 text-primary" />
              Report History
              {history.length > 0 && (
                <Badge variant="secondary" size="sm" className="font-mono">
                  {history.length}
                </Badge>
              )}
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Manually generated PDF reports are archived here for quick viewing and download. Reports are never generated automatically.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-2.5" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID, bunk, type..."
                className="h-8 pl-8 text-xs w-[190px] bg-background"
              />
            </div>

            <Input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter report history by date"
              className="h-8 text-xs w-[145px] bg-background"
            />

            {(searchQuery || dateFilter) && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setDateFilter("");
                }}
                className="h-8 px-2 text-xs gap-1 text-muted-foreground"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        {history.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No Generated Reports Yet"
            description="Select your desired report period above and click 'Generate PDF Report' to compile and save a report to Report History."
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No Matching Reports"
            description="No generated reports match your current search or date filter."
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Report ID</TableHead>
                    <TableHead>Report Type</TableHead>
                    <TableHead>From Date</TableHead>
                    <TableHead>To Date</TableHead>
                    <TableHead>Bunk Name</TableHead>
                    <TableHead>Generated Date</TableHead>
                    <TableHead>Generated By</TableHead>
                    <TableHead className="text-right">Net Summary</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((item) => (
                    <TableRow key={item.reportId}>
                      <TableCell className="font-mono text-xs font-semibold text-primary whitespace-nowrap">
                        {item.reportId}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" size="sm">
                          {item.reportTypeLabel}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs whitespace-nowrap">
                        {formatDisplayDate(item.fromDate)}
                      </TableCell>
                      <TableCell className="font-mono text-xs whitespace-nowrap">
                        {formatDisplayDate(item.toDate)}
                      </TableCell>
                      <TableCell className="text-xs font-medium">
                        <div>{item.bunkName}</div>
                        <div className="text-xs font-mono text-muted-foreground">
                          {item.bunkCode}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {new Date(item.generatedDate).toLocaleString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </TableCell>
                      <TableCell className="text-xs font-medium">
                        {item.generatedBy}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        {formatCurrency(item.netSummary)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => onViewPdf(item)}
                            className="h-7 px-2.5 text-xs gap-1"
                          >
                            <Eye className="h-3 w-3" />
                            View PDF
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => onDownloadPdf(item)}
                            className="h-7 px-2.5 text-xs gap-1"
                          >
                            <Download className="h-3 w-3" />
                            Download PDF
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Card List */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {filtered.map((item) => (
                <div
                  key={item.reportId}
                  className="rounded-lg border border-border p-3.5 space-y-2.5 bg-background"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono text-xs font-semibold text-primary">
                        {item.reportId}
                      </div>
                      <div className="text-xs font-semibold mt-0.5">
                        {item.bunkName}
                      </div>
                    </div>
                    <Badge variant="outline" size="sm">
                      {item.reportTypeLabel}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                    <div>
                      Period:{" "}
                      <span className="font-mono text-foreground">
                        {formatDisplayDate(item.fromDate)} –{" "}
                        {formatDisplayDate(item.toDate)}
                      </span>
                    </div>
                    <div>
                      By:{" "}
                      <span className="text-foreground font-medium">
                        {item.generatedBy}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-border/50">
                    <span className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      Net: {formatCurrency(item.netSummary)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onViewPdf(item)}
                        className="h-7 px-2 text-xs gap-1"
                      >
                        <Eye className="h-3 w-3" />
                        View
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => onDownloadPdf(item)}
                        className="h-7 px-2 text-xs gap-1"
                      >
                        <Download className="h-3 w-3" />
                        PDF
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
