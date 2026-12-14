import * as React from "react";
import { UserRole } from "@/types/common";
import { Shield, UserCheck, Fuel, UserX } from "lucide-react";
import { cn } from "@/lib/utils";

interface RoleBadgeProps {
  role: UserRole;
  showIcon?: boolean;
  className?: string;
  size?: "sm" | "default";
}

export function RoleBadge({
  role,
  showIcon = true,
  className,
  size = "default",
}: RoleBadgeProps) {
  switch (role) {
    case "DEALER_OWNER":
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1.5 font-medium rounded-md border select-none",
            "bg-purple-50 text-purple-700 border-purple-200/80 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800/60",
            size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs",
            className
          )}
        >
          {showIcon && <Shield className={size === "sm" ? "h-3 w-3 text-purple-600 dark:text-purple-400" : "h-3.5 w-3.5 text-purple-600 dark:text-purple-400"} />}
          <span>Dealer / Owner</span>
        </span>
      );

    case "STATION_MANAGER":
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1.5 font-medium rounded-md border select-none",
            "bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60",
            size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs",
            className
          )}
        >
          {showIcon && <UserCheck className={size === "sm" ? "h-3 w-3 text-blue-600 dark:text-blue-400" : "h-3.5 w-3.5 text-blue-600 dark:text-blue-400"} />}
          <span>Station Manager</span>
        </span>
      );

    case "PUMP_OPERATOR":
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1.5 font-medium rounded-md border select-none",
            "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60",
            size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs",
            className
          )}
        >
          {showIcon && <Fuel className={size === "sm" ? "h-3 w-3 text-emerald-600 dark:text-emerald-400" : "h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"} />}
          <span>Pump Attendant / Operator</span>
        </span>
      );

    default:
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1 font-medium rounded-md border select-none bg-muted text-muted-foreground border-border",
            size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs",
            className
          )}
        >
          {showIcon && <UserX className="h-3 w-3" />}
          <span>{role}</span>
        </span>
      );
  }
}
