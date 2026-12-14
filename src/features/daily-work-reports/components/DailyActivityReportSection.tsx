"use client";

import * as React from "react";
import {
  Building2,
  Fuel,
  Gauge,
  Package,
  CreditCard,
  Receipt,
  IndianRupee,
  CalendarDays,
} from "lucide-react";
import {
  BunkReportInfo,
  ConsolidatedDailySummaryRow,
  FinancialSummaryData,
  FuelSalesSummary,
  FuelStockRow,
  LubricantSaleReportRow,
  OperatingExpenseRow,
  PaymentCollectionRow,
} from "@/types/daily-work-reports";
import { formatCurrency, formatVolume } from "@/lib/utils";
import { formatDisplayDate } from "../services/dailyWorkReportService";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

interface DailyActivityReportSectionProps {
  bunkInfo: BunkReportInfo;
  activeDateLabel: string;
  fuelSales: FuelSalesSummary;
  fuelStock: FuelStockRow[];
  lubricantSales: LubricantSaleReportRow[];
  totalLubricantQty: number;
  paymentSummary: PaymentCollectionRow[];
  expenses: OperatingExpenseRow[];
  financialSummary: FinancialSummaryData;
  dailyBreakdown?: ConsolidatedDailySummaryRow[];
  showDailyBreakdown?: boolean;
}

