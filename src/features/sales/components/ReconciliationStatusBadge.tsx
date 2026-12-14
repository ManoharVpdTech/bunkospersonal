import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { PaymentReconciliation, ReconciliationStatus } from "@/types/sales";
import { getReconciliationCategory } from "../services/salesService";
import { Clock, Droplets, FileEdit, Fuel, RotateCcw, ShieldCheck } from "lucide-react";

export function ReconciliationCategoryBadge({
  reconciliation,
  className = "",
}: {
  reconciliation: Pick<PaymentReconciliation, "id" | "salesRecordIds">;
  className?: string;
}) {
  const category = getReconciliationCategory(reconciliation);
  if (category === "Lubricants") {
    return (
      <Badge
        variant="outline"
        className={`border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300 gap-1 font-medium text-[10px] px-1.5 py-0 ${className}`}
      >
        <Droplets className="h-3 w-3" />
        Lubricants
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className={`border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300 gap-1 font-medium text-[10px] px-1.5 py-0 ${className}`}
    >
      <Fuel className="h-3 w-3" />
      {category === "Fuel" ? "Fuel" : "Fuel & Shift"}
    </Badge>
  );
}

const STREAM_TONE: Record<ReconciliationStatus, string> = {
  Draft: "border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300",
  Submitted: "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300",
  "Under Reconciliation": "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  Reconciled: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  Returned: "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
};

export function ShiftStreamPills({
  fuelRec,
  lubricantsRec,
}: {
  fuelRec: PaymentReconciliation | null;
  lubricantsRec: PaymentReconciliation | null;
}) {
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {fuelRec && (
        <Badge
          variant="outline"
          className={`gap-1 font-medium text-[10px] px-1.5 py-0 ${STREAM_TONE[fuelRec.status]}`}
        >
          <Fuel className="h-2.5 w-2.5" />
          Fuel: {fuelRec.status === "Under Reconciliation" ? "In Review" : fuelRec.status}
        </Badge>
      )}
      {lubricantsRec && (
        <Badge
          variant="outline"
          className={`gap-1 font-medium text-[10px] px-1.5 py-0 ${STREAM_TONE[lubricantsRec.status]}`}
        >
          <Droplets className="h-2.5 w-2.5" />
          Lubs: {lubricantsRec.status === "Under Reconciliation" ? "In Review" : lubricantsRec.status}
        </Badge>
      )}
    </div>
  );
}

interface ReconciliationStatusBadgeProps {
  status: ReconciliationStatus;
  className?: string;
}

export function ReconciliationStatusBadge({
  status,
  className,
}: ReconciliationStatusBadgeProps) {
  switch (status) {
    case "Draft":
      return (
        <Badge
          variant="outline"
          className={`border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300 gap-1.5 font-medium ${className}`}
        >
          <FileEdit className="h-3 w-3" />
          Draft
        </Badge>
      );

    case "Submitted":
      return (
        <Badge
          variant="outline"
          className={`border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300 gap-1.5 font-medium ${className}`}
        >
          <Clock className="h-3 w-3" />
          Submitted
        </Badge>
      );

    case "Under Reconciliation":
      return (
        <Badge
          variant="outline"
          className={`border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 gap-1.5 font-medium ${className}`}
        >
          <Clock className="h-3 w-3" />
          Under Reconciliation
        </Badge>
      );

    case "Reconciled":
      return (
        <Badge
          variant="outline"
          className={`border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 gap-1.5 font-medium ${className}`}
        >
          <ShieldCheck className="h-3 w-3" />
          Reconciled
        </Badge>
      );

    case "Returned":
      return (
        <Badge
          variant="outline"
          className={`border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300 gap-1.5 font-medium ${className}`}
        >
          <RotateCcw className="h-3 w-3" />
          Returned
        </Badge>
      );

    default:
      return (
        <Badge variant="outline" className={className}>
          {status}
        </Badge>
      );
  }
}
