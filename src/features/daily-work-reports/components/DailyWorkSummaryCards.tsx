"use client";

import * as React from "react";
import {
  Fuel,
  Droplets,
  Package,
  IndianRupee,
  Receipt,
  TrendingUp,
  Calendar,
} from "lucide-react";
import { MetricCard } from "@/components/common/MetricCard";
import {
  FinancialSummaryData,
  FuelSalesSummary,
} from "@/types/daily-work-reports";
import { formatCurrency, formatVolume } from "@/lib/utils";
import { formatDisplayDate } from "../services/dailyWorkReportService";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

interface DailyWorkSummaryCardsProps {
  fuelSales: FuelSalesSummary;
  lubricantQty: number;
  financialSummary: FinancialSummaryData;
  availableDates: string[];
  selectedDateFilter: string; // "CONSOLIDATED" | YYYY-MM-DD
  onSelectedDateFilterChange: (val: string) => void;
  totalDays: number;
}

export function DailyWorkSummaryCards({
  fuelSales,
  lubricantQty,
  financialSummary,
  availableDates,
  selectedDateFilter,
  onSelectedDateFilterChange,
  totalDays,
}: DailyWorkSummaryCardsProps) {
  const isSingleDayView = selectedDateFilter !== "CONSOLIDATED";
  const scopeLabel = isSingleDayView
    ? `Day: ${formatDisplayDate(selectedDateFilter)}`
    : `Period (${totalDays} Days)`;

  return (
    <div className="space-y-3">
      {/* Header + Selected-Date Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-card border border-border rounded-lg px-4 py-2.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold tracking-normal text-muted-foreground">
            Operational &amp; Financial Summary
          </span>
          <Badge variant="outline" size="sm" className="font-mono">
            {scopeLabel}
          </Badge>
          <Badge variant="neutral" size="sm">
            Simulated Preview Data
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground shrink-0">
            <Calendar className="h-3.5 w-3.5" />
            <span>Selected Date Filter:</span>
          </div>
          <Select
            value={selectedDateFilter}
            onValueChange={onSelectedDateFilterChange}
          >
            <SelectTrigger className="h-8 w-[220px] bg-background text-xs font-medium">
              <SelectValue placeholder="Filter by date" />
            </SelectTrigger>
            <SelectContent>
              {totalDays > 1 && (
                <SelectItem value="CONSOLIDATED">
                  All {totalDays} Days (Consolidated)
                </SelectItem>
              )}
              {availableDates.map((d) => (
                <SelectItem key={d} value={d}>
                  {formatDisplayDate(d)} ({d})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* 6 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <MetricCard
          title="Total Petrol Sales"
          value={formatCurrency(fuelSales.petrolRevenue)}
          secondaryValue={`${formatVolume(fuelSales.petrolQtyLitres)} @ ${formatCurrency(fuelSales.petrolRatePerLitre)}/L`}
          icon={<Fuel className="text-primary" />}
          badge={{ text: "Petrol (MS)", variant: "info" }}
        />

        <MetricCard
          title="Total Diesel Sales"
          value={formatCurrency(fuelSales.dieselRevenue)}
          secondaryValue={`${formatVolume(fuelSales.dieselQtyLitres)} @ ${formatCurrency(fuelSales.dieselRatePerLitre)}/L`}
          icon={<Droplets className="text-amber-600" />}
          badge={{ text: "Diesel (HSD)", variant: "warning" }}
        />

        <MetricCard
          title="Lubricant Sales"
          value={formatCurrency(financialSummary.totalLubricantRevenue)}
          secondaryValue={`${lubricantQty.toLocaleString("en-IN")} units sold`}
          icon={<Package className="text-primary" />}
          badge={{ text: "Lubes & DEF", variant: "neutral" }}
        />

        <MetricCard
          title="Total Revenue"
          value={formatCurrency(financialSummary.totalRevenue)}
          secondaryValue={`Fuel ${formatCurrency(financialSummary.totalFuelRevenue)}`}
          icon={<IndianRupee className="text-emerald-600" />}
          badge={{ text: "Gross", variant: "success" }}
        />

        <MetricCard
          title="Total Operating Expenses"
          value={formatCurrency(financialSummary.operatingExpenses)}
          secondaryValue="Power, allowances, upkeep"
          icon={<Receipt className="text-rose-600" />}
          badge={{ text: "OpEx", variant: "error" }}
        />

        <MetricCard
          title="Net Summary"
          value={formatCurrency(financialSummary.netSummary)}
          secondaryValue={`Net Margin: ${financialSummary.netMarginPercent.toFixed(2)}%`}
          icon={<TrendingUp className="text-emerald-600" />}
          badge={{
            text: financialSummary.netSummary >= 0 ? "Net Surplus" : "Net Deficit",
            variant: financialSummary.netSummary >= 0 ? "success" : "error",
          }}
        />
      </div>
    </div>
  );
}
