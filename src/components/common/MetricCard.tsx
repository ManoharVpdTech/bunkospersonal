import * as React from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { MetricCardProps } from "@/types/common";
import { cn } from "@/lib/utils";

export function MetricCard({
  title,
  value,
  secondaryValue,
  change,
  icon,
  badge,
  footer,
  className,
}: MetricCardProps) {
  return (
    <Card className={cn("overflow-hidden border-border bg-card transition-all hover:border-border/80 h-full flex flex-col", className)}>
      <CardContent className="p-4 flex flex-col flex-1">
        {/* Header: Title and Icon */}
        <div className="flex items-start justify-between gap-2 min-h-[32px] mb-2">
          <p
            className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground line-clamp-1 leading-snug"
            title={title}
          >
            {title}
          </p>
          {icon && (
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground [&_svg]:h-3.5 [&_svg]:w-3.5">
              {icon}
            </div>
          )}
        </div>

        {/* Primary Metric Value */}
        <div className="text-xl sm:text-2xl font-bold tracking-tight text-foreground font-mono tabular-nums leading-tight whitespace-nowrap min-h-[32px] flex items-center">
          {value}
        </div>

        {/* Supporting Information (Dedicated Row) */}
        <div className="mt-1 min-h-[18px]">
          {secondaryValue ? (
            <p className="text-[11px] font-medium text-muted-foreground truncate" title={secondaryValue}>
              {secondaryValue}
            </p>
          ) : null}
        </div>

        {/* Footer / Status Badge (Pinned to Bottom) */}
        {(change || badge || footer) && (
          <div className="mt-auto pt-2.5 border-t border-border/40 min-h-[30px] flex items-center justify-between text-xs text-muted-foreground">
            {change ? (
              <div className="flex items-center gap-1">
                <span
                  className={cn(
                    "inline-flex items-center font-semibold text-[11px]",
                    change.trend === "up" && "text-emerald-600 dark:text-emerald-400",
                    change.trend === "down" && "text-rose-600 dark:text-rose-400",
                    change.trend === "neutral" && "text-muted-foreground"
                  )}
                >
                  {change.trend === "up" && <ArrowUpRight className="h-3 w-3 mr-0.5" />}
                  {change.trend === "down" && <ArrowDownRight className="h-3 w-3 mr-0.5" />}
                  {change.trend === "neutral" && <Minus className="h-3 w-3 mr-0.5" />}
                  {change.value > 0 ? `+${change.value}%` : `${change.value}%`}
                </span>
                {change.label && (
                  <span className="text-[10px] text-muted-foreground truncate max-w-[85px]" title={change.label}>
                    {change.label}
                  </span>
                )}
              </div>
            ) : (
              <div />
            )}

            {badge && (
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider shrink-0",
                  badge.variant === "success" && "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
                  badge.variant === "warning" && "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
                  badge.variant === "error" && "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300",
                  badge.variant === "info" && "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
                  (!badge.variant || badge.variant === "neutral") && "bg-muted text-muted-foreground"
                )}
              >
                {badge.text}
              </span>
            )}

            {footer && <div className="w-full">{footer}</div>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
