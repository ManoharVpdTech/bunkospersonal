import * as React from "react";
import { MeterReadingStatus } from "@/types/meter-reading";
import {
  FileEdit,
  Clock,
  Search,
  CheckCheck,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface MeterReadingStatusBadgeProps {
  status: MeterReadingStatus;
  showIcon?: boolean;
  size?: "sm" | "default";
  className?: string;
}

export function MeterReadingStatusBadge({
  status,
  showIcon = true,
  size = "default",
  className,
}: MeterReadingStatusBadgeProps) {
  switch (status) {
    case "Draft":
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1 font-medium rounded-md border select-none",
            "bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-900/50 dark:text-slate-300 dark:border-slate-800",
            size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs",
            className
          )}
        >
          {showIcon && <FileEdit className={size === "sm" ? "h-3 w-3 text-slate-500" : "h-3.5 w-3.5 text-slate-500"} />}
          <span>Draft</span>
        </span>
      );

    case "Submitted":
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1 font-medium rounded-md border select-none",
            "bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60",
            size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs",
            className
          )}
        >
          {showIcon && <Clock className={size === "sm" ? "h-3 w-3 text-amber-600 dark:text-amber-400" : "h-3.5 w-3.5 text-amber-600 dark:text-amber-400"} />}
          <span>Submitted</span>
        </span>
      );

    case "Under Verification":
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1 font-medium rounded-md border select-none",
            "bg-purple-50 text-purple-800 border-purple-200/80 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800/60",
            size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs",
            className
          )}
        >
          {showIcon && <Search className={size === "sm" ? "h-3 w-3 text-purple-600 dark:text-purple-400" : "h-3.5 w-3.5 text-purple-600 dark:text-purple-400"} />}
          <span>Under Verification</span>
        </span>
      );

    case "Verified":
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1 font-medium rounded-md border select-none shadow-2xs",
            "bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-700",
            size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs",
            className
          )}
        >
          {showIcon && <CheckCheck className={size === "sm" ? "h-3 w-3 text-emerald-600 dark:text-emerald-400" : "h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"} />}
          <span>Verified</span>
        </span>
      );

    case "Returned":
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1 font-medium rounded-md border select-none",
            "bg-rose-50 text-rose-800 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60",
            size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs",
            className
          )}
        >
          {showIcon && <RotateCcw className={size === "sm" ? "h-3 w-3 text-rose-600 dark:text-rose-400" : "h-3.5 w-3.5 text-rose-600 dark:text-rose-400"} />}
          <span>Returned</span>
        </span>
      );

    default:
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1 font-medium rounded-md border bg-muted text-muted-foreground border-border",
            size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs",
            className
          )}
        >
          <span>{status}</span>
        </span>
      );
  }
}