export function DailyActivityReportSection({
  bunkInfo,
  activeDateLabel,
  fuelSales,
  fuelStock,
  lubricantSales,
  totalLubricantQty,
  paymentSummary,
  expenses,
  financialSummary,
  dailyBreakdown = [],
  showDailyBreakdown = false,
}: DailyActivityReportSectionProps) {
  return (
    <div className="space-y-5">
      {/* 1. Bunk Information */}
      <Card className="border-border bg-card">
        <CardHeader className="pb-3 border-b border-border/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold">
                Bunk Information
              </CardTitle>
            </div>
            <Badge variant="outline" size="sm" className="font-mono">
              {bunkInfo.bunkCode}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
            <div>
              <p className="text-xs font-semibold tracking-normal text-muted-foreground">
                Bunk Name
              </p>
              <p className="mt-1 font-semibold text-foreground text-sm">
                {bunkInfo.bunkName}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold tracking-normal text-muted-foreground">
                Bunk ID
              </p>
              <p className="mt-1 font-mono font-semibold text-foreground text-sm">
                {bunkInfo.bunkCode} ({bunkInfo.bunkId})
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold tracking-normal text-muted-foreground">
                Company Name
              </p>
              <p className="mt-1 font-medium text-foreground text-sm">
                {bunkInfo.companyName}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold tracking-normal text-muted-foreground">
                Location
              </p>
              <p className="mt-1 font-medium text-foreground text-sm">
                {bunkInfo.location}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold tracking-normal text-muted-foreground">
                Report Date / Period
              </p>
              <p className="mt-1 font-mono font-semibold text-primary text-sm">
                {activeDateLabel}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. Fuel Sales & Fuel Stock */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Card className="xl:col-span-5 border-border bg-card">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Fuel className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold">Fuel Sales</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Petrol &amp; Diesel dispensed quantities and sales revenue.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fuel Type</TableHead>
                  <TableHead className="text-right">Quantity Sold</TableHead>
                  <TableHead className="text-right">Rate/L</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-medium">Petrol (MS)</TableCell>
                  <TableCell className="text-right font-mono">
                    {formatVolume(fuelSales.petrolQtyLitres)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-muted-foreground">
                    {formatCurrency(fuelSales.petrolRatePerLitre)}
                  </TableCell>
                  <TableCell className="text-right font-mono font-semibold">
                    {formatCurrency(fuelSales.petrolRevenue)}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Diesel (HSD)</TableCell>
                  <TableCell className="text-right font-mono">
                    {formatVolume(fuelSales.dieselQtyLitres)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-muted-foreground">
                    {formatCurrency(fuelSales.dieselRatePerLitre)}
                  </TableCell>
                  <TableCell className="text-right font-mono font-semibold">
                    {formatCurrency(fuelSales.dieselRevenue)}
                  </TableCell>
                </TableRow>
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell className="font-semibold">Total Fuel Sales</TableCell>
                  <TableCell className="text-right font-mono font-semibold">
                    {formatVolume(fuelSales.totalFuelQtyLitres)}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">-</TableCell>
                  <TableCell className="text-right font-mono font-semibold text-primary">
                    {formatCurrency(fuelSales.totalFuelRevenue)}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </CardContent>
        </Card>

        <Card className="xl:col-span-7 border-border bg-card">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Gauge className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold">Fuel Stock</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Opening dip, tanker receipts, available stock, sales, and closing stock.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fuel Type</TableHead>
                  <TableHead className="text-right">Opening</TableHead>
                  <TableHead className="text-right">Received</TableHead>
                  <TableHead className="text-right">Available</TableHead>
                  <TableHead className="text-right">Sold</TableHead>
                  <TableHead className="text-right">Closing</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {fuelStock.slice(0, 2).map((row) => (
                  <TableRow key={row.fuelType}>
                    <TableCell className="font-medium">{row.fuelType}</TableCell>
                    <TableCell className="text-right font-mono">
                      {formatVolume(row.openingStock)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-emerald-700 dark:text-emerald-400">
                      {row.fuelReceived > 0 ? `+${formatVolume(row.fuelReceived)}` : "0.00 L"}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {formatVolume(row.totalAvailableStock)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-amber-700 dark:text-amber-400">
                      {formatVolume(row.fuelSold)}
                    </TableCell>
                    <TableCell className="text-right font-mono font-semibold">
                      {formatVolume(row.closingStock)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                {fuelStock.slice(2).map((row) => (
                  <TableRow key={row.fuelType}>
                    <TableCell className="font-semibold">{row.fuelType}</TableCell>
                    <TableCell className="text-right font-mono font-semibold">
                      {formatVolume(row.openingStock)}
                    </TableCell>
                    <TableCell className="text-right font-mono font-semibold">
                      {formatVolume(row.fuelReceived)}
                    </TableCell>
                    <TableCell className="text-right font-mono font-semibold">
                      {formatVolume(row.totalAvailableStock)}
                    </TableCell>
                    <TableCell className="text-right font-mono font-semibold">
                      {formatVolume(row.fuelSold)}
                    </TableCell>
                    <TableCell className="text-right font-mono font-semibold text-primary">
                      {formatVolume(row.closingStock)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableFooter>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* 3. Lubricant Sales */}
      <Card className="border-border bg-card">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold">
                Lubricant Sales
              </CardTitle>
            </div>
            <Badge variant="outline" size="sm" className="font-mono">
              {totalLubricantQty.toLocaleString("en-IN")} Units •{" "}
              {formatCurrency(financialSummary.totalLubricantRevenue)}
            </Badge>
          </div>
          <CardDescription className="text-xs">
            Engine oils, coolants, and DEF sold across forecourt &amp; lube bay.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product Name</TableHead>
                <TableHead>Brand</TableHead>
                <TableHead>Pack Size</TableHead>
                <TableHead className="text-right">Quantity Sold</TableHead>
                <TableHead className="text-right">Selling Price</TableHead>
                <TableHead className="text-right">Total Sales Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lubricantSales.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.productName}</TableCell>
                  <TableCell>
                    <Badge variant="neutral" size="sm">
                      {item.brand}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs font-mono">
                    {item.packSize}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {item.quantitySold.toLocaleString("en-IN")}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {formatCurrency(item.sellingPrice)}
                  </TableCell>
                  <TableCell className="text-right font-mono font-semibold">
                    {formatCurrency(item.totalSalesAmount)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell colSpan={3} className="font-semibold">
                  Total Lubricant Sales
                </TableCell>
                <TableCell className="text-right font-mono font-semibold">
                  {totalLubricantQty.toLocaleString("en-IN")}
                </TableCell>
                <TableCell className="text-right text-muted-foreground">-</TableCell>
                <TableCell className="text-right font-mono font-semibold text-primary">
                  {formatCurrency(financialSummary.totalLubricantRevenue)}
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </CardContent>
      </Card>

      {/* 4. Payment Collection, Operating Expenses & Financial Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-4 border-border bg-card">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold">
                Payment Collection
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mode</TableHead>
                  <TableHead className="text-right">Share</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paymentSummary.map((p) => (
                  <TableRow key={p.method}>
                    <TableCell className="font-medium text-xs">{p.method}</TableCell>
                    <TableCell className="text-right font-mono text-xs text-muted-foreground">
                      {p.percentage.toFixed(1)}%
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold">
                      {formatCurrency(p.amount)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={2} className="font-semibold text-xs">
                    Total Collected
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold">
                    {formatCurrency(financialSummary.totalRevenue)}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4 border-border bg-card">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Receipt className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold">
                Operating Expenses
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Voucher</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expenses.map((exp) => (
                  <TableRow key={exp.id}>
                    <TableCell className="font-medium text-xs">
                      <div>{exp.category}</div>
                      <div className="text-xs text-muted-foreground line-clamp-1">
                        {exp.description}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-muted-foreground">
                      {exp.voucherNo}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold text-rose-700 dark:text-rose-400">
                      {formatCurrency(exp.amount)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={2} className="font-semibold text-xs">
                    Total Expenses
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold text-rose-700 dark:text-rose-400">
                    {formatCurrency(financialSummary.operatingExpenses)}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4 border-border bg-card flex flex-col">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <IndianRupee className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold">
                Financial Summary
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-0 flex-1 flex flex-col justify-between space-y-3">
            <div className="space-y-2.5 text-xs border border-border rounded-lg p-3.5 bg-muted/20">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Total Fuel Revenue</span>
                <span className="font-mono font-semibold">
                  {formatCurrency(financialSummary.totalFuelRevenue)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Total Lubricant Revenue</span>
                <span className="font-mono font-semibold">
                  {formatCurrency(financialSummary.totalLubricantRevenue)}
                </span>
              </div>
              <div className="border-t border-border pt-2 flex items-center justify-between">
                <span className="font-semibold text-foreground">Total Revenue</span>
                <span className="font-mono font-semibold text-sm text-foreground">
                  {formatCurrency(financialSummary.totalRevenue)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Less: Operating Expenses</span>
                <span className="font-mono font-semibold text-rose-600 dark:text-rose-400">
                  -{formatCurrency(financialSummary.operatingExpenses)}
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30 p-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold tracking-normal text-emerald-800 dark:text-emerald-300">
                    Net Summary
                  </p>
                  <p className="text-xs text-emerald-700/80 dark:text-emerald-400/80">
                    Operating Margin: {financialSummary.netMarginPercent.toFixed(2)}%
                  </p>
                </div>
                <div className="text-lg font-semibold font-mono text-emerald-800 dark:text-emerald-300">
                  {formatCurrency(financialSummary.netSummary)}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 5. Multi-Day / Monthly Date-Wise Breakdown */}
      {showDailyBreakdown && dailyBreakdown.length > 1 && (
        <Card className="border-border bg-card">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" />
                <CardTitle className="text-sm font-semibold">
                  Date-Wise Daily Summary ({dailyBreakdown.length} Calendar Days)
                </CardTitle>
              </div>
              <Badge variant="info" size="sm" className="font-mono">
                Consolidated Period View
              </Badge>
            </div>
            <CardDescription className="text-xs">
              Individual daily breakdown for every calendar date in the selected reporting period with consolidated period totals.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Petrol (L)</TableHead>
                  <TableHead className="text-right">Petrol Sales</TableHead>
                  <TableHead className="text-right">Diesel (L)</TableHead>
                  <TableHead className="text-right">Diesel Sales</TableHead>
                  <TableHead className="text-right">Lubricants</TableHead>
                  <TableHead className="text-right">Expenses</TableHead>
                  <TableHead className="text-right">Daily Revenue</TableHead>
                  <TableHead className="text-right">Net Summary</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dailyBreakdown.map((row) => (
                  <TableRow key={row.date}>
                    <TableCell className="font-mono text-xs font-medium whitespace-nowrap">
                      {formatDisplayDate(row.date)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {row.petrolQtyLitres.toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {formatCurrency(row.petrolRevenue)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {row.dieselQtyLitres.toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {formatCurrency(row.dieselRevenue)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {formatCurrency(row.lubricantRevenue)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-rose-700 dark:text-rose-400">
                      {formatCurrency(row.dailyExpenses)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold">
                      {formatCurrency(row.dailyRevenue)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      {formatCurrency(row.netSummary)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell className="font-semibold text-xs">
                    Consolidated ({dailyBreakdown.length}d)
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold">
                    {fuelSales.petrolQtyLitres.toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold">
                    {formatCurrency(fuelSales.petrolRevenue)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold">
                    {fuelSales.dieselQtyLitres.toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold">
                    {formatCurrency(fuelSales.dieselRevenue)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold">
                    {formatCurrency(financialSummary.totalLubricantRevenue)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold text-rose-700 dark:text-rose-400">
                    {formatCurrency(financialSummary.operatingExpenses)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold">
                    {formatCurrency(financialSummary.totalRevenue)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    {formatCurrency(financialSummary.netSummary)}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
