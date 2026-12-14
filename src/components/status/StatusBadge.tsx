import * as React from "react";
import {
  CheckCircle2,
  Clock,
  Check,
  XCircle,
  AlertTriangle,
  AlertCircle,
  CalendarX,
  Hourglass,
  Loader2,
  MinusCircle,
  XOctagon,
} from "lucide-react";
import { BunkOSStatus } from "@/types/common";
import { cn } from "@/lib/utils";

interface StatusBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  status: BunkOSStatus;
  showIcon?: boolean;
  size?: "sm" | "default" | "lg";
}

interface StatusConfig {
  icon: React.ComponentType<{ className?: string }>;
  classes: string;
  iconClasses: string;
}

const statusConfigurations: Record<BunkOSStatus, StatusConfig> = {
  Active: {
    icon: CheckCircle2,
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
    iconClasses: "text-emerald-600 dark:text-emerald-400",
  },
  Inactive: {
    icon: MinusCircle,
    classes: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700",
    iconClasses: "text-slate-500 dark:text-slate-400",
  },
  Pending: {
    icon: Clock,
    classes: "bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
    iconClasses: "text-amber-600 dark:text-amber-400",
  },
  Approved: {
    icon: Check,
    classes: "bg-teal-50 text-teal-800 border-teal-200/80 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800",
    iconClasses: "text-teal-600 dark:text-teal-400",
  },
  Rejected: {
    icon: XCircle,
    classes: "bg-rose-50 text-rose-800 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800",
    iconClasses: "text-rose-600 dark:text-rose-400",
  },
  Completed: {
    icon: CheckCircle2,
    classes: "bg-blue-50 text-blue-800 border-blue-200/80 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800",
    iconClasses: "text-blue-600 dark:text-blue-400",
  },
  Failed: {
    icon: XOctagon,
    classes: "bg-red-50 text-red-800 border-red-200/80 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800",
    iconClasses: "text-red-600 dark:text-red-400",
  },
  Warning: {
    icon: AlertTriangle,
    classes: "bg-orange-50 text-orange-800 border-orange-200/80 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800",
    iconClasses: "text-orange-600 dark:text-orange-400",
  },
  Expired: {
    icon: CalendarX,
    classes: "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800/60 dark:text-zinc-300 dark:border-zinc-700",
    iconClasses: "text-zinc-500 dark:text-zinc-400",
  },
  Overdue: {
    icon: AlertCircle,
    classes: "bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-700 font-semibold",
    iconClasses: "text-rose-700 dark:text-rose-300",
  },
  "In Progress": {
    icon: Loader2,
    classes: "bg-sky-50 text-sky-800 border-sky-200/80 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800",
    iconClasses: "text-sky-600 dark:text-sky-400",
  },
};

const sizeClasses = {
  sm: "text-xs px-2 py-0.5 gap-1",
  default: "text-xs px-2.5 py-0.5 gap-1.5",
  lg: "text-sm px-3 py-1 gap-2",
};

const iconSizes = {
  sm: "h-3 w-3",
  default: "h-3.5 w-3.5",
  lg: "h-4 w-4",
};

export function StatusBadge({
  status,
  showIcon = true,
  size = "default",
  className,
  ...props
}: StatusBadgeProps) {
  const config = statusConfigurations[status] || {
    icon: Hourglass,
    classes: "bg-slate-100 text-slate-700 border-slate-200",
    iconClasses: "text-slate-500",
  };

  const Icon = config.icon;
  const isSpinning = status === "In Progress";

  return (
    <span
      className={cn(
        "inline-flex items-center font-medium rounded-full border shadow-2xs select-none transition-colors",
        sizeClasses[size],
        config.classes,
        className
      )}
      {...props}
    >
      {showIcon && (
        <Icon
          className={cn(
            iconSizes[size],
            config.iconClasses,
            isSpinning && "animate-spin"
          )}
          aria-hidden="true"
        />
      )}
      <span>{status}</span>
    </span>
  );
}
