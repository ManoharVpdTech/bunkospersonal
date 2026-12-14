"use client";

import * as React from "react";
import { Download, Fuel, Printer, FileText, Eye } from "lucide-react";
import { CompiledWorkReport } from "@/types/daily-work-reports";
import { formatDisplayDate } from "../services/dailyWorkReportService";
import { formatCurrency, formatVolume } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface ReportPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  report: CompiledWorkReport | null;
  pdfBlobUrl: string | null;
  reportId?: string;
  generatedBy?: string;
  onDownloadPdf: () => void;
  onPrint: () => void;
}

export function ReportPreviewDialog({
  open,
  onOpenChange,
  report,
  pdfBlobUrl,
  reportId,
  generatedBy,
  onDownloadPdf,
  onPrint,
}: ReportPreviewDialogProps) {
  const [previewTab, setPreviewTab] = React.useState<"DOCUMENT" | "PDF_EMBED">(
    "DOCUMENT"
  );

  const handleDialogOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setPreviewTab("DOCUMENT");
    }
    onOpenChange(nextOpen);
  };

  if (!report) return null;

  const { bunkInfo } = report;
  const fs = report.consolidatedFuelSales;
  const fin = report.consolidatedFinancialSummary;

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="max-w-5xl w-[95vw] max-h-[90vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="px-5 pt-5 pb-3 border-b border-border bg-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pr-6">
            <div>
              <DialogTitle className="text-base font-semibold flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                Report Preview — {bunkInfo.reportTypeLabel}
                {reportId && (
                  <Badge variant="outline" size="sm" className="font-mono">
                    {reportId}
                  </Badge>
                )}
              </DialogTitle>
              <DialogDescription className="text-xs mt-0.5">
                {bunkInfo.bunkName} ({bunkInfo.bunkCode}) •{" "}
                {formatDisplayDate(bunkInfo.fromDate)} to{" "}
                {formatDisplayDate(bunkInfo.toDate)} ({bunkInfo.totalDays}{" "}
                {bunkInfo.totalDays === 1 ? "Day" : "Days"})
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <Tabs
          value={previewTab}
          onValueChange={(v) => setPreviewTab(v as "DOCUMENT" | "PDF_EMBED")}
          className="flex-1 flex flex-col min-h-0"
        >
          <div className="px-5 pt-2.5 border-b border-border bg-muted/30 flex items-center justify-between gap-2">
            <TabsList className="h-8">
              <TabsTrigger value="DOCUMENT" className="text-xs gap-1.5">
                <Eye className="h-3.5 w-3.5" />
                Formatted Document Preview
              </TabsTrigger>
              <TabsTrigger
                value="PDF_EMBED"
                disabled={!pdfBlobUrl}
                className="text-xs gap-1.5"
              >
                <FileText className="h-3.5 w-3.5" />
                Rendered PDF Viewer
              </TabsTrigger>
            </TabsList>
            <span className="text-xs text-muted-foreground hidden sm:inline">
              All 12 report sections included
            </span>
          </div>

          <TabsContent
            value="DOCUMENT"
            className="flex-1 overflow-y-auto p-4 sm:p-6 bg-muted/40 mt-0"
          >
            {/* A4 Paper Simulation */}
            <div className="mx-auto max-w-[820px] bg-white text-slate-900 rounded-md border border-slate-200 shadow-sm p-5 sm:p-7 space-y-5 text-xs">
              {/* 1. BunkOS Logo & Report Title */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-2 border-[#0f3b5f] pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#0f3b5f] text-white">
                    <Fuel className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-lg font-semibold tracking-tight text-slate-900">
                      Bunk<span className="text-[#0f3b5f]">OS</span>
                    </div>
                    <div className="text-xs font-semibold tracking-normal text-slate-500">
                      Station Operations &amp; Petroleum ERP
                    </div>
                  </div>
                </div>
                <div className="sm:text-right">
                  <div className="text-sm font-semibold text-[#0f3b5f]">
                    DAILY WORK &amp; OPERATIONS REPORT
                  </div>
                  <div className="text-xs text-slate-600 font-medium">
                    {bunkInfo.reportTypeLabel} •{" "}
                    {formatDisplayDate(bunkInfo.fromDate)} to{" "}
                    {formatDisplayDate(bunkInfo.toDate)} ({bunkInfo.totalDays}{" "}
                    {bunkInfo.totalDays === 1 ? "Day" : "Days"})
                  </div>
                  {reportId && (
                    <div className="text-xs font-mono text-slate-500">
                      Report ID: {reportId}
                    </div>
                  )}
                </div>
              </div>

              {/* 2, 3, 4. Company, Bunk & Period Info */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded border border-slate-200 bg-slate-50 p-3 text-xs">
                <div>
                  <span className="text-slate-500 block font-semibold">Company</span>
                  <span className="font-semibold">{bunkInfo.companyName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block font-semibold">Bunk Name &amp; ID</span>
                  <span className="font-semibold">
                    {bunkInfo.bunkName} ({bunkInfo.bunkCode})
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block font-semibold">Location</span>
                  <span>{bunkInfo.location}</span>
                </div>
                <div>
                  <span className="text-slate-500 block font-semibold">Manager</span>
                  <span>{generatedBy || bunkInfo.managerName}</span>
                </div>
              </div>

              {/* 5. Fuel Sales Summary */}
              <section className="space-y-1.5">
                <h4 className="bg-slate-100 border-l-4 border-[#0f3b5f] px-2.5 py-1 font-semibold text-[#0f3b5f] uppercase text-xs">
                  1. Fuel Sales Summary
                </h4>
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#0f3b5f] text-white">
                      <th className="p-1.5 text-left">Fuel Product</th>
                      <th className="p-1.5 text-right">Qty Sold</th>
                      <th className="p-1.5 text-right">Avg Rate/L</th>
                      <th className="p-1.5 text-right">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 border border-slate-200">
                    <tr>
                      <td className="p-1.5 font-medium">Petrol (MS)</td>
                      <td className="p-1.5 text-right font-mono">{formatVolume(fs.petrolQtyLitres)}</td>
                      <td className="p-1.5 text-right font-mono">{formatCurrency(fs.petrolRatePerLitre)}</td>
                      <td className="p-1.5 text-right font-mono font-semibold">{formatCurrency(fs.petrolRevenue)}</td>
                    </tr>
                    <tr>
                      <td className="p-1.5 font-medium">Diesel (HSD)</td>
                      <td className="p-1.5 text-right font-mono">{formatVolume(fs.dieselQtyLitres)}</td>
                      <td className="p-1.5 text-right font-mono">{formatCurrency(fs.dieselRatePerLitre)}</td>
                      <td className="p-1.5 text-right font-mono font-semibold">{formatCurrency(fs.dieselRevenue)}</td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100 font-semibold border border-slate-200">
                      <td className="p-1.5">Total Fuel Sales</td>
                      <td className="p-1.5 text-right font-mono">{formatVolume(fs.totalFuelQtyLitres)}</td>
                      <td className="p-1.5 text-right">-</td>
                      <td className="p-1.5 text-right font-mono">{formatCurrency(fs.totalFuelRevenue)}</td>
                    </tr>
                  </tfoot>
                </table>
              </section>

              {/* 6. Fuel Stock Details */}
              <section className="space-y-1.5">
                <h4 className="bg-slate-100 border-l-4 border-[#0f3b5f] px-2.5 py-1 font-semibold text-[#0f3b5f] uppercase text-xs">
                  2. Fuel Stock Details
                </h4>
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#0f3b5f] text-white">
                      <th className="p-1.5 text-left">Fuel Type</th>
                      <th className="p-1.5 text-right">Opening</th>
                      <th className="p-1.5 text-right">Received</th>
                      <th className="p-1.5 text-right">Available</th>
                      <th className="p-1.5 text-right">Sold</th>
                      <th className="p-1.5 text-right">Closing</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 border border-slate-200">
                    {report.consolidatedFuelStock.slice(0, 2).map((row) => (
                      <tr key={row.fuelType}>
                        <td className="p-1.5 font-medium">{row.fuelType}</td>
                        <td className="p-1.5 text-right font-mono">{formatVolume(row.openingStock)}</td>
                        <td className="p-1.5 text-right font-mono">{formatVolume(row.fuelReceived)}</td>
                        <td className="p-1.5 text-right font-mono">{formatVolume(row.totalAvailableStock)}</td>
                        <td className="p-1.5 text-right font-mono">{formatVolume(row.fuelSold)}</td>
                        <td className="p-1.5 text-right font-mono font-semibold">{formatVolume(row.closingStock)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    {report.consolidatedFuelStock.slice(2).map((row) => (
                      <tr key={row.fuelType} className="bg-slate-100 font-semibold border border-slate-200">
                        <td className="p-1.5">{row.fuelType}</td>
                        <td className="p-1.5 text-right font-mono">{formatVolume(row.openingStock)}</td>
                        <td className="p-1.5 text-right font-mono">{formatVolume(row.fuelReceived)}</td>
                        <td className="p-1.5 text-right font-mono">{formatVolume(row.totalAvailableStock)}</td>
                        <td className="p-1.5 text-right font-mono">{formatVolume(row.fuelSold)}</td>
                        <td className="p-1.5 text-right font-mono">{formatVolume(row.closingStock)}</td>
                      </tr>
                    ))}
                  </tfoot>
                </table>
              </section>

              {/* 7. Lubricant Sales Details */}
              <section className="space-y-1.5">
                <h4 className="bg-slate-100 border-l-4 border-[#0f3b5f] px-2.5 py-1 font-semibold text-[#0f3b5f] uppercase text-xs">
                  3. Lubricant Sales Details
                </h4>
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#0f3b5f] text-white">
                      <th className="p-1.5 text-left">Product</th>
                      <th className="p-1.5 text-left">Brand</th>
                      <th className="p-1.5 text-right">Qty</th>
                      <th className="p-1.5 text-right">Price</th>
                      <th className="p-1.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 border border-slate-200">
                    {report.consolidatedLubricantSales.map((l) => (
                      <tr key={l.id}>
                        <td className="p-1.5 font-medium">{l.productName}</td>
                        <td className="p-1.5">{l.brand}</td>
                        <td className="p-1.5 text-right font-mono">{l.quantitySold}</td>
                        <td className="p-1.5 text-right font-mono">{formatCurrency(l.sellingPrice)}</td>
                        <td className="p-1.5 text-right font-mono font-semibold">{formatCurrency(l.totalSalesAmount)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100 font-semibold border border-slate-200">
                      <td colSpan={2} className="p-1.5">Total Lubricant Sales</td>
                      <td className="p-1.5 text-right font-mono">{report.totalLubricantQty}</td>
                      <td className="p-1.5 text-right">-</td>
                      <td className="p-1.5 text-right font-mono">{formatCurrency(fin.totalLubricantRevenue)}</td>
                    </tr>
                  </tfoot>
                </table>
              </section>

              {/* 8. Shift-Wise Activity */}
              <section className="space-y-1.5">
                <h4 className="bg-slate-100 border-l-4 border-[#0f3b5f] px-2.5 py-1 font-semibold text-[#0f3b5f] uppercase text-xs">
                  4. Shift-Wise Activity
                </h4>
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#0f3b5f] text-white">
                      <th className="p-1.5 text-left">Shift</th>
                      <th className="p-1.5 text-left">Timings</th>
                      <th className="p-1.5 text-left">Employees</th>
                      <th className="p-1.5 text-right">Petrol (L)</th>
                      <th className="p-1.5 text-right">Diesel (L)</th>
                      <th className="p-1.5 text-right">Revenue</th>
                      <th className="p-1.5 text-left">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 border border-slate-200">
                    {report.shiftSummary.map((sh) => (
                      <tr key={sh.id}>
                        <td className="p-1.5 font-medium">{sh.shiftName}</td>
                        <td className="p-1.5 font-mono text-xs">{sh.timings}</td>
                        <td className="p-1.5">{sh.assignedEmployees.join(", ")}</td>
                        <td className="p-1.5 text-right font-mono">{sh.petrolQtyLitres.toFixed(2)}</td>
                        <td className="p-1.5 text-right font-mono">{sh.dieselQtyLitres.toFixed(2)}</td>
                        <td className="p-1.5 text-right font-mono font-semibold">{formatCurrency(sh.totalShiftRevenue)}</td>
                        <td className="p-1.5">{sh.closingStatus}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              {/* 9. Employee Activity */}
              <section className="space-y-1.5">
                <h4 className="bg-slate-100 border-l-4 border-[#0f3b5f] px-2.5 py-1 font-semibold text-[#0f3b5f] uppercase text-xs">
                  5. Employee Activity
                </h4>
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#0f3b5f] text-white">
                      <th className="p-1.5 text-left">ID</th>
                      <th className="p-1.5 text-left">Name</th>
                      <th className="p-1.5 text-left">Shift</th>
                      <th className="p-1.5 text-left">Attendance</th>
                      <th className="p-1.5 text-left">Duty</th>
                      <th className="p-1.5 text-left">Completion</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 border border-slate-200">
                    {report.employeeActivity.map((emp) => (
                      <tr key={emp.employeeId}>
                        <td className="p-1.5 font-mono">{emp.employeeId}</td>
                        <td className="p-1.5 font-medium">{emp.employeeName}</td>
                        <td className="p-1.5">{emp.assignedShift}</td>
                        <td className="p-1.5">{emp.attendanceStatus}</td>
                        <td className="p-1.5">{emp.dutyStatus}</td>
                        <td className="p-1.5">{emp.shiftCompletionStatus}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              {/* 10, 11, 12. Payment, Expenses & Final Financial Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <section className="space-y-1.5">
                  <h4 className="bg-slate-100 border-l-4 border-[#0f3b5f] px-2.5 py-1 font-semibold text-[#0f3b5f] uppercase text-xs">
                    6. Payment Collection Summary
                  </h4>
                  <table className="w-full border-collapse text-xs">
                    <tbody className="divide-y divide-slate-200 border border-slate-200">
                      {report.consolidatedPaymentSummary.map((p) => (
                        <tr key={p.method}>
                          <td className="p-1.5 font-medium">{p.method}</td>
                          <td className="p-1.5 text-right font-mono">{p.percentage.toFixed(1)}%</td>
                          <td className="p-1.5 text-right font-mono font-semibold">{formatCurrency(p.amount)}</td>
                        </tr>
                      ))}
                      <tr className="bg-slate-100 font-semibold">
                        <td colSpan={2} className="p-1.5">Total Collected</td>
                        <td className="p-1.5 text-right font-mono">{formatCurrency(fin.totalRevenue)}</td>
                      </tr>
                    </tbody>
                  </table>
                </section>

                <section className="space-y-1.5">
                  <h4 className="bg-slate-100 border-l-4 border-[#0f3b5f] px-2.5 py-1 font-semibold text-[#0f3b5f] uppercase text-xs">
                    7. Operating Expenses &amp; Net Summary
                  </h4>
                  <table className="w-full border-collapse text-xs">
                    <tbody className="divide-y divide-slate-200 border border-slate-200">
                      {report.consolidatedExpenses.map((e) => (
                        <tr key={e.id}>
                          <td className="p-1.5">{e.category}</td>
                          <td className="p-1.5 text-right font-mono">{formatCurrency(e.amount)}</td>
                        </tr>
                      ))}
                      <tr className="bg-slate-100 font-semibold">
                        <td className="p-1.5">Total Operating Expenses</td>
                        <td className="p-1.5 text-right font-mono text-rose-700">{formatCurrency(fin.operatingExpenses)}</td>
                      </tr>
                      <tr className="bg-emerald-50 font-semibold text-emerald-900">
                        <td className="p-1.5">FINAL NET SUMMARY ({fin.netMarginPercent.toFixed(2)}%)</td>
                        <td className="p-1.5 text-right font-mono">{formatCurrency(fin.netSummary)}</td>
                      </tr>
                    </tbody>
                  </table>
                </section>
              </div>

              {/* Multi-Day / Monthly Date-Wise Breakdown */}
              {report.isMultiDay && report.dailyBreakdown.length > 1 && (
                <section className="space-y-1.5">
                  <h4 className="bg-slate-100 border-l-4 border-[#0f3b5f] px-2.5 py-1 font-semibold text-[#0f3b5f] uppercase text-xs">
                    8. Multi-Day / Monthly Date-Wise Breakdown ({bunkInfo.totalDays} Days)
                  </h4>
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#0f3b5f] text-white">
                        <th className="p-1 text-left">Date</th>
                        <th className="p-1 text-right">Petrol</th>
                        <th className="p-1 text-right">Diesel</th>
                        <th className="p-1 text-right">Lube</th>
                        <th className="p-1 text-right">Expenses</th>
                        <th className="p-1 text-right">Revenue</th>
                        <th className="p-1 text-right">Net</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 border border-slate-200">
                      {report.dailyBreakdown.map((d) => (
                        <tr key={d.date}>
                          <td className="p-1 font-mono">{formatDisplayDate(d.date)}</td>
                          <td className="p-1 text-right font-mono">{formatCurrency(d.petrolRevenue)}</td>
                          <td className="p-1 text-right font-mono">{formatCurrency(d.dieselRevenue)}</td>
                          <td className="p-1 text-right font-mono">{formatCurrency(d.lubricantRevenue)}</td>
                          <td className="p-1 text-right font-mono">{formatCurrency(d.dailyExpenses)}</td>
                          <td className="p-1 text-right font-mono font-semibold">{formatCurrency(d.dailyRevenue)}</td>
                          <td className="p-1 text-right font-mono font-semibold text-emerald-800">{formatCurrency(d.netSummary)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-100 font-semibold border border-slate-200">
                        <td className="p-1">Consolidated ({bunkInfo.totalDays}d)</td>
                        <td className="p-1 text-right font-mono">{formatCurrency(fs.petrolRevenue)}</td>
                        <td className="p-1 text-right font-mono">{formatCurrency(fs.dieselRevenue)}</td>
                        <td className="p-1 text-right font-mono">{formatCurrency(fin.totalLubricantRevenue)}</td>
                        <td className="p-1 text-right font-mono">{formatCurrency(fin.operatingExpenses)}</td>
                        <td className="p-1 text-right font-mono">{formatCurrency(fin.totalRevenue)}</td>
                        <td className="p-1 text-right font-mono text-emerald-900">{formatCurrency(fin.netSummary)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </section>
              )}
            </div>
          </TabsContent>

          <TabsContent value="PDF_EMBED" className="flex-1 p-4 mt-0 min-h-[500px]">
            {pdfBlobUrl ? (
              <iframe
                src={pdfBlobUrl}
                title="Generated PDF Preview"
                className="w-full h-[65vh] rounded-md border border-border bg-white"
              />
            ) : (
              <div className="flex items-center justify-center h-[50vh] text-xs text-muted-foreground">
                PDF stream unavailable.
              </div>
            )}
          </TabsContent>
        </Tabs>

        <DialogFooter className="px-5 py-3 border-t border-border bg-card flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">
            Demonstration mock operational report • Ready for PDF export or print
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onPrint}
              className="gap-1.5"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Report
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={onDownloadPdf}
              className="gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              Download PDF
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
