"use client";

import { MetricsSkeleton, TableSkeleton, ListSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  Eye,
  Users,
} from "lucide-react";
import { useShell } from "@/components/layout/ShellContext";
import {
  CompiledWorkReport,
  GeneratedReportHistoryItem,
  ReportPeriodType,
} from "@/types/daily-work-reports";
import {
  compileWorkReport,
  formatDisplayDate,
  formatLocalDateISO,
  getInclusiveDayCount,
  getMonthDateRange,
  getSuggestedRangeForType,
} from "../services/dailyWorkReportService";
import {
  downloadWorkReportPdf,
  generatePdfBlobUrl,
  triggerBlobDownload,
} from "../services/pdfReportGenerator";
import { printWorkReportDocument } from "../services/printWorkReport";
import { ReportPeriodSelector } from "./ReportPeriodSelector";
import { DailyWorkSummaryCards } from "./DailyWorkSummaryCards";
import { DailyActivityReportSection } from "./DailyActivityReportSection";
import { ShiftWiseReportSection } from "./ShiftWiseReportSection";
import { EmployeeActivitySection } from "./EmployeeActivitySection";
import { ReportHistorySection } from "./ReportHistorySection";
import { ReportPreviewDialog } from "./ReportPreviewDialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function DailyWorkReportsView() {
  const { currentStation, user, isStationLoading } = useShell();

  const todayISO = React.useMemo(() => formatLocalDateISO(new Date()), []);
  const initialDateParts = React.useMemo(() => {
    const now = new Date();
    return { month: now.getMonth() + 1, year: now.getFullYear() };
  }, []);

  const [reportType, setReportType] = React.useState<ReportPeriodType>("ONE_DAY");
  const [fromDate, setFromDate] = React.useState<string>(todayISO);
  const [toDate, setToDate] = React.useState<string>(todayISO);
  const [selectedMonth, setSelectedMonth] = React.useState<number>(
    initialDateParts.month
  );
  const [selectedYear, setSelectedYear] = React.useState<number>(
    initialDateParts.year
  );

  // Selected-Date Filter ("CONSOLIDATED" or YYYY-MM-DD)
  const [selectedDateFilter, setSelectedDateFilter] =
    React.useState<string>(todayISO);

  // Report History (strictly manual — starts empty)
  const [reportHistory, setReportHistory] = React.useState<
    GeneratedReportHistoryItem[]
  >([]);
  const [lastGeneratedNotice, setLastGeneratedNotice] =
    React.useState<GeneratedReportHistoryItem | null>(null);
  const [isGenerating, setIsGenerating] = React.useState(false);

  // Preview Modal state
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [previewData, setPreviewData] = React.useState<{
    report: CompiledWorkReport;
    blobUrl: string | null;
    reportId?: string;
    generatedBy?: string;
  } | null>(null);

  const blobUrlsRef = React.useRef<string[]>([]);
  React.useEffect(() => {
    const urls = blobUrlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  // Validate dates
  const dateError = React.useMemo(() => {
    if (!fromDate || !toDate) {
      return "Please select both From Date and To Date.";
    }
    if (toDate < fromDate) {
      return "End date (To Date) cannot be earlier than start date (From Date).";
    }
    const count = getInclusiveDayCount(fromDate, toDate);
    if (count > 366) {
      return "Selected custom range exceeds 366 days. Please select a narrower range.";
    }
    return null;
  }, [fromDate, toDate]);

  const totalDays = React.useMemo(() => {
    if (dateError) return 0;
    return getInclusiveDayCount(fromDate, toDate);
  }, [fromDate, toDate, dateError]);

  const managerName =
    user?.fullName && user.fullName !== "Guest User"
      ? user.fullName
      : undefined;

  // Compile deterministic mock report whenever valid period or station changes
  const compiledReport = React.useMemo<CompiledWorkReport | null>(() => {
    if (dateError) return null;
    return compileWorkReport({
      station: currentStation,
      reportType,
      fromDate,
      toDate,
      managerName,
    });
  }, [currentStation, reportType, fromDate, toDate, dateError, managerName]);

  // Keep selectedDateFilter derived cleanly for the active reporting period
  const availableDates = React.useMemo(() => {
    if (!compiledReport) return [];
    return compiledReport.dayRecords.map((d) => d.date);
  }, [compiledReport]);

  const effectiveSelectedDateFilter = React.useMemo(() => {
    if (availableDates.length === 1) return availableDates[0];
    if (
      selectedDateFilter === "CONSOLIDATED" ||
      availableDates.includes(selectedDateFilter)
    ) {
      return selectedDateFilter;
    }
    return "CONSOLIDATED";
  }, [availableDates, selectedDateFilter]);

  // Resolve active view slice based on Selected-Date Filter
  const activeViewSlice = React.useMemo(() => {
    if (!compiledReport) return null;

    if (
      effectiveSelectedDateFilter !== "CONSOLIDATED" &&
      compiledReport.dayRecords.length > 0
    ) {
      const matchedDay =
        compiledReport.dayRecords.find(
          (d) => d.date === effectiveSelectedDateFilter
        ) || compiledReport.dayRecords[0];

      return {
        scopeLabel: formatDisplayDate(matchedDay.date),
        fuelSales: matchedDay.fuelSales,
        fuelStock: matchedDay.fuelStock,
        lubricantSales: matchedDay.lubricantSales,
        totalLubricantQty: matchedDay.totalLubricantQty,
        paymentSummary: matchedDay.paymentSummary,
        expenses: matchedDay.expenses,
        financialSummary: matchedDay.financialSummary,
        shifts: matchedDay.shifts,
        employees: matchedDay.employees,
        showDailyBreakdown: false,
      };
    }

    const periodLabel =
      compiledReport.bunkInfo.fromDate === compiledReport.bunkInfo.toDate
        ? formatDisplayDate(compiledReport.bunkInfo.fromDate)
        : `${formatDisplayDate(compiledReport.bunkInfo.fromDate)} – ${formatDisplayDate(compiledReport.bunkInfo.toDate)}`;

    return {
      scopeLabel: periodLabel,
      fuelSales: compiledReport.consolidatedFuelSales,
      fuelStock: compiledReport.consolidatedFuelStock,
      lubricantSales: compiledReport.consolidatedLubricantSales,
      totalLubricantQty: compiledReport.totalLubricantQty,
      paymentSummary: compiledReport.consolidatedPaymentSummary,
      expenses: compiledReport.consolidatedExpenses,
      financialSummary: compiledReport.consolidatedFinancialSummary,
      shifts: compiledReport.shiftSummary,
      employees: compiledReport.employeeActivity,
      showDailyBreakdown: compiledReport.isMultiDay,
    };
  }, [compiledReport, effectiveSelectedDateFilter]);

  // Handlers for Report Type & Date changes
  const handleReportTypeChange = (nextType: ReportPeriodType) => {
    setReportType(nextType);
    const anchor = toDate || todayISO;
    if (nextType === "MONTHLY") {
      const range = getMonthDateRange(selectedYear, selectedMonth);
      setFromDate(range.fromDate);
      setToDate(range.toDate);
      setSelectedDateFilter("CONSOLIDATED");
      return;
    }

    const suggested = getSuggestedRangeForType(
      nextType,
      anchor,
      selectedMonth,
      selectedYear
    );
    setFromDate(suggested.fromDate);
    setToDate(suggested.toDate);
    setSelectedDateFilter(
      nextType === "ONE_DAY" ? suggested.fromDate : "CONSOLIDATED"
    );
  };

  const handleMonthYearChange = (month: number, year: number) => {
    setSelectedMonth(month);
    setSelectedYear(year);
    const range = getMonthDateRange(year, month);
    setFromDate(range.fromDate);
    setToDate(range.toDate);
    setSelectedDateFilter("CONSOLIDATED");
  };

  const handleSnapPreset = () => {
    const anchor = toDate >= fromDate ? toDate : todayISO;
    const suggested = getSuggestedRangeForType(
      reportType,
      anchor,
      selectedMonth,
      selectedYear
    );
    setFromDate(suggested.fromDate);
    setToDate(suggested.toDate);
  };

  // PDF & Print Actions
  const handlePreviewCurrent = () => {
    if (!compiledReport || dateError) return;
    const blobUrl = generatePdfBlobUrl(
      compiledReport,
      undefined,
      compiledReport.bunkInfo.managerName
    );
    blobUrlsRef.current.push(blobUrl);
    setPreviewData({
      report: compiledReport,
      blobUrl,
      generatedBy: compiledReport.bunkInfo.managerName,
    });
    setPreviewOpen(true);
  };

  const handleGeneratePdfReport = () => {
    if (!compiledReport || dateError) return;
    setIsGenerating(true);

    try {
      const seq = String(reportHistory.length + 1).padStart(3, "0");
      const dateStamp = formatLocalDateISO(new Date()).replace(/-/g, "");
      const reportId = `RPT-${dateStamp}-${seq}`;
      const generatedBy = compiledReport.bunkInfo.managerName;

      const blobUrl = generatePdfBlobUrl(compiledReport, reportId, generatedBy);
      blobUrlsRef.current.push(blobUrl);

      const newEntry: GeneratedReportHistoryItem = {
        reportId,
        reportType: compiledReport.bunkInfo.reportType,
        reportTypeLabel: compiledReport.bunkInfo.reportTypeLabel,
        fromDate: compiledReport.bunkInfo.fromDate,
        toDate: compiledReport.bunkInfo.toDate,
        totalDays: compiledReport.bunkInfo.totalDays,
        bunkId: compiledReport.bunkInfo.bunkId,
        bunkCode: compiledReport.bunkInfo.bunkCode,
        bunkName: compiledReport.bunkInfo.bunkName,
        generatedDate: new Date().toISOString(),
        generatedBy,
        totalRevenue: compiledReport.consolidatedFinancialSummary.totalRevenue,
        netSummary: compiledReport.consolidatedFinancialSummary.netSummary,
        compiledReport,
        pdfBlobUrl: blobUrl,
      };

      setReportHistory((prev) => [newEntry, ...prev]);
      setLastGeneratedNotice(newEntry);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadCurrent = () => {
    if (!compiledReport || dateError) return;
    downloadWorkReportPdf(
      compiledReport,
      undefined,
      compiledReport.bunkInfo.managerName
    );
  };

  const handlePrintCurrent = () => {
    if (!compiledReport || dateError) return;
    printWorkReportDocument(
      compiledReport,
      undefined,
      compiledReport.bunkInfo.managerName
    );
  };

  const handleViewHistoryItem = (item: GeneratedReportHistoryItem) => {
    setPreviewData({
      report: item.compiledReport,
      blobUrl: item.pdfBlobUrl,
      reportId: item.reportId,
      generatedBy: item.generatedBy,
    });
    setPreviewOpen(true);
  };

  const handleDownloadHistoryItem = (item: GeneratedReportHistoryItem) => {
    const fileName = `BunkOS_${item.reportId}_${item.bunkCode}_${item.fromDate}_to_${item.toDate}.pdf`;
    triggerBlobDownload(item.pdfBlobUrl, fileName);
  };

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Daily Work Reports
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Review bunk operations, shift reconciliation, employee activity, and manually generate PDF reports for any reporting period.
          </p>
        </div>
      </div>

      {/* Period & PDF Generation Controls */}
      {isStationLoading ? (
        <ListSkeleton form rows={2} />
      ) : (
        <ReportPeriodSelector
          station={currentStation}
          reportType={reportType}
          onReportTypeChange={handleReportTypeChange}
          fromDate={fromDate}
          toDate={toDate}
          onFromDateChange={setFromDate}
          onToDateChange={setToDate}
          selectedMonth={selectedMonth}
          selectedYear={selectedYear}
          onMonthYearChange={handleMonthYearChange}
          onSnapPreset={handleSnapPreset}
          totalDays={totalDays}
          dateError={dateError}
          onPreview={handlePreviewCurrent}
          onGeneratePdf={handleGeneratePdfReport}
          onDownloadPdf={handleDownloadCurrent}
          onPrint={handlePrintCurrent}
          isGenerating={isGenerating}
        />
      )}

      {/* Manual Generation Confirmation Banner */}
      {lastGeneratedNotice && (
        <Alert className="border-emerald-300 bg-emerald-50/70 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 w-full">
            <div>
              <AlertTitle className="text-xs font-semibold">
                PDF Report Generated — {lastGeneratedNotice.reportId}
              </AlertTitle>
              <AlertDescription className="text-xs opacity-90">
                {lastGeneratedNotice.reportTypeLabel} for{" "}
                {lastGeneratedNotice.bunkName} (
                {formatDisplayDate(lastGeneratedNotice.fromDate)} to{" "}
                {formatDisplayDate(lastGeneratedNotice.toDate)}) saved to Report
                History.
              </AlertDescription>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleViewHistoryItem(lastGeneratedNotice)}
                className="h-7 px-2.5 text-xs gap-1 bg-background"
              >
                <Eye className="h-3 w-3" />
                View PDF
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => handleDownloadHistoryItem(lastGeneratedNotice)}
                className="h-7 px-2.5 text-xs gap-1"
              >
                <Download className="h-3 w-3" />
                Download PDF
              </Button>
            </div>
          </div>
        </Alert>
      )}

      {/* Summary Cards & Operational Sections */}
      {isStationLoading ? (
        <><MetricsSkeleton /><TableSkeleton /></>
      ) : compiledReport && activeViewSlice && (
        <>
          <DailyWorkSummaryCards
            fuelSales={activeViewSlice.fuelSales}
            lubricantQty={activeViewSlice.totalLubricantQty}
            financialSummary={activeViewSlice.financialSummary}
            availableDates={availableDates}
            selectedDateFilter={effectiveSelectedDateFilter}
            onSelectedDateFilterChange={setSelectedDateFilter}
            totalDays={compiledReport.bunkInfo.totalDays}
          />

          <Tabs defaultValue="daily-activity" className="space-y-4">
            <TabsList className="w-full sm:w-auto flex flex-wrap h-auto gap-1 p-1">
              <TabsTrigger
                value="daily-activity"
                className="gap-1.5 text-xs py-1.5 px-3"
              >
                <ClipboardList className="h-3.5 w-3.5" />
                Daily Activity Report
              </TabsTrigger>
              <TabsTrigger
                value="shift-wise"
                className="gap-1.5 text-xs py-1.5 px-3"
              >
                <Clock className="h-3.5 w-3.5" />
                Shift-Wise Reports
              </TabsTrigger>
              <TabsTrigger
                value="employee-activity"
                className="gap-1.5 text-xs py-1.5 px-3"
              >
                <Users className="h-3.5 w-3.5" />
                Employee Activity
              </TabsTrigger>
            </TabsList>

            <TabsContent value="daily-activity" className="mt-0">
              <DailyActivityReportSection
                bunkInfo={compiledReport.bunkInfo}
                activeDateLabel={activeViewSlice.scopeLabel}
                fuelSales={activeViewSlice.fuelSales}
                fuelStock={activeViewSlice.fuelStock}
                lubricantSales={activeViewSlice.lubricantSales}
                totalLubricantQty={activeViewSlice.totalLubricantQty}
                paymentSummary={activeViewSlice.paymentSummary}
                expenses={activeViewSlice.expenses}
                financialSummary={activeViewSlice.financialSummary}
                dailyBreakdown={compiledReport.dailyBreakdown}
                showDailyBreakdown={activeViewSlice.showDailyBreakdown}
              />
            </TabsContent>

            <TabsContent value="shift-wise" className="mt-0">
              <ShiftWiseReportSection
                shifts={activeViewSlice.shifts}
                scopeLabel={activeViewSlice.scopeLabel}
              />
            </TabsContent>

            <TabsContent value="employee-activity" className="mt-0">
              <EmployeeActivitySection
                employees={activeViewSlice.employees}
                bunkName={compiledReport.bunkInfo.bunkName}
                scopeLabel={activeViewSlice.scopeLabel}
              />
            </TabsContent>
          </Tabs>
        </>
      )}

      {/* Report History Section */}
      <ReportHistorySection
        history={reportHistory}
        onViewPdf={handleViewHistoryItem}
        onDownloadPdf={handleDownloadHistoryItem}
      />

      {/* Preview Dialog */}
      <ReportPreviewDialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        report={previewData?.report || null}
        pdfBlobUrl={previewData?.blobUrl || null}
        reportId={previewData?.reportId}
        generatedBy={previewData?.generatedBy}
        onDownloadPdf={() => {
          if (!previewData) return;
          if (previewData.reportId && previewData.blobUrl) {
            const b = previewData.report.bunkInfo;
            triggerBlobDownload(
              previewData.blobUrl,
              `BunkOS_${previewData.reportId}_${b.bunkCode}_${b.fromDate}_to_${b.toDate}.pdf`
            );
          } else {
            downloadWorkReportPdf(
              previewData.report,
              previewData.reportId,
              previewData.generatedBy
            );
          }
        }}
        onPrint={() => {
          if (!previewData) return;
          printWorkReportDocument(
            previewData.report,
            previewData.reportId,
            previewData.generatedBy
          );
        }}
      />
    </div>
  );
}
