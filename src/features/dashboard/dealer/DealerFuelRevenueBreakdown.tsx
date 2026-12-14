"use client";

import * as React from "react";
import { Droplets } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DealerFuelRevenueItem } from "@/types/dashboard";
import { formatCurrency } from "@/lib/utils";

interface DealerFuelRevenueBreakdownProps {
  fuelRevenue?: DealerFuelRevenueItem[];
  className?: string;
}


export function DealerFuelRevenueBreakdown({
  fuelRevenue = [],
  className,
}: DealerFuelRevenueBreakdownProps) {
  return (
    <Card className={className}>
      <CardHeader className="p-5 pb-3">
        <div className="flex flex-wrap gap-2 items-center justify-between">
          <div className="flex items-center gap-2">
            <Droplets className="h-4 w-4 text-primary" />
            <CardTitle className="text-base font-semibold text-foreground">
              Revenue by Fuel Type
            </CardTitle>
          </div>
          <Badge variant="outline" size="sm" className="font-mono">
            {fuelRevenue.length} Fuel Grades
          </Badge>
        </div>
        <CardDescription className="text-xs text-muted-foreground">
          Unit price, revenue and share of sales for each grade
        </CardDescription>
      </CardHeader>

      <CardContent className="p-5 pt-1 space-y-4">
        {fuelRevenue.length === 0 ? (
          <div className="py-6 text-center text-xs text-muted-foreground">
            No fuel sales to show. Check the selected station or refresh the overview.
          </div>
        ) : (
          fuelRevenue.map((item) => {

            return (
              <div key={item.code} className="space-y-1.5">
                <div className="flex flex-wrap gap-2 items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground">{item.fuelType}</span>
                    <span className="text-xs text-muted-foreground font-mono">
                      @{formatCurrency(item.ratePerUnit)}/{item.unit}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-semibold text-foreground">
                      {formatCurrency(item.revenue)}
                    </span>
                    <span className="text-xs text-muted-foreground font-mono ml-2">
                      ({item.percentage.toFixed(1)}%)
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full bg-primary"
                    style={{ width: `${Math.min(item.percentage, 100)}%` }}
                  />
                </div>

                <div className="flex flex-wrap gap-2 justify-between text-xs text-muted-foreground font-mono">
                  <span>Dispensed: {item.volume.toLocaleString("en-IN", { maximumFractionDigits: 6 })} {item.unit}</span>
                  <span>{item.percentage.toFixed(1)}% of total sales</span>
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
