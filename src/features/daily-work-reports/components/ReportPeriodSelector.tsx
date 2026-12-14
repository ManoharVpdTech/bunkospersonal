"use client";

import * as React from "react";
import {
  CalendarDays,
  CalendarRange,
  Download,
  Eye,
  FileCheck2,
  Printer,
  AlertCircle,
  RotateCcw,
  Building2,
} from "lucide-react";
import { ReportPeriodType } from "@/types/daily-work-reports";
import { FuelStationSummary } from "@/types/station";
import { REPORT_PERIOD_OPTIONS } from "@/mocks/daily-work-reports/dailyWorkReportsMockData";
import {
  formatDisplayDate,
  getDaysInMonth,
} from "../services/dailyWorkReportService";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const MONTHS = [
  { value: 1, label: "January" },
  { value: 2, label: "February" },
  { value: 3, label: "March" },
  { value: 4, label: "April" },
  { value: 5, label: "May" },
  { value: 6, label: "June" },
  { value: 7, label: "July" },
  { value: 8, label: "August" },
  { value: 9, label: "September" },
  { value: 10, label: "October" },
  { value: 11, label: "November" },
  { value: 12, label: "December" },
];

const YEARS = [2024, 2025, 2026, 2027];

interface ReportPeriodSelectorProps {
  station: FuelStationSummary | null;
  reportType: ReportPeriodType;
  onReportTypeChange: (type: ReportPeriodType) => void;
  fromDate: string;
  toDate: string;
  onFromDateChange: (val: string) => void;
  onToDateChange: (val: string) => void;
  selectedMonth: number;
  selectedYear: number;
  onMonthYearChange: (month: number, year: number) => void;
  onSnapPreset: () => void;
  totalDays: number;
  dateError: string | null;
  onPreview: () => void;
  onGeneratePdf: () => void;
  onDownloadPdf: () => void;
  onPrint: () => void;
  isGenerating?: boolean;
}

