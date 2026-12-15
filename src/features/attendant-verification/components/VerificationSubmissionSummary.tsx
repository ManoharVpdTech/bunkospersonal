"use client";

import * as React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Gauge,
  Droplets,
  IndianRupee,
  ChevronRight,
  ClipboardCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { SubmissionSummaryItem } from "../hooks/usePumpAttendantVerificationStatus";

interface VerificationSubmissionSummaryProps {
  items: SubmissionSummaryItem[];
  className?: string;
}

const itemIconMap: Record<string, React.ElementType> = {
  "opening-readings": Gauge,
  "fuel-dispensing": Droplets,
  "sales-collection": IndianRupee,
  "closing-readings": Gauge,
};

export function VerificationSubmissionSummary({
  items,
  className,
}: VerificationSubmissionSummaryProps) {
  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold tracking-tight flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-primary" />
            Submitted Operational Records
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Component verification readiness of the active shift submission
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {items.map((item) => {
          const Icon = itemIconMap[item.id] || ClipboardCheck;
          const isComplete = item.statusVariant === "complete";
          const isWarning = item.statusVariant === "warning";

          return (
            <Card
              key={item.id}
              className="border-border hover:border-primary/40 transition-colors flex flex-col justify-between"
            >
              <CardHeader className="p-4 pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={cn(
                        "flex h-8 w-8 items-center justify-center rounded-md border",
                        isComplete
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800"
                          : isWarning
                          ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800"
                          : "bg-muted text-muted-foreground border-border"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <CardTitle className="text-xs sm:text-sm font-semibold text-foreground">
                        {item.title}
                      </CardTitle>
                      <p className="text-xs text-muted-foreground font-mono mt-0.5">
                        {item.count > 0 ? `${item.count} Record(s)` : "0 Records"}
                      </p>
                    </div>
                  </div>

                  <Badge
                    variant="outline"
                    className={cn(
                      "text-xs font-semibold shrink-0 gap-1",
                      isComplete
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                        : isWarning
                        ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                        : "border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    )}
                  >
                    {isComplete ? (
                      <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    ) : isWarning ? (
                      <AlertCircle className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                    ) : (
                      <Clock className="h-3 w-3 text-slate-500" />
                    )}
                    {item.statusText}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="p-4 pt-1 flex items-center justify-between gap-2 border-t border-border/40 mt-2 bg-muted/15">
                <p className="text-xs text-muted-foreground truncate">{item.description}</p>
                <Button variant="ghost" size="sm" className="h-7 px-2 text-xs gap-1 shrink-0" asChild>
                  <Link href={item.href}>
                    View
                    <ChevronRight className="h-3 w-3" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
