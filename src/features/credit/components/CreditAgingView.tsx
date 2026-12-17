import { TableSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import { CreditCustomer, CreditAgingBucket } from "@/types/credit";
import { useCredit } from "../hooks/useCredit";

interface CreditAgingViewProps {
  customer: CreditCustomer;
}

export function CreditAgingView({ customer }: CreditAgingViewProps) {
  const { getAging } = useCredit();
  const [aging, setAging] = React.useState<CreditAgingBucket | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let mounted = true;
    getAging(customer.id).then((res) => {
      if (mounted) {
        setAging(res);
        setLoading(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, [customer.id, getAging]);

  if (loading) {
    return (
      <TableSkeleton />
    );
  }

  if (!aging) return null;

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        <div className="bg-card border border-border p-3 rounded-lg text-center">
          <p className="text-xs text-muted-foreground mb-1">Current</p>
          <p className="font-semibold">{formatCurrency(aging.current)}</p>
        </div>
        <div className="bg-card border border-border p-3 rounded-lg text-center">
          <p className="text-xs text-muted-foreground mb-1">1-30 Days</p>
          <p className="font-semibold text-amber-600">{formatCurrency(aging.days1To30)}</p>
        </div>
        <div className="bg-card border border-border p-3 rounded-lg text-center">
          <p className="text-xs text-muted-foreground mb-1">31-60 Days</p>
          <p className="font-semibold text-orange-600">{formatCurrency(aging.days31To60)}</p>
        </div>
        <div className="bg-card border border-border p-3 rounded-lg text-center">
          <p className="text-xs text-muted-foreground mb-1">61-90 Days</p>
          <p className="font-semibold text-rose-600">{formatCurrency(aging.days61To90)}</p>
        </div>
        <div className="bg-rose-50 border border-rose-200 dark:bg-rose-950/20 dark:border-rose-900 p-3 rounded-lg text-center">
          <p className="text-xs text-rose-700 dark:text-rose-400 mb-1">90+ Days</p>
          <p className="font-semibold text-rose-700 dark:text-rose-400">{formatCurrency(aging.over90)}</p>
        </div>
      </div>
      <p className="text-xs text-muted-foreground italic mt-2">
        * Aging data is generated from the authoritative financial ledger.
      </p>
    </div>
  );
}
