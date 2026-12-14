import * as React from "react";
import { PaymentBreakdownItem } from "@/types/sales";
import { Banknote, QrCode, CreditCard, Layers } from "lucide-react";

interface PaymentBreakdownProps {
  breakdown: PaymentBreakdownItem[];
  totalCollected?: number;
  className?: string;
}

export function PaymentBreakdown({
  breakdown,
  totalCollected,
  className = "",
}: PaymentBreakdownProps) {
  const getMethodIcon = (method: string) => {
    switch (method) {
      case "CASH":
        return <Banknote className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />;
      case "UPI":
        return <QrCode className="h-4 w-4 text-blue-600 dark:text-blue-400" />;
      case "CARD":
        return <CreditCard className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />;
      default:
        return <Layers className="h-4 w-4 text-slate-600 dark:text-slate-400" />;
    }
  };

  const getMethodLabel = (method: string) => {
    switch (method) {
      case "CASH":
        return "Cash Handover";
      case "UPI":
        return "UPI / QR Settlement";
      case "CARD":
        return "Credit / Debit Cards (POS)";
      default:
        return "Other Vouchers";
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);
  };

  const total =
    totalCollected !== undefined
      ? totalCollected
      : breakdown.reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className={`rounded-lg border bg-card/60 p-3.5 space-y-3 ${className}`}>
      <div className="flex items-center justify-between border-b pb-2">
        <h4 className="font-semibold text-xs text-foreground tracking-normal">
          Payment Collection Breakdown
        </h4>
        <span className="text-xs text-muted-foreground">Tender Reconciliation</span>
      </div>

      <div className="space-y-2">
        {breakdown.map((item) => (
          <div
            key={item.method}
            className="flex items-center justify-between rounded-md bg-background p-2.5 border text-xs"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-muted">
                {getMethodIcon(item.method)}
              </div>
              <div>
                <span className="font-semibold text-foreground">
                  {getMethodLabel(item.method)}
                </span>
                {item.transactionCount !== undefined && (
                  <span className="text-xs text-muted-foreground ml-2">
                    ({item.transactionCount} txn{item.transactionCount === 1 ? "" : "s"})
                  </span>
                )}
                {item.notes && (
                  <p className="text-xs text-muted-foreground">{item.notes}</p>
                )}
              </div>
            </div>

            <div className="font-mono font-semibold text-foreground">
              {formatCurrency(item.amount)}
            </div>
          </div>
        ))}
      </div>

      {/* Total Collected Row */}
      <div className="rounded-md bg-primary/5 border border-primary/20 p-2.5 flex items-center justify-between text-xs">
        <span className="font-semibold text-foreground">Total Recorded Collections</span>
        <span className="font-mono font-semibold text-sm text-primary">
          {formatCurrency(total)}
        </span>
      </div>
    </div>
  );
}
