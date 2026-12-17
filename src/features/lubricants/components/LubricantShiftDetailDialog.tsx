"use client";

import { ListSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import {
  CheckCircle2,
  CheckCheck,
  RotateCcw,
  Droplets,
  IndianRupee,
  Loader2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { LubricantSaleEntry } from "@/types/lubricants";
import { PaymentReconciliation } from "@/types/sales";
import {
  LubricantShiftGroup,
  formatLubricantBaseQty,
  formatLubricantEntryQty,
} from "../services/lubricantService";
import { LubricantStatusBadge } from "./LubricantStatusBadge";
import { salesService } from "@/features/sales/services/salesService";
import { formatCurrency } from "@/lib/utils";

interface LubricantShiftDetailDialogProps {
  group: LubricantShiftGroup | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  managerName: string;
  isMutating: boolean;
  onVerifyEntry: (id: string, verifiedBy: string) => Promise<void>;
  onReturnEntry?: (id: string, reason: string) => Promise<void>;
}

export function LubricantShiftDetailDialog({
  group,
  open,
  onOpenChange,
  managerName,
  isMutating,
  onVerifyEntry,
  onReturnEntry,
}: LubricantShiftDetailDialogProps) {
  const [returnTarget, setReturnTarget] = React.useState<LubricantSaleEntry | null>(null);
  const [returnReason, setReturnReason] = React.useState("");
  const [verifyingBatch, setVerifyingBatch] = React.useState(false);
  const [lubRecon, setLubRecon] = React.useState<PaymentReconciliation | null>(null);
  const [reconcilingPayment, setReconcilingPayment] = React.useState(false);

  const shiftId = group?.shiftId;

  const [resolvedShift, setResolvedShift] = React.useState<string>();
  React.useEffect(() => {
    if (!open || !shiftId) return;
    let active = true;
    salesService
      .getReconciliationByShift(shiftId, "lubricants")
      .then((res) => {
        if (active) setLubRecon(res);
      })
      .catch(() => {
        if (active) setLubRecon(null);
      })
      .finally(() => {
        if (active) setResolvedShift(shiftId);
      });
    return () => {
      active = false;
    };
  }, [open, shiftId]);

  if (!group) return null;

  const submittedItems = group.entries.filter((e) => e.status === "Submitted");

  const handleVerifyAllInGroup = async () => {
    if (submittedItems.length === 0) return;
    setVerifyingBatch(true);
    try {
      for (const item of submittedItems) {
        await onVerifyEntry(item.id, managerName);
      }
    } finally {
      setVerifyingBatch(false);
    }
  };

  const handleConfirmReturn = async () => {
    if (!returnTarget || !returnReason.trim() || !onReturnEntry) return;
    await onReturnEntry(returnTarget.id, returnReason.trim());
    setReturnTarget(null);
    setReturnReason("");
  };

  const handleVerifyPayment = async () => {
    if (!lubRecon) return;
    setReconcilingPayment(true);
    try {
      const updated = await salesService.reconcileShift(lubRecon.shiftId, managerName);
      setLubRecon(updated);
    } finally {
      setReconcilingPayment(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pr-6">
              <div>
                <DialogTitle className="flex items-center gap-2 flex-wrap text-base">
                  <Droplets className="h-4 w-4 text-primary" />
                  <span>{group.attendantName}</span>
                  <Badge variant="outline" className="font-mono text-xs">
                    {group.shiftCode}
                  </Badge>
                  <LubricantStatusBadge status={group.overallStatus} size="sm" />
                </DialogTitle>
                <DialogDescription className="text-xs mt-1">
                  Sale Date: <span className="font-mono">{group.saleDate}</span> •{" "}
                  {group.totalItems} lubricant item(s) logged
                </DialogDescription>
              </div>

              {submittedItems.length > 0 && (
                <Button
                  size="sm"
                  className="h-8 text-xs gap-1.5 shrink-0"
                  disabled={isMutating || verifyingBatch}
                  onClick={handleVerifyAllInGroup}
                >
                  {verifyingBatch ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCheck className="h-3.5 w-3.5" />
                  )}
                  Verify All Pending ({submittedItems.length})
                </Button>
              )}
            </div>
          </DialogHeader>

          {/* Shift Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="rounded-md border bg-muted/20 p-2.5">
              <p className="text-xs tracking-normal text-muted-foreground">
                Total Lub Sales
              </p>
              <p className="text-sm font-semibold font-mono text-emerald-700 dark:text-emerald-400">
                {formatCurrency(group.totalRevenue)}
              </p>
            </div>
            <div className="rounded-md border bg-muted/20 p-2.5">
              <p className="text-xs tracking-normal text-muted-foreground">
                Open / Close
              </p>
              <p className="text-sm font-semibold font-mono">
                {group.totalOpeningQty} / {group.totalClosingQty}
              </p>
            </div>
            <div className="rounded-md border bg-muted/20 p-2.5">
              <p className="text-xs tracking-normal text-muted-foreground">
                Units Sold
              </p>
              <p className="text-sm font-semibold font-mono">{group.totalSoldQty}</p>
            </div>
            <div className="rounded-md border bg-muted/20 p-2.5">
              <p className="text-xs tracking-normal text-muted-foreground">
                Volume / Packs
              </p>
              <p className="text-xs font-semibold font-mono">
                {formatLubricantBaseQty(group.totalLiquidMl, "ml")}
              </p>
              <p className="text-xs text-muted-foreground font-mono">
                {group.totalPacketsSold} Pkts • {formatLubricantBaseQty(group.totalGreaseGrams, "g")}
              </p>
            </div>
          </div>

          {/* Lubricant Payment Handover Card (if submitted from Step 3) */}
          {open && shiftId && resolvedShift !== shiftId ? (
            <ListSkeleton rows={2} />
          ) : lubRecon && (
            <div className="rounded-lg border bg-muted/15 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <IndianRupee className="h-3.5 w-3.5 text-primary" />
                  <span className="font-semibold">Lubricant Payment Collection</span>
                  <Badge variant="outline" className="text-xs">
                    {lubRecon.status}
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-3 font-mono text-xs text-muted-foreground">
                  {lubRecon.paymentBreakdown.map((b) => (
                    <span key={b.method}>
                      {b.method}: <strong className="text-foreground">{formatCurrency(b.amount)}</strong>
                    </span>
                  ))}
                  <span>
                    Collected:{" "}
                    <strong className="text-foreground">
                      {formatCurrency(lubRecon.recordedAmount)}
                    </strong>
                  </span>
                  <span>
                    Variance:{" "}
                    <strong
                      className={
                        Math.abs(lubRecon.variance) > 0.01 ? "text-amber-600" : "text-emerald-600"
                      }
                    >
                      {formatCurrency(lubRecon.variance)}
                    </strong>
                  </span>
                </div>
              </div>
              {lubRecon.status === "Submitted" && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs gap-1 shrink-0"
                  disabled={reconcilingPayment}
                  onClick={handleVerifyPayment}
                >
                  {reconcilingPayment ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                  )}
                  Verify Collection
                </Button>
              )}
            </div>
          )}

          {/* Detailed Oil-by-Oil Table */}
          <div className="overflow-x-auto border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Lubricant &amp; Pack</TableHead>
                  <TableHead className="text-center">Open / Close</TableHead>
                  <TableHead>Sold Qty</TableHead>
                  <TableHead className="text-right">Rate</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {group.entries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="text-xs">
                      <p className="font-semibold text-foreground">{entry.productName}</p>
                      <p className="text-xs text-muted-foreground">
                        {entry.category} • {entry.packLabel}
                      </p>
                      {entry.managerNotes && (
                        <p className="text-xs text-rose-600 mt-0.5">
                          Note: {entry.managerNotes}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="text-center font-mono text-xs">
                      <span className="font-semibold text-foreground">{entry.openingQty}</span>
                      {" / "}
                      <span className="text-muted-foreground">{entry.closingQty}</span>
                    </TableCell>
                    <TableCell className="text-xs font-mono">
                      {formatLubricantEntryQty(entry)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-muted-foreground">
                      ₹{entry.unitRate}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold">
                      {formatCurrency(entry.totalAmount)}
                    </TableCell>
                    <TableCell className="text-center">
                      <LubricantStatusBadge status={entry.status} size="sm" />
                    </TableCell>
                    <TableCell className="text-right">
                      {entry.status === "Submitted" ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="default"
                            size="sm"
                            className="h-7 text-xs px-2 gap-1"
                            disabled={isMutating || verifyingBatch}
                            onClick={() => onVerifyEntry(entry.id, managerName)}
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            Verify
                          </Button>
                          {onReturnEntry && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs px-2 gap-1 text-rose-600"
                              disabled={isMutating || verifyingBatch}
                              onClick={() => {
                                setReturnTarget(entry);
                                setReturnReason("");
                              }}
                            >
                              <RotateCcw className="h-3 w-3" />
                              Return
                            </Button>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {entry.verifiedBy ? `By ${entry.verifiedBy}` : "—"}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Nested Return for Correction Dialog */}
      {onReturnEntry && (
        <Dialog open={!!returnTarget} onOpenChange={(isOpen) => !isOpen && setReturnTarget(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Return Lubricant Reading for Correction</DialogTitle>
              <DialogDescription>
                Specify what needs to be corrected for {returnTarget?.productName} (
                {returnTarget?.packLabel}).
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2 py-2">
              <Label htmlFor="detail-return-reason" className="text-xs">
                Manager Correction Reason
              </Label>
              <Textarea
                id="detail-return-reason"
                placeholder="e.g., Closing count does not match shelf stock..."
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                rows={3}
                className="text-xs"
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setReturnTarget(null)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleConfirmReturn}
                disabled={!returnReason.trim() || isMutating}
              >
                Return to Attendant
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
