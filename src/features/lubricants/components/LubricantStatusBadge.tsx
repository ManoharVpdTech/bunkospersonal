import * as React from "react";
import { CheckCircle2, Clock, FileEdit, RotateCcw } from "lucide-react";
import { LubricantSaleStatus } from "@/types/lubricants";
import { cn } from "@/lib/utils";

interface LubricantStatusBadgeProps {
  status: LubricantSaleStatus;
  size?: "sm" | "default";
  className?: string;
}

const STATUS_STYLE: Record<
  LubricantSaleStatus,
  { label: string; icon: React.ComponentType<{ className?: string }>; classes: string }
> = {
  Draft: {
    label: "Draft",
    icon: FileEdit,
    classes:
      "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700",
  },
  Submitted: {
    label: "Submitted",
    icon: Clock,
    classes:
      "bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
  },
  Verified: {
    label: "Verified",
    icon: CheckCircle2,
    classes:
      "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
  },
  Returned: {
    label: "Returned",
    icon: RotateCcw,
    classes:
      "bg-rose-50 text-rose-800 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800",
  },
};

export function LubricantStatusBadge({
  status,
  size = "default",
  className,
}: LubricantStatusBadgeProps) {
  const cfg = STATUS_STYLE[status] || STATUS_STYLE.Draft;
  const Icon = cfg.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center font-medium rounded-full border select-none",
        size === "sm" ? "text-xs px-2 py-0.5 gap-1" : "text-xs px-2.5 py-0.5 gap-1.5",
        cfg.classes,
        className
      )}
    >
      <Icon className={size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5"} />
      <span>{cfg.label}</span>
    </span>
  );
}
