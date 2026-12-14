import * as React from "react";
import { ShiftStatus } from "@/types/shift";
import {
  Calendar,
  ArrowUpRight,
  Search,
  CheckCheck,
  Lock,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ShiftStatusBadgeProps {
  status: ShiftStatus;
  showIcon?: boolean;
  size?: "sm" | "default";
  className?: string;
}

export function ShiftStatusBadge({
  status,
  showIcon = true,
  size = "default",
  className,
}: ShiftStatusBadgeProps) {
  switch (status) {
    case "Scheduled":
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1.5 font-medium rounded-md border select-none",
            "bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/60",
            size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs",
            className
          )}
        >
          {showIcon && <Calendar className={size === "sm" ? "h-3 w-3 text-blue-600 dark:text-blue-400" : "h-3.5 w-3.5 text-blue-600 dark:text-blue-400"} />}
          <span>Scheduled</span>
        </span>
      );

    case "Open":
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1.5 font-semibold rounded-md border select-none shadow-2xs",
            "bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-700",
            size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs",
            className
          )}
        >
          {showIcon && (
            <span className="relative flex h-2 w-2">
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600 dark:bg-emerald-400"></span>
            </span>
          )}
          <span>Open (Live)</span>
        </span>
      );

    case "Submitted":
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1.5 font-medium rounded-md border select-none",
            "bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60",
            size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs",
            className
          )}
        >
          {showIcon && <ArrowUpRight className={size === "sm" ? "h-3 w-3 text-amber-600 dark:text-amber-400" : "h-3.5 w-3.5 text-amber-600 dark:text-amber-400"} />}
          <span>Submitted</span>
        </span>
      );

    case "Under Verification":
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1.5 font-medium rounded-md border select-none",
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
            "inline-flex items-center gap-1.5 font-medium rounded-md border select-none",
            "bg-teal-50 text-teal-800 border-teal-200/80 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800/60",
            size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs",
            className
          )}
        >
          {showIcon && <CheckCheck className={size === "sm" ? "h-3 w-3 text-teal-600 dark:text-teal-400" : "h-3.5 w-3.5 text-teal-600 dark:text-teal-400"} />}
          <span>Verified</span>
        </span>
      );

    case "Closed":
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1.5 font-medium rounded-md border select-none",
            "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700",
            size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs",
            className
          )}
        >
          {showIcon && <Lock className={size === "sm" ? "h-3 w-3 text-slate-500" : "h-3.5 w-3.5 text-slate-500"} />}
          <span>Closed</span>
        </span>
      );

    case "Cancelled":
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1.5 font-medium rounded-md border select-none",
            "bg-rose-50 text-rose-800 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60",
            size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs",
            className
          )}
        >
          {showIcon && <XCircle className={size === "sm" ? "h-3 w-3 text-rose-600 dark:text-rose-400" : "h-3.5 w-3.5 text-rose-600 dark:text-rose-400"} />}
          <span>Cancelled</span>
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
