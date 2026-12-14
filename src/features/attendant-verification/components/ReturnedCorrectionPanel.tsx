"use client";

import * as React from "react";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertTriangle,
  Gauge,
  Droplets,
  IndianRupee,
  ChevronRight,
  Send,
  MessageSquareWarning,
  User,
  Clock,
} from "lucide-react";
import Link from "next/link";
import { ROUTES } from "@/lib/constants/routes";
import { format } from "date-fns";

interface ReturnedCorrectionPanelProps {
  reason: string;
  returnedAt?: string;
  managerName?: string;
  className?: string;
}

export function ReturnedCorrectionPanel({
  reason,
  returnedAt,
  managerName,
  className,
}: ReturnedCorrectionPanelProps) {
  // Correction workflow shortcuts
  const correctionActions = [
    {
      label: "Correct Opening Readings",
      description: "Review and re-record initial pump meter values",
      href: ROUTES.ATTENDANT.METER_READINGS,
      icon: Gauge,
    },
    {
      label: "Correct Fuel Dispensing",
      description: "Fix nozzle volume delivery logs or attributions",
      href: ROUTES.ATTENDANT.FUEL_DISPENSING,
      icon: Droplets,
    },
    {
      label: "Correct Sales & Payment",
      description: "Adjust cash, POS slips, or UPI collection counts",
      href: ROUTES.ATTENDANT.SALES,
      icon: IndianRupee,
    },
    {
      label: "Correct Closing Readings",
      description: "Update final shift nozzle meter counters",
      href: ROUTES.ATTENDANT.METER_READINGS + "/closing",
      icon: Gauge,
    },
  ];

  return (
    <Card
      className={`border-status-warning-border bg-status-warning-bg/30 shadow-sm ${className || ""}`}
    >
      <CardHeader className="pb-3 border-b border-status-warning-border/50">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base font-semibold flex items-center gap-2 text-amber-900 dark:text-amber-300">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0" />
            Corrections Required by Station Manager
          </CardTitle>
          <Badge
            variant="outline"
            className="border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-300 text-xs font-semibold"
          >
            Returned for Correction
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground mt-2">
          {managerName && (
            <span className="flex items-center gap-1.5 font-medium text-foreground">
              <User className="h-3.5 w-3.5 text-muted-foreground" />
              Returned by: {managerName}
            </span>
          )}
          {returnedAt && (
            <span className="flex items-center gap-1.5 font-mono text-muted-foreground">
              <Clock className="h-3.5 w-3.5 text-muted-foreground" />
              {format(new Date(returnedAt), "dd MMM yyyy, HH:mm")}
            </span>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-4 space-y-4">
        {/* Manager feedback notice */}
        <div className="rounded-lg border border-amber-200/80 bg-background/80 p-3.5 dark:border-amber-900/60 dark:bg-card">
          <div className="flex items-start gap-2.5">
            <MessageSquareWarning className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-xs font-semibold text-foreground">Manager Note / Instructions</p>
              <p className="text-xs text-muted-foreground leading-relaxed italic">
                &ldquo;{reason}&rdquo;
              </p>
            </div>
          </div>
        </div>

        {/* Clear instruction */}
        <p className="text-xs text-muted-foreground leading-relaxed">
          Please make the necessary adjustments in the appropriate workflow below. After updating the
          data, proceed to the <strong>Shift Submission</strong> view to resubmit your shift for review.
        </p>

        {/* Quick Correction Links */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {correctionActions.map((action) => {
            const Icon = action.icon;
            return (
              <Button
                key={action.label}
                variant="outline"
                className="h-auto justify-start p-3 bg-card hover:bg-muted/50 border-border text-left group"
                asChild
              >
                <Link href={action.href}>
                  <div className="flex items-center gap-3 w-full">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-foreground group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                        {action.label}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {action.description}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </Link>
              </Button>
            );
          })}
        </div>
      </CardContent>

      <CardFooter className="pt-2 pb-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-status-warning-border/50">
        <span className="text-xs text-muted-foreground">
          Corrections saved in module pages update your shift automatically.
        </span>
        <Button size="sm" asChild className="gap-1.5 shrink-0">
          <Link href={ROUTES.ATTENDANT.SHIFT_SUBMISSION}>
            <Send className="h-3.5 w-3.5" />
            Proceed to Shift Submission
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
