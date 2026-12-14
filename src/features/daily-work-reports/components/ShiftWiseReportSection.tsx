"use client";

import * as React from "react";
import { Clock, Users, Fuel, Droplets, IndianRupee } from "lucide-react";
import {
  ShiftClosingStatus,
  ShiftNameType,
  ShiftReportItem,
} from "@/types/daily-work-reports";
import { formatCurrency, formatVolume, cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface ShiftWiseReportSectionProps {
  shifts: ShiftReportItem[];
  scopeLabel: string;
}

const SHIFT_FILTERS: Array<"ALL" | ShiftNameType> = [
  "ALL",
  "Morning Shift",
  "Afternoon Shift",
  "Night Shift",
];

function closingBadgeVariant(
  status: ShiftClosingStatus
): "success" | "info" | "warning" | "neutral" {
  switch (status) {
    case "Verified":
      return "success";
    case "Closed":
      return "info";
    case "Under Verification":
      return "warning";
    case "Open":
    default:
      return "neutral";
  }
}

export function ShiftWiseReportSection({
  shifts,
  scopeLabel,
}: ShiftWiseReportSectionProps) {
  const [selectedShift, setSelectedShift] = React.useState<"ALL" | ShiftNameType>(
    "ALL"
  );

  const visibleShifts = React.useMemo(() => {
    if (selectedShift === "ALL") return shifts;
    return shifts.filter((s) => s.shiftName === selectedShift);
  }, [shifts, selectedShift]);

  const totals = React.useMemo(() => {
    return visibleShifts.reduce(
      (acc, sh) => ({
        petrolQty: acc.petrolQty + sh.petrolQtyLitres,
        petrolRev: acc.petrolRev + sh.petrolRevenue,
        dieselQty: acc.dieselQty + sh.dieselQtyLitres,
        dieselRev: acc.dieselRev + sh.dieselRevenue,
        totalRev: acc.totalRev + sh.totalShiftRevenue,
      }),
      { petrolQty: 0, petrolRev: 0, dieselQty: 0, dieselRev: 0, totalRev: 0 }
    );
  }, [visibleShifts]);

  return (
    <div className="space-y-4">
      {/* Shift Filter Pills */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card border border-border rounded-lg p-3.5">
        <div>
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            Shift-Wise Operations Breakdown
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Review Morning, Afternoon, and Night shifts separately for {scopeLabel}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {SHIFT_FILTERS.map((filter) => {
            const active = selectedShift === filter;
            return (
              <button
                key={filter}
                type="button"
                onClick={() => setSelectedShift(filter)}
                className={cn(
                  "px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer",
                  active
                    ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                    : "bg-background text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                )}
              >
                {filter === "ALL" ? "All Shifts (3)" : filter}
              </button>
            );
          })}
        </div>
      </div>

      {/* Individual Shift Cards */}
      <div
        className={cn(
          "grid gap-4",
          visibleShifts.length === 1
            ? "grid-cols-1"
            : "grid-cols-1 lg:grid-cols-3"
        )}
      >
        {visibleShifts.map((sh) => (
          <Card key={sh.id} className="border-border bg-card">
            <CardHeader className="pb-3 border-b border-border/60">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-sm font-semibold">
                    {sh.shiftName}
                  </CardTitle>
                  <CardDescription className="text-xs font-mono mt-0.5">
                    {sh.timings}
                  </CardDescription>
                </div>
                <Badge variant={closingBadgeVariant(sh.closingStatus)} size="sm">
                  {sh.closingStatus}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="pt-3.5 space-y-3 text-xs">
              <div className="flex items-start gap-2">
                <Users className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <span className="text-xs font-semibold tracking-normal text-muted-foreground block">
                    Assigned Employees
                  </span>
                  <span className="font-medium text-foreground">
                    {sh.assignedEmployees.join(", ")}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div className="rounded-md bg-muted/40 border border-border/60 p-2.5">
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Fuel className="h-3 w-3 text-primary" />
                    Petrol Sales
                  </div>
                  <div className="font-mono font-semibold text-foreground mt-1">
                    {formatCurrency(sh.petrolRevenue)}
                  </div>
                  <div className="font-mono text-xs text-muted-foreground">
                    {formatVolume(sh.petrolQtyLitres)}
                  </div>
                </div>

                <div className="rounded-md bg-muted/40 border border-border/60 p-2.5">
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Droplets className="h-3 w-3 text-amber-600" />
                    Diesel Sales
                  </div>
                  <div className="font-mono font-semibold text-foreground mt-1">
                    {formatCurrency(sh.dieselRevenue)}
                  </div>
                  <div className="font-mono text-xs text-muted-foreground">
                    {formatVolume(sh.dieselQtyLitres)}
                  </div>
                </div>
              </div>

              <div className="rounded-md border border-primary/20 bg-primary/5 p-2.5 flex items-center justify-between">
                <span className="font-semibold text-foreground flex items-center gap-1">
                  <IndianRupee className="h-3.5 w-3.5 text-primary" />
                  Total Shift Revenue
                </span>
                <span className="font-mono font-semibold text-sm text-primary">
                  {formatCurrency(sh.totalShiftRevenue)}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs pt-1 border-t border-border/50">
                <div>
                  <span className="text-muted-foreground block">Cash</span>
                  <span className="font-mono font-semibold">
                    {formatCurrency(sh.cashCollected)}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">UPI / Card</span>
                  <span className="font-mono font-semibold">
                    {formatCurrency(sh.digitalCollected)}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Credit</span>
                  <span className="font-mono font-semibold">
                    {formatCurrency(sh.creditSales)}
                  </span>
                </div>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">
                {sh.notes}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Shift Comparison Table */}
      <Card className="border-border bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">
            Shift Reconciliation Matrix
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Shift Name</TableHead>
                <TableHead>Timings</TableHead>
                <TableHead>Assigned Employees</TableHead>
                <TableHead className="text-right">Petrol Sales</TableHead>
                <TableHead className="text-right">Diesel Sales</TableHead>
                <TableHead className="text-right">Total Shift Revenue</TableHead>
                <TableHead>Closing Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleShifts.map((sh) => (
                <TableRow key={sh.id}>
                  <TableCell className="font-semibold text-xs">
                    {sh.shiftName}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground whitespace-nowrap">
                    {sh.timings}
                  </TableCell>
                  <TableCell className="text-xs">
                    {sh.assignedEmployees.join(", ")}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">
                    <div>{formatCurrency(sh.petrolRevenue)}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatVolume(sh.petrolQtyLitres)}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">
                    <div>{formatCurrency(sh.dieselRevenue)}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatVolume(sh.dieselQtyLitres)}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold">
                    {formatCurrency(sh.totalShiftRevenue)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={closingBadgeVariant(sh.closingStatus)} size="sm">
                      {sh.closingStatus}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell colSpan={3} className="font-semibold text-xs">
                  {selectedShift === "ALL"
                    ? "Total Across All Shifts"
                    : `${selectedShift} Subtotal`}
                </TableCell>
                <TableCell className="text-right font-mono text-xs font-semibold">
                  {formatCurrency(totals.petrolRev)}
                </TableCell>
                <TableCell className="text-right font-mono text-xs font-semibold">
                  {formatCurrency(totals.dieselRev)}
                </TableCell>
                <TableCell className="text-right font-mono text-xs font-semibold text-primary">
                  {formatCurrency(totals.totalRev)}
                </TableCell>
                <TableCell />
              </TableRow>
            </TableFooter>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
