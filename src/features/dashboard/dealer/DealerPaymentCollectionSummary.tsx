"use client";

import * as React from "react";
import Link from "next/link";
import { Coins, QrCode, CreditCard, Landmark, CheckCircle2, ChevronRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DealerPaymentBreakdownItem } from "@/types/dashboard";
import { formatCurrency } from "@/lib/utils";

interface DealerPaymentCollectionSummaryProps {
  paymentBreakdown?: DealerPaymentBreakdownItem[];
  reconciliationRate?: number;
  className?: string;
}

const paymentIcons: Record<string, React.ReactNode> = {
  CASH: <Coins className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />,
  UPI: <QrCode className="h-4 w-4 text-slate-600 dark:text-slate-300" />,
  CARD: <CreditCard className="h-4 w-4 text-sky-600 dark:text-sky-400" />,
  CREDIT: <Landmark className="h-4 w-4 text-amber-600 dark:text-amber-400" />,
};

const paymentColors: Record<string, string> = {
  CASH: "bg-emerald-500",
  UPI: "bg-slate-500",
  CARD: "bg-sky-500",
  CREDIT: "bg-amber-500",
};

export function DealerPaymentCollectionSummary({
  paymentBreakdown = [],
  reconciliationRate = 99.8,
  className,
}: DealerPaymentCollectionSummaryProps) {
  const totalCollected = React.useMemo(() => {
    return paymentBreakdown.reduce((acc, curr) => acc + curr.amount, 0);
  }, [paymentBreakdown]);

  return (
    <Card className={className}>
      <CardHeader className="p-5 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Coins className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <CardTitle className="text-base font-semibold text-foreground">
                Payments collected
              </CardTitle>
            </div>
            <CardDescription className="text-xs text-muted-foreground">
              Cash, UPI, card and customer credit (Khata)
            </CardDescription>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="success" size="sm" className="gap-1 font-mono">
              <CheckCircle2 className="h-3 w-3" />
              {reconciliationRate}% Reconciled
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-5 pt-1 space-y-4">
        {/* Total Collected Header Bar */}
        <div className="rounded-lg bg-muted/40 border border-border p-3 flex flex-wrap gap-2 items-center justify-between">
          <div>
            <span className="text-xs text-muted-foreground block">Total collected</span>
            <span className="text-lg font-semibold font-mono text-foreground">
              {formatCurrency(totalCollected)}
            </span>
          </div>
          <Button asChild variant="outline" size="sm" className="h-7 text-xs gap-1">
            <Link href="/dealer/sales">
              Reconciliations
              <ChevronRight className="h-3 w-3" />
            </Link>
          </Button>
        </div>

        {/* Visual Stacked Bar of Payment Methods */}
        <div className="space-y-1.5">
          <div className="h-3 w-full rounded-full bg-muted overflow-hidden flex">
            {paymentBreakdown.map((item) => (
              <div
                key={item.method}
                className={`h-full ${paymentColors[item.method] || "bg-primary"}`}
                style={{ width: `${item.percentage}%` }}
                title={`${item.label}: ${item.percentage.toFixed(1)}%`}
              />
            ))}
          </div>
          <div className="flex justify-between text-xs text-muted-foreground font-mono">
            <span>Share by payment method</span>

          </div>
        </div>

        {/* Detailed Breakdown Items */}
        <div className="grid grid-cols-1 gap-3 pt-2">
          {paymentBreakdown.map((item) => (
            <div
              key={item.method}
              className="rounded-lg border border-border/70 p-3 bg-card flex flex-wrap gap-2 items-center justify-between"
            >
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-md bg-muted flex items-center justify-center shrink-0">
                  {paymentIcons[item.method] || <Coins className="h-4 w-4 text-primary" />}
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-foreground leading-tight">{item.label}</h4>
                  <p className="text-xs text-muted-foreground font-mono">
                    {item.transactionCount.toLocaleString("en-IN")} transactions
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="font-mono text-xs font-semibold text-foreground block">
                  {formatCurrency(item.amount)}
                </span>
                <span className="text-xs font-mono text-muted-foreground">
                  {item.percentage.toFixed(1)}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
