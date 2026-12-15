"use client";

import * as React from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { InventoryAdjustmentRequest } from "@/types/inventory";
import { FuelStation } from "@/types/station";
import { FuelTank } from "@/types/tank";
import { ManagedUser } from "@/types/user";
import {
  SlidersHorizontal,
  CheckCircle2,
  XCircle,
  Clock,
  Building2,
  Fuel,
  User,
  Calendar,
  AlertCircle,
  Loader2,
} from "lucide-react";

interface InventoryAdjustmentRequestsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  adjustmentRequests: InventoryAdjustmentRequest[];
  stationMap: Map<string, FuelStation>;
  tankMap: Map<string, FuelTank>;
  userMap: Map<string, ManagedUser>;
  onApprove: (id: string, notes?: string) => Promise<void>;
  onReject: (id: string, notes?: string) => Promise<void>;
  isDealer: boolean;
  isManager: boolean;
  isMutating?: boolean;
}

export function InventoryAdjustmentRequestsSheet({
  open,
  onOpenChange,
  adjustmentRequests,
  stationMap,
  tankMap,
  userMap,
  onApprove,
  onReject,
  isDealer,
  isManager,
  isMutating = false,
}: InventoryAdjustmentRequestsSheetProps) {
  const [selectedReqId, setSelectedReqId] = React.useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = React.useState<string>("");
  const [actionError, setActionError] = React.useState<string | null>(null);

  const canApprove = isDealer || isManager;

  const handleApprove = async (id: string) => {
    try {
      setActionError(null);
      await onApprove(id, reviewNotes);
      setSelectedReqId(null);
      setReviewNotes("");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to approve adjustment.";
      setActionError(msg);
    }
  };

  const handleReject = async (id: string) => {
    try {
      setActionError(null);
      await onReject(id, reviewNotes);
      setSelectedReqId(null);
      setReviewNotes("");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to reject adjustment.";
      setActionError(msg);
    }
  };

  const getStatusBadge = (status: InventoryAdjustmentRequest["status"]) => {
    switch (status) {
      case "Approved":
        return (
          <Badge
            variant="outline"
            className="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          >
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Approved
          </Badge>
        );
      case "Rejected":
        return (
          <Badge
            variant="outline"
            className="border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400"
          >
            <XCircle className="h-3 w-3 mr-1" />
            Rejected
          </Badge>
        );
      case "Pending":
        return (
          <Badge
            variant="outline"
            className="border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold"
          >
            <Clock className="h-3 w-3 mr-1" />
            Pending Review
          </Badge>
        );
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader className="pb-4 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div>
              <SheetTitle className="text-lg">Physical Stock Adjustments</SheetTitle>
              <SheetDescription className="text-xs">
                Audit ledger of physical stock calibration, temperature expansion, and audit adjustments.
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {actionError && (
          <div className="flex items-center gap-2 p-3 my-4 bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs rounded-md">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        <div className="flex flex-col gap-4 py-6">
          {adjustmentRequests.length === 0 ? (
            <div className="text-center py-12 border border-dashed rounded-lg">
              <p className="text-sm font-medium text-foreground">No adjustment requests</p>
              <p className="text-xs text-muted-foreground mt-1">
                No physical stock adjustment requests have been recorded yet.
              </p>
            </div>
          ) : (
            adjustmentRequests.map((req) => {
              const station = stationMap.get(req.stationId);
              const tank = tankMap.get(req.tankId);
              const requester = userMap.get(req.requestedBy);
              const reviewer = req.reviewedBy ? userMap.get(req.reviewedBy) : null;
              const isSelected = selectedReqId === req.id;

              return (
                <div
                  key={req.id}
                  className={`rounded-lg border p-4 flex flex-col gap-3 transition-colors ${
                    req.status === "Pending"
                      ? "border-amber-500/40 bg-amber-500/5 shadow-sm"
                      : "border-border bg-card"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground text-sm flex items-center gap-1">
                          <Fuel className="h-4 w-4 text-primary" />
                          {tank?.tankNumber || req.tankId}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          • {req.fuelType.name}
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        <Building2 className="h-3 w-3" />
                        {station?.name || req.stationId}
                      </span>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      {getStatusBadge(req.status)}
                      <span
                        className={`font-mono text-sm font-semibold ${
                          req.adjustmentQuantity > 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {req.adjustmentQuantity > 0
                          ? `+${req.adjustmentQuantity.toLocaleString()}`
                          : req.adjustmentQuantity.toLocaleString()}{" "}
                        L
                      </span>
                    </div>
                  </div>

                  {/* Reason & Notes */}
                  <div className="p-3 bg-muted/40 rounded border border-border/50 text-xs flex flex-col gap-1.5">
                    <div className="flex items-center justify-between font-medium">
                      <span className="text-muted-foreground">Category:</span>
                      <span className="text-foreground">{req.reason}</span>
                    </div>
                    <p className="text-foreground italic">{req.notes}</p>
                  </div>

                  {/* Timeline info */}
                  <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground pt-1 border-t border-border/50">
                    <div className="flex items-center gap-1">
                      <User className="h-3 w-3" />
                      <span>Req: {requester?.fullName || req.requestedBy}</span>
                    </div>
                    <div className="flex items-center gap-1 justify-end">
                      <Calendar className="h-3 w-3" />
                      <span>{new Date(req.requestedAt).toLocaleDateString("en-IN")}</span>
                    </div>

                    {req.reviewedBy && (
                      <>
                        <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Rev: {reviewer?.fullName || req.reviewedBy}</span>
                        </div>
                        <div className="flex items-center gap-1 justify-end text-emerald-600 dark:text-emerald-400">
                          <Calendar className="h-3 w-3" />
                          <span>
                            {req.reviewedAt
                              ? new Date(req.reviewedAt).toLocaleDateString("en-IN")
                              : ""}
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Manager/Dealer Review Actions */}
                  {req.status === "Pending" && canApprove && (
                    <div className="pt-2 border-t border-border/50 flex flex-col gap-2">
                      {isSelected ? (
                        <div className="flex flex-col gap-2 p-3 bg-card rounded border border-border">
                          <Textarea
                            placeholder="Add approval / rejection audit notes..."
                            value={reviewNotes}
                            onChange={(e) => setReviewNotes(e.target.value)}
                            rows={2}
                            className="text-xs resize-none"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedReqId(null);
                                setReviewNotes("");
                              }}
                              disabled={isMutating}
                              className="h-8 text-xs"
                            >
                              Cancel
                            </Button>
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              onClick={() => handleReject(req.id)}
                              disabled={isMutating}
                              className="h-8 text-xs"
                            >
                              {isMutating ? (
                                <Loader2 className="h-3 w-3 animate-spin mr-1" />
                              ) : (
                                <XCircle className="h-3.5 w-3.5 mr-1" />
                              )}
                              Reject
                            </Button>
                            <Button
                              type="button"
                              variant="default"
                              size="sm"
                              onClick={() => handleApprove(req.id)}
                              disabled={isMutating}
                              className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                            >
                              {isMutating ? (
                                <Loader2 className="h-3 w-3 animate-spin mr-1" />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                              )}
                              Approve & Apply
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedReqId(req.id)}
                          className="w-full h-8 text-xs"
                        >
                          Review & Decide
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
