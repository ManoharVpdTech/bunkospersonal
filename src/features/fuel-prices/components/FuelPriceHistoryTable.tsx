"use client";

import * as React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { FuelPriceRevision } from "@/types/fuel-price";
import { formatCurrency } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface FuelPriceHistoryTableProps {
  revisions: FuelPriceRevision[];
}

export function FuelPriceHistoryTable({
  revisions,
}: FuelPriceHistoryTableProps) {
  const renderChangeBadge = (change: number, pct: number) => {
    if (change > 0) {
      return (
        <Badge variant="warning" size="sm" className="gap-1 font-mono">
          <TrendingUp className="h-3 w-3" />+{change.toFixed(2)} ({pct > 0 ? "+" : ""}
          {pct.toFixed(2)}%)
        </Badge>
      );
    }
    if (change < 0) {
      return (
        <Badge variant="success" size="sm" className="gap-1 font-mono">
          <TrendingDown className="h-3 w-3" />
          {change.toFixed(2)} ({pct.toFixed(2)}%)
        </Badge>
      );
    }
    return (
      <Badge variant="neutral" size="sm" className="gap-1 font-mono">
        <Minus className="h-3 w-3" />
        0.00
      </Badge>
    );
  };

  return (
    <>
      <div className="hidden md:block rounded-lg border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead>Effective At</TableHead>
                <TableHead>Fuel Grade</TableHead>
                <TableHead className="text-right">Previous Price</TableHead>
                <TableHead className="text-right">New Price</TableHead>
                <TableHead>Change</TableHead>
                <TableHead>Updated By</TableHead>
                <TableHead>Reason / Reference</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {revisions.map((rev) => (
                <TableRow key={rev.id} className="hover:bg-muted/30">
                  <TableCell className="text-xs font-mono text-foreground">
                    {new Date(rev.effectiveFrom).toLocaleString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </TableCell>
                  <TableCell className="text-xs">
                    <div className="flex items-center gap-1.5">
                      <Badge variant="secondary" size="sm">
                        {rev.fuelType.code}
                      </Badge>
                      <span className="font-medium text-foreground">
                        {rev.fuelType.name}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-muted-foreground tabular-nums">
                    {rev.oldPrice > 0 ? formatCurrency(rev.oldPrice) : "—"}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold text-foreground tabular-nums">
                    {formatCurrency(rev.newPrice)}
                  </TableCell>
                  <TableCell>
                    {renderChangeBadge(rev.changeAmount, rev.changePercent)}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {rev.updatedByName}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-[260px] truncate">
                    {rev.reason}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:hidden">
        {revisions.map((rev) => (
          <Card key={rev.id} className="border-border">
            <CardContent className="p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" size="sm">
                    {rev.fuelType.code}
                  </Badge>
                  <span className="text-sm font-semibold">
                    {rev.fuelType.name}
                  </span>
                </div>
                {renderChangeBadge(rev.changeAmount, rev.changePercent)}
              </div>

              <div className="flex items-baseline justify-between text-xs bg-muted/40 rounded p-2.5">
                <span className="text-muted-foreground font-mono">
                  Old: {rev.oldPrice > 0 ? formatCurrency(rev.oldPrice) : "—"}
                </span>
                <span className="font-mono font-semibold text-sm text-foreground">
                  New: {formatCurrency(rev.newPrice)}
                </span>
              </div>

              <p className="text-xs text-muted-foreground">{rev.reason}</p>

              <div className="flex items-center justify-between text-xs text-muted-foreground pt-1 border-t border-border/50">
                <span>By {rev.updatedByName}</span>
                <span className="font-mono">
                  {new Date(rev.effectiveFrom).toLocaleDateString("en-IN")}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
