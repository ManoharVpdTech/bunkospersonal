"use client";

import * as React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/status/StatusBadge";
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Lock,
  Search,
  ArrowUpRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { VerificationStage } from "../hooks/usePumpAttendantVerificationStatus";
import { BunkOSStatus } from "@/types/common";

interface VerificationStatusCardProps {
  stage: VerificationStage;
  submittedAt?: string;
  verifiedAt?: string;
  managerName?: string;
  className?: string;
}

interface StatusCardMeta {
  badgeStatus: BunkOSStatus;
  badgeLabel: string;
  title: string;
  headline: string;
  description: string;
  icon: React.ElementType;
  containerClass: string;
  iconBgClass: string;
  iconColorClass: string;
}

export function VerificationStatusCard({
  stage,
  submittedAt,
  verifiedAt,
  managerName,
  className,
}: VerificationStatusCardProps) {
  const meta = React.useMemo<StatusCardMeta>(() => {
    switch (stage) {
      case "SUBMITTED":
        return {
          badgeStatus: "Pending",
          badgeLabel: "Submitted",
          title: "Submitted",
          headline: "Shift submitted successfully",
          description: "Waiting for Station Manager verification.",
          icon: ArrowUpRight,
          containerClass: "border-status-pending-border bg-status-pending-bg/40 text-foreground",
          iconBgClass: "bg-amber-100 dark:bg-amber-950/60",
          iconColorClass: "text-amber-700 dark:text-amber-400",
        };

      case "UNDER_VERIFICATION":
        return {
          badgeStatus: "In Progress",
          badgeLabel: "Under Verification",
          title: "Under Verification",
          headline: "Under Manager Review",
          description: "Your shift is currently being reviewed by the Station Manager.",
          icon: Search,
          containerClass: "border-sky-200 bg-sky-50/50 text-foreground dark:border-sky-800 dark:bg-sky-950/30",
          iconBgClass: "bg-sky-100 dark:bg-sky-900/50",
          iconColorClass: "text-sky-700 dark:text-sky-400",
        };

      case "RETURNED":
        return {
          badgeStatus: "Warning",
          badgeLabel: "Returned",
          title: "Returned for Correction",
          headline: "Corrections required",
          description: "The Station Manager returned this shift for correction.",
          icon: AlertTriangle,
          containerClass: "border-status-warning-border bg-status-warning-bg/40 text-foreground",
          iconBgClass: "bg-amber-100 dark:bg-amber-950/60",
          iconColorClass: "text-amber-700 dark:text-amber-400",
        };

      case "VERIFIED":
        return {
          badgeStatus: "Approved",
          badgeLabel: "Verified",
          title: "Verified",
          headline: "Shift verified successfully",
          description: "No further action is required.",
          icon: CheckCircle2,
          containerClass: "border-status-active-border bg-status-active-bg/40 text-foreground",
          iconBgClass: "bg-emerald-100 dark:bg-emerald-950/60",
          iconColorClass: "text-emerald-700 dark:text-emerald-400",
        };

      case "CLOSED":
        return {
          badgeStatus: "Completed",
          badgeLabel: "Closed",
          title: "Closed",
          headline: "Shift completed and closed",
          description: "Operational cycle finalized. Records archived.",
          icon: Lock,
          containerClass: "border-border bg-muted/40 text-foreground",
          iconBgClass: "bg-slate-100 dark:bg-slate-800",
          iconColorClass: "text-slate-700 dark:text-slate-300",
        };

      default:
        return {
          badgeStatus: "Inactive",
          badgeLabel: "Pending",
          title: "Pending",
          headline: "Awaiting shift submission",
          description: "Submit your shift to start the verification process.",
          icon: Clock,
          containerClass: "border-border bg-card",
          iconBgClass: "bg-muted",
          iconColorClass: "text-muted-foreground",
        };
    }
  }, [stage]);

  const Icon = meta.icon;

  return (
    <Card className={cn("border shadow-sm overflow-hidden", meta.containerClass, className)}>
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start gap-4">
          <div
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border/40 shadow-2xs",
              meta.iconBgClass,
              meta.iconColorClass
            )}
          >
            <Icon className="h-5 w-5" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <span className="text-xs font-semibold tracking-wide uppercase text-muted-foreground">
                Verification State
              </span>
              <StatusBadge status={meta.badgeStatus} size="sm" />
            </div>

            <h3 className="text-base sm:text-lg font-semibold tracking-tight text-foreground">
              {meta.headline}
            </h3>

            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 leading-relaxed">
              {meta.description}
            </p>

            {(submittedAt || verifiedAt || managerName) && (
              <div className="mt-3 pt-3 border-t border-border/50 flex flex-wrap gap-x-6 gap-y-1.5 text-xs text-muted-foreground">
                {submittedAt && (
                  <div>
                    <span className="font-medium text-foreground">Submitted: </span>
                    <span>
                      {new Date(submittedAt).toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                )}
                {verifiedAt && (
                  <div>
                    <span className="font-medium text-foreground">Verified: </span>
                    <span>
                      {new Date(verifiedAt).toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                )}
                {managerName && (stage === "VERIFIED" || stage === "UNDER_VERIFICATION" || stage === "RETURNED") && (
                  <div>
                    <span className="font-medium text-foreground">
                      {stage === "VERIFIED" ? "Verified By: " : "Reviewer: "}
                    </span>
                    <span>{managerName}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
