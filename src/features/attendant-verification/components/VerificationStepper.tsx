"use client";

import * as React from "react";
import { Check, Clock, AlertTriangle, CheckCircle2, Lock, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { VerificationStage } from "../hooks/usePumpAttendantVerificationStatus";

interface VerificationStepperProps {
  stage: VerificationStage;
  className?: string;
}

interface StepItem {
  id: string;
  label: string;
  sublabel?: string;
  status: "complete" | "current" | "upcoming" | "warning";
  icon: React.ElementType;
}

export function VerificationStepper({ stage, className }: VerificationStepperProps) {
  const steps = React.useMemo<StepItem[]>(() => {
    if (stage === "RETURNED") {
      return [
        {
          id: "open",
          label: "Shift Open",
          sublabel: "Operations recorded",
          status: "complete",
          icon: Check,
        },
        {
          id: "submitted",
          label: "Submitted",
          sublabel: "Awaiting review",
          status: "complete",
          icon: Check,
        },
        {
          id: "review",
          label: "Under Review",
          sublabel: "Manager evaluated",
          status: "complete",
          icon: Check,
        },
        {
          id: "returned",
          label: "Returned",
          sublabel: "Corrections needed",
          status: "warning",
          icon: AlertTriangle,
        },
        {
          id: "verified",
          label: "Verified",
          sublabel: "Pending resubmission",
          status: "upcoming",
          icon: CheckCircle2,
        },
      ];
    }

    // Standard lifecycle: Open -> Submitted -> Under Verification -> Verified -> Closed
    const isSubmittedComplete = stage === "UNDER_VERIFICATION" || stage === "VERIFIED" || stage === "CLOSED";
    const isReviewComplete = stage === "VERIFIED" || stage === "CLOSED";
    const isVerifiedComplete = stage === "CLOSED";

    return [
      {
        id: "open",
        label: "Shift Open",
        sublabel: "Completed",
        status: "complete",
        icon: Check,
      },
      {
        id: "submitted",
        label: "Submitted",
        sublabel: stage === "SUBMITTED" ? "In queue" : "Completed",
        status: stage === "SUBMITTED" ? "current" : isSubmittedComplete ? "complete" : "upcoming",
        icon: stage === "SUBMITTED" ? ArrowUpRight : Check,
      },
      {
        id: "under-verification",
        label: "Under Review",
        sublabel: stage === "UNDER_VERIFICATION" ? "In progress" : isReviewComplete ? "Completed" : "Pending",
        status:
          stage === "UNDER_VERIFICATION" ? "current" : isReviewComplete ? "complete" : "upcoming",
        icon: stage === "UNDER_VERIFICATION" ? Clock : Check,
      },
      {
        id: "verified",
        label: "Verified",
        sublabel: stage === "VERIFIED" ? "Approved" : isVerifiedComplete ? "Completed" : "Pending",
        status: stage === "VERIFIED" ? "current" : isVerifiedComplete ? "complete" : "upcoming",
        icon: CheckCircle2,
      },
      {
        id: "closed",
        label: "Closed",
        sublabel: stage === "CLOSED" ? "Finalized" : "Archived",
        status: stage === "CLOSED" ? "current" : "upcoming",
        icon: Lock,
      },
    ];
  }, [stage]);

  return (
    <div className={cn("w-full bg-card rounded-lg border border-border p-4", className)}>
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-xs font-semibold text-muted-foreground tracking-normal">
          Verification Workflow
        </h4>
        <span className="text-xs font-mono text-muted-foreground">
          Step {steps.findIndex((s) => s.status === "current" || s.status === "warning") + 1} of {steps.length}
        </span>
      </div>

      {/* Stepper track */}
      <div className="relative">
        {/* Connecting line */}
        <div
          className="hidden sm:block absolute top-4 left-6 right-6 h-0.5 bg-muted -z-0"
          aria-hidden="true"
        />

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 sm:gap-2">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            const isComplete = step.status === "complete";
            const isCurrent = step.status === "current";
            const isWarning = step.status === "warning";
            const isUpcoming = step.status === "upcoming";

            return (
              <div
                key={step.id}
                className={cn(
                  "flex sm:flex-col items-center sm:items-center text-left sm:text-center gap-3 sm:gap-1.5 p-2 rounded-md transition-colors",
                  isCurrent && "bg-primary/5 sm:bg-transparent",
                  isWarning && "bg-destructive/5 sm:bg-transparent"
                )}
              >
                {/* Step indicator node */}
                <div
                  className={cn(
                    "relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold z-10 transition-colors",
                    isComplete &&
                      "bg-emerald-500 border-emerald-600 text-white dark:bg-emerald-600",
                    isCurrent &&
                      "bg-primary border-primary text-primary-foreground ring-4 ring-primary/20",
                    isWarning &&
                      "bg-amber-500 border-amber-600 text-white ring-4 ring-amber-500/20 animate-pulse",
                    isUpcoming &&
                      "bg-muted border-border text-muted-foreground opacity-60"
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>

                {/* Step labels */}
                <div className="flex-1 min-w-0 sm:w-full">
                  <p
                    className={cn(
                      "text-xs font-semibold leading-tight truncate",
                      isCurrent && "text-primary dark:text-primary-foreground font-semibold",
                      isWarning && "text-amber-600 dark:text-amber-400 font-semibold",
                      isComplete && "text-foreground",
                      isUpcoming && "text-muted-foreground"
                    )}
                  >
                    {step.label}
                  </p>
                  {step.sublabel && (
                    <p className="text-xs text-muted-foreground leading-tight mt-0.5 truncate">
                      {step.sublabel}
                    </p>
                  )}
                </div>

                {/* Mobile connection hint */}
                {idx < steps.length - 1 && (
                  <div className="sm:hidden text-muted-foreground/40 text-xs shrink-0 pr-1">
                    ↓
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
