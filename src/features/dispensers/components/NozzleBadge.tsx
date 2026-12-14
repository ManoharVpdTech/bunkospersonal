"use client";

import * as React from "react";
import { FuelTypeRef } from "@/types/dispenser";
import { cn } from "@/lib/utils";

interface NozzleBadgeProps {
  fuelType: FuelTypeRef;
  className?: string;
  size?: "sm" | "default";
}

const variantStyles: Record<FuelTypeRef["badgeVariant"], string> = {
  petrol:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800",
  diesel:
    "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800",
  premium:
    "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800",
  cng:
    "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800",
  lpg:
    "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800",
};

export function NozzleBadge({
  fuelType,
  className,
  size = "default",
}: NozzleBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center font-medium rounded-full border font-mono select-none tracking-tight",
        size === "sm" ? "text-xs px-2 py-0.5" : "text-xs px-2.5 py-0.5",
        variantStyles[fuelType.badgeVariant] || "bg-muted text-muted-foreground border-border",
        className
      )}
    >
      <span className="font-semibold mr-1">{fuelType.code}</span>
      <span className="opacity-80 text-xs hidden sm:inline">({fuelType.name.split(" ")[0]})</span>
    </span>
  );
}