export function ReportPeriodSelector({
  station,
  reportType,
  onReportTypeChange,
  fromDate,
  toDate,
  onFromDateChange,
  onToDateChange,
  selectedMonth,
  selectedYear,
  onMonthYearChange,
  onSnapPreset,
  totalDays,
  dateError,
  onPreview,
  onGeneratePdf,
  onDownloadPdf,
  onPrint,
  isGenerating = false,
}: ReportPeriodSelectorProps) {
  const activeOption =
    REPORT_PERIOD_OPTIONS.find((o) => o.value === reportType) ||
    REPORT_PERIOD_OPTIONS[0];

  const isMultiPreset =
    reportType === "THREE_DAY" ||
    reportType === "SEVEN_DAY" ||
    reportType === "FIFTEEN_DAY";

  const expectedPresetDays = activeOption.defaultDays;
  const presetMismatch =
    isMultiPreset && expectedPresetDays && totalDays > 0 && totalDays !== expectedPresetDays;

  const daysInSelectedMonth = getDaysInMonth(selectedYear, selectedMonth);

  return (
    <Card className="border-border bg-card">
      <CardHeader className="pb-4 border-b border-border/60">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <CalendarRange className="h-4 w-4 text-primary" />
              <CardTitle className="text-base font-semibold">
                Report Period &amp; PDF Generation Controls
              </CardTitle>
            </div>
            <CardDescription className="text-xs mt-1">
              Select a reporting period, review operational metrics below, and manually generate, preview, download, or print your PDF report.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onPreview}
              disabled={Boolean(dateError) || isGenerating}
              className="gap-1.5"
            >
              <Eye className="h-3.5 w-3.5" />
              Preview Report
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onDownloadPdf}
              disabled={Boolean(dateError) || isGenerating}
              className="gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              Download PDF
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onPrint}
              disabled={Boolean(dateError) || isGenerating}
              className="gap-1.5"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Report
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={onGeneratePdf}
              disabled={Boolean(dateError) || isGenerating}
              className="gap-1.5 font-semibold"
            >
              <FileCheck2 className="h-3.5 w-3.5" />
              {isGenerating ? "Generating..." : "Generate PDF Report"}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-4 space-y-4">
        {/* 6 Report Types */}
        <div className="space-y-2">
          <Label className="text-xs font-semibold tracking-normal text-muted-foreground">
            1. Choose Report Type
          </Label>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {REPORT_PERIOD_OPTIONS.map((opt) => {
              const selected = opt.value === reportType;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onReportTypeChange(opt.value)}
                  className={cn(
                    "flex flex-col items-start text-left rounded-md border p-2.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    selected
                      ? "border-primary bg-primary/8 ring-1 ring-primary/30 shadow-2xs"
                      : "border-border bg-background hover:bg-muted/60"
                  )}
                >
                  <div className="flex items-center justify-between w-full gap-1">
                    <span
                      className={cn(
                        "text-xs font-semibold leading-tight",
                        selected ? "text-primary" : "text-foreground"
                      )}
                    >
                      {opt.label}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-snug">
                    {opt.shortLabel === "Monthly"
                      ? "28 / 29 / 30 / 31 days"
                      : opt.shortLabel === "Custom"
                      ? "Any From & To dates"
                      : opt.defaultDays === 1
                      ? "Single calendar date"
                      : `${opt.defaultDays} calendar days`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Date Pickers depending on Report Type */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end pt-1">
          {reportType === "ONE_DAY" && (
            <div className="md:col-span-4 space-y-1.5">
              <Label htmlFor="one-day-date" className="text-xs font-semibold">
                Reporting Date
              </Label>
              <Input
                id="one-day-date"
                type="date"
                value={fromDate}
                onChange={(e) => {
                  onFromDateChange(e.target.value);
                  onToDateChange(e.target.value);
                }}
                className="bg-background"
              />
            </div>
          )}

          {reportType === "MONTHLY" && (
            <>
              <div className="md:col-span-3 space-y-1.5">
                <Label className="text-xs font-semibold">Select Month</Label>
                <Select
                  value={String(selectedMonth)}
                  onValueChange={(val) =>
                    onMonthYearChange(Number(val), selectedYear)
                  }
                >
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="Month" />
                  </SelectTrigger>
                  <SelectContent>
                    {MONTHS.map((m) => (
                      <SelectItem key={m.value} value={String(m.value)}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="md:col-span-2 space-y-1.5">
                <Label className="text-xs font-semibold">Select Year</Label>
                <Select
                  value={String(selectedYear)}
                  onValueChange={(val) =>
                    onMonthYearChange(selectedMonth, Number(val))
                  }
                >
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="Year" />
                  </SelectTrigger>
                  <SelectContent>
                    {YEARS.map((y) => (
                      <SelectItem key={y} value={String(y)}>
                        {y}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          {reportType !== "ONE_DAY" && (
            <>
              <div
                className={cn(
                  "space-y-1.5",
                  reportType === "MONTHLY" ? "md:col-span-3" : "md:col-span-4"
                )}
              >
                <Label htmlFor="report-from-date" className="text-xs font-semibold">
                  From Date
                </Label>
                <Input
                  id="report-from-date"
                  type="date"
                  value={fromDate}
                  onChange={(e) => onFromDateChange(e.target.value)}
                  className="bg-background"
                />
              </div>
              <div
                className={cn(
                  "space-y-1.5",
                  reportType === "MONTHLY" ? "md:col-span-3" : "md:col-span-4"
                )}
              >
                <Label htmlFor="report-to-date" className="text-xs font-semibold">
                  To Date
                </Label>
                <Input
                  id="report-to-date"
                  type="date"
                  value={toDate}
                  onChange={(e) => onToDateChange(e.target.value)}
                  className="bg-background"
                />
              </div>
            </>
          )}

          {/* Snap / Reset Helper */}
          {(presetMismatch || reportType === "MONTHLY") && (
            <div className="md:col-span-4 flex items-center gap-2 pb-0.5">
              {presetMismatch && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={onSnapPreset}
                  className="gap-1.5 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Snap to {expectedPresetDays} Days
                </Button>
              )}
              {reportType === "MONTHLY" && (
                <span className="text-xs text-muted-foreground">
                  Month has {daysInSelectedMonth} calendar days
                </span>
              )}
            </div>
          )}
        </div>

        {/* Date Validation Error */}
        {dateError && (
          <div className="flex items-center gap-2 rounded-md border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{dateError}</span>
          </div>
        )}

        {/* Clear Selected Reporting Period Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-md border border-border/80 bg-muted/40 px-3.5 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
              <CalendarDays className="h-3.5 w-3.5 text-primary" />
              Selected Reporting Period:
            </span>
            <span className="font-mono font-semibold text-primary">
              {formatDisplayDate(fromDate)}
              {fromDate !== toDate ? ` → ${formatDisplayDate(toDate)}` : ""}
            </span>
            {!dateError && totalDays > 0 && (
              <Badge variant="info" size="sm" className="font-mono">
                {totalDays} {totalDays === 1 ? "Calendar Day" : "Calendar Days"}
              </Badge>
            )}
            <Badge variant="outline" size="sm">
              {activeOption.label}
            </Badge>
          </div>

          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Building2 className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate font-medium text-foreground">
              {station?.name || "Highway Super Fuels"}
            </span>
            <span className="font-mono text-xs">
              ({station?.code || "STN-HYD-04"})
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
