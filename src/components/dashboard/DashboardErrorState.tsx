"use client";

import * as React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

interface DashboardErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export function DashboardErrorState({
  message = "Check your connection and try again. If the problem continues, contact your station manager.",
  onRetry,
}: DashboardErrorStateProps) {
  return (
    <div className="py-8">
      <Alert variant="destructive" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5">
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 mt-0.5 shrink-0" />
          <div className="space-y-1">
            <AlertTitle className="text-sm font-semibold">Couldn’t load the dashboard</AlertTitle>
            <AlertDescription className="text-xs">{message}</AlertDescription>
          </div>
        </div>

        {onRetry && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="shrink-0 gap-1.5 text-xs border-destructive/40 hover:bg-destructive/10"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Try again</span>
          </Button>
        )}
      </Alert>
    </div>
  );
}
