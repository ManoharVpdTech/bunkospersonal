"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { InlineSkeleton, SectionSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import { useSales } from "../hooks/useSales";
import { useLubricants } from "@/features/lubricants/hooks/useLubricants";
import { useAttendantShiftHistory } from "@/features/shifts/hooks/useAttendantShiftHistory";
import { AttendantShiftHistorySelector } from "@/features/shifts/components/AttendantShiftHistorySelector";
import { SalesFormData, PaymentReconciliation, ShiftExpectedBreakdown } from "@/types/sales";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/status/StatusBadge";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertCircle,
  Save,
  CheckCircle2,
  ChevronLeft,
  Loader2,
  Clock,
  Banknote,
  QrCode,
  CreditCard,
  Layers,
  ShieldAlert,
  IndianRupee,
  Droplets,
} from "lucide-react";
import { ROUTES } from "@/lib/constants/routes";
import Link from "next/link";

const PAYMENT_METHODS = [
  { key: "cash" as const, label: "Cash", icon: Banknote, color: "text-emerald-600 dark:text-emerald-400" },
  { key: "upi" as const, label: "UPI / QR", icon: QrCode, color: "text-blue-600 dark:text-blue-400" },
  { key: "card" as const, label: "Card / POS", icon: CreditCard, color: "text-indigo-600 dark:text-indigo-400" },
  { key: "other" as const, label: "Other", icon: Layers, color: "text-slate-600 dark:text-slate-400" },
];

function formatCurrency(val: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
}

export function AttendantSalesView() {
  const {
    activeShift,
    historicalShifts,
    selectedShift,
    selectedShiftId,
    setSelectedShiftId,
    isHistorical,
    isLoading: shiftsLoading,
  } = useAttendantShiftHistory();

  const {
    allReconciliations,
    getShiftExpected,
    saveSalesAndPayment,
    submitShiftReconciliation,
    isMutating,
    isLoading: salesLoading,
    error,
  } = useSales();

  const isLoading = shiftsLoading || salesLoading;
  const currentShift = selectedShift || activeShift;
  const { entries: shiftLubEntries, isLoading: lubricantsLoading } = useLubricants(
    currentShift ? { stationId: currentShift.stationId, shiftId: currentShift.id } : undefined
  );

  const [cash, setCash] = React.useState("");
  const [upi, setUpi] = React.useState("");
  const [card, setCard] = React.useState("");
  const [other, setOther] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [expectedShift, setExpectedShift] = React.useState<string>();
  const [shiftExpected, setShiftExpected] = React.useState<ShiftExpectedBreakdown | null>(null);
  const [saveSuccess, setSaveSuccess] = React.useState(false);
  const [localError, setLocalError] = React.useState<string | null>(null);
  // File attachments for each payment method
  const [cashFile, setCashFile] = React.useState<string | File | null>(null);
  const [upiFile, setUpiFile] = React.useState<string | File | null>(null);
  const [cardFile, setCardFile] = React.useState<string | File | null>(null);
  const [otherFile, setOtherFile] = React.useState<string | File | null>(null);

  // Existing reconciliations for this shift (primary Fuel + separate Lubricant handover)
  const existingRecon = React.useMemo<PaymentReconciliation | null>(() => {
    if (!currentShift) return null;
    return (
      allReconciliations.find(
        (r) => r.shiftId === currentShift.id && !r.id.startsWith("pr-lub-") && !r.salesRecordIds?.includes("LUBRICANTS")
      ) || null
    );
  }, [allReconciliations, currentShift]);

  const existingLubRecon = React.useMemo<PaymentReconciliation | null>(() => {
    if (!currentShift) return null;
    return (
      allReconciliations.find(
        (r) => r.shiftId === currentShift.id && (r.id.startsWith("pr-lub-") || r.salesRecordIds?.includes("LUBRICANTS"))
      ) || null
    );
  }, [allReconciliations, currentShift]);

  // Sync form data from existing reconciliation or reset when shift changes
  React.useEffect(() => {
    React.startTransition(() => {
      if (existingRecon) {
        const cashItem = existingRecon.paymentBreakdown.find((b) => b.method === "CASH");
        const upiItem = existingRecon.paymentBreakdown.find((b) => b.method === "UPI");
        const cardItem = existingRecon.paymentBreakdown.find((b) => b.method === "CARD");
        const otherItem = existingRecon.paymentBreakdown.find((b) => b.method === "OTHER");
        setCash(cashItem ? String(cashItem.amount) : "0");
        setUpi(upiItem ? String(upiItem.amount) : "0");
        setCard(cardItem ? String(cardItem.amount) : "0");
        setOther(otherItem ? String(otherItem.amount) : "0");
        setNotes(existingRecon.notes || "");
      } else {
        setCash("");
        setUpi("");
        setCard("");
        setOther("");
        setNotes("");
      }
    });
  }, [existingRecon, currentShift?.id]);

  React.useEffect(() => {
    if (!currentShift) return;
    let cancelled = false;
    getShiftExpected(currentShift.id, currentShift.stationId)
      .then((res) => {
        if (!cancelled) {
          setShiftExpected(res);
          setExpectedShift(currentShift.id);
        }
      })
      .catch(() => {
        if (!cancelled) setExpectedShift(currentShift.id);
      });
    return () => {
      cancelled = true;
    };
  }, [getShiftExpected, currentShift, shiftLubEntries, existingRecon]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-lg"><SectionSkeleton form rows={4} /></div>
    );
  }

  if (!currentShift) {
    return (
      <div className="max-w-lg mx-auto pb-20 space-y-4">
        {(activeShift || historicalShifts.length > 0) && (
          <AttendantShiftHistorySelector
            activeShift={activeShift}
            historicalShifts={historicalShifts}
            selectedShiftId={selectedShiftId}
            onSelectShift={setSelectedShiftId}
            isHistorical={isHistorical}
          />
        )}
        <Card className="border-border shadow-sm">
          <CardHeader className="text-center pb-2">
            <AlertCircle className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
            <CardTitle>No Shift Selected</CardTitle>
            <CardDescription>
              You do not have an active shift. Please select a historical shift above to inspect past sales records.
            </CardDescription>
          </CardHeader>
          <CardFooter className="flex justify-center pt-4">
            <Button variant="outline" asChild>
              <Link href={ROUTES.ATTENDANT.SHIFTS}>Back to My Shift</Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  if (currentShift.status === "Scheduled") {
    return (
      <div className="max-w-lg mx-auto pb-20 space-y-4">
        <AttendantShiftHistorySelector
          activeShift={activeShift}
          historicalShifts={historicalShifts}
          selectedShiftId={selectedShiftId}
          onSelectShift={setSelectedShiftId}
          isHistorical={isHistorical}
        />
        <Card className="border-border shadow-sm">
          <CardHeader className="text-center pb-2">
            <Clock className="h-10 w-10 text-amber-500 mx-auto mb-2" />
            <CardTitle>Shift Not Started</CardTitle>
            <CardDescription>
              Your shift is scheduled to begin at {currentShift.startTime}. Payment collection will be available once the shift starts.
            </CardDescription>
          </CardHeader>
          <CardFooter className="flex justify-center pt-4">
            <Button variant="outline" asChild>
              <Link href={ROUTES.ATTENDANT.SHIFTS}>Back to My Shift</Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  const isReturned = existingRecon?.status === "Returned";
  const isLocked =
    existingRecon?.status === "Under Reconciliation" ||
    existingRecon?.status === "Reconciled";
  const isReadOnly = isHistorical || isLocked;

  const numCash = parseFloat(cash) || 0;
  const numUpi = parseFloat(upi) || 0;
  const numCard = parseFloat(card) || 0;
  const numOther = parseFloat(other) || 0;
  const totalRecorded = numCash + numUpi + numCard + numOther;

  const waitingForExpected = expectedShift !== currentShift.id || (lubricantsLoading && !shiftLubEntries.length);
  const lubEntriesTotal = Number(
    shiftLubEntries.reduce((s, e) => s + e.totalAmount, 0).toFixed(2)
  );
  const fuelExpected = shiftExpected?.fuelExpected ?? 0;
  const lubricantsExpected = Math.max(shiftExpected?.lubricantsExpected ?? 0, lubEntriesTotal);
  const lubCollectedSeparate = existingLubRecon?.recordedAmount ?? 0;
  const totalCombinedCollected = Number((totalRecorded + lubCollectedSeparate).toFixed(2));
  const computedExpected = Number((fuelExpected + lubricantsExpected).toFixed(2));
  const expectedAmount =
    computedExpected > 0 ? computedExpected : existingRecon?.expectedAmount || 0;
  const variance = expectedAmount > 0 ? totalCombinedCollected - expectedAmount : 0;

  const handleSave = async (submit: boolean) => {
    if (isHistorical) return;
    setLocalError(null);

    if (numCash < 0 || numUpi < 0 || numCard < 0 || numOther < 0) {
      setLocalError("Payment amounts cannot be negative.");
      return;
    }

    if (submit && totalRecorded === 0) {
      setLocalError("Please enter payment collections before submitting.");
      return;
    }

    try {
      const payload: SalesFormData = {
        stationId: currentShift.stationId,
        shiftId: currentShift.id,
        expectedAmount,
        cashAmount: numCash,
        upiAmount: numUpi,
        cardAmount: numCard,
        otherAmount: numOther > 0 ? numOther : undefined,
        notes: notes.trim() || undefined,
        status: "Draft",
        // Include attachments for each payment method
        attachments: {
          cash: cashFile ? (typeof cashFile === "string" ? cashFile : URL.createObjectURL(cashFile)) : undefined,
          upi: upiFile ? (typeof upiFile === "string" ? upiFile : URL.createObjectURL(upiFile)) : undefined,
          card: cardFile ? (typeof cardFile === "string" ? cardFile : URL.createObjectURL(cardFile)) : undefined,
          other: otherFile ? (typeof otherFile === "string" ? otherFile : URL.createObjectURL(otherFile)) : undefined,
        },
      };

      await saveSalesAndPayment(payload);

      if (submit) {
        await submitShiftReconciliation(currentShift.id);
      }

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to save collections.";
      setLocalError(msg);
    }
  };

  return (
    <div className="space-y-6 max-w-lg mx-auto pb-24">
      {/* Shift Selector */}
      <AttendantShiftHistorySelector
        activeShift={activeShift}
        historicalShifts={historicalShifts}
        selectedShiftId={selectedShiftId}
        onSelectShift={setSelectedShiftId}
        isHistorical={isHistorical}
      />

      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <Button variant="ghost" size="icon" asChild className="h-8 w-8 shrink-0">
          <Link href={ROUTES.ATTENDANT.FUEL_DISPENSING}>
            <ChevronLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-xl font-semibold tracking-tight">Sales & Payment</h1>
          <p className="text-xs text-muted-foreground">
            {currentShift.name} ({currentShift.shiftCode}) • {currentShift.shiftDate}
          </p>
        </div>
      </div>

      {(error || localError) && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error || localError}</AlertDescription>
        </Alert>
      )}

      {saveSuccess && (
        <Alert className="bg-emerald-50 text-emerald-900 border-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <AlertTitle>Success</AlertTitle>
          <AlertDescription>Payment collections saved successfully.</AlertDescription>
        </Alert>
      )}

      {isReturned && existingRecon && (
        <Alert variant="destructive">
          <ShieldAlert className="h-4 w-4" />
          <AlertTitle>Returned for Correction</AlertTitle>
          <AlertDescription className="text-xs mt-1">
            {existingRecon.returnReason || "Manager has returned this for correction. Please review and resubmit."}
          </AlertDescription>
        </Alert>
      )}

      {isReadOnly && existingRecon && (
        <Alert className="bg-blue-50 text-blue-900 border-blue-200">
          <CheckCircle2 className="h-4 w-4 text-blue-600" />
          <AlertTitle>
            {existingRecon.status === "Reconciled" ? "Reconciled" : "Submitted"}
          </AlertTitle>
          <AlertDescription>
            {existingRecon.status === "Reconciled"
              ? "Payment collections have been reconciled by the manager."
              : "Payment collections have been submitted for reconciliation."}
          </AlertDescription>
        </Alert>
      )}

      {/* Existing status */}
      {(existingRecon || existingLubRecon) && (
        <Card className="border-border shadow-sm">
          <CardContent className="p-4 space-y-3">
            {[
              existingRecon ? { key: "fuel", label: "Fuel & Shift Reconciliation", rec: existingRecon, isLub: false } : null,
              existingLubRecon ? { key: "lub", label: "Lubricants Collection", rec: existingLubRecon, isLub: true } : null,
            ]
              .filter((item): item is NonNullable<typeof item> => item !== null)
              .map((item, idx) => (
                <div key={item.key} className={idx > 0 ? "border-t pt-3" : ""}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className={`${item.isLub ? "text-xs" : "text-sm"} font-medium flex items-center gap-1.5`}>
                      {item.isLub && <Droplets className="h-3.5 w-3.5 text-amber-600" />}
                      {item.label}
                    </span>
                    {/* @ts-expect-error StatusBadge accepts BunkOSStatus */}
                    <StatusBadge status={item.rec.status} size="sm" />
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <p className="text-muted-foreground">Expected</p>
                      <p className="font-mono font-semibold">{formatCurrency(item.rec.expectedAmount)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Collected</p>
                      <p className="font-mono font-semibold">{formatCurrency(item.rec.recordedAmount)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Variance</p>
                      <p
                        className={`font-mono font-semibold ${
                          Math.abs(item.rec.variance) > 0.01
                            ? item.rec.variance < 0
                              ? "text-rose-600"
                              : "text-amber-600"
                            : "text-emerald-600"
                        }`}
                      >
                        {formatCurrency(item.rec.variance)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
          </CardContent>
        </Card>
      )}

      {/* Payment Breakdown (read-only when submitted) */}
      {isReadOnly && existingRecon && (
        <Card className="border-border shadow-sm">
          <CardContent className="p-4 space-y-3">
            <h3 className="text-sm font-semibold">Payment Breakdown</h3>
            {existingRecon.paymentBreakdown.map((item) => {
              const methodDef = PAYMENT_METHODS.find((m) => m.key.toUpperCase() === item.method);
              const Icon = methodDef?.icon || Banknote;
              return (
                <div key={item.method} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <Icon className={`h-3.5 w-3.5 ${methodDef?.color || ""}`} />
                    {methodDef?.label || item.method}
                  </span>
                  <span className="font-mono font-semibold">{formatCurrency(item.amount)}</span>
                  {item.notes && (
                    <div className="mt-1 text-xs">
                      <span className="font-medium">Notes:</span>
                      <span className="font-mono text-xs">{item.notes}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Editable Payment Form */}
      {!isReadOnly && (
        <>
          <Card className="border-border shadow-sm">
            <CardContent className="p-4 space-y-4">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <IndianRupee className="h-4 w-4 text-primary" />
                Payment Collections (INR)
              </h3>

              <div className="space-y-3">
                {PAYMENT_METHODS.map((pm) => {
                  const stateMap: Record<string, [string, (v: string) => void]> = {
                    cash: [cash, setCash],
                    upi: [upi, setUpi],
                    card: [card, setCard],
                    other: [other, setOther],
                  };
                  const [value, setValue] = stateMap[pm.key];
                  const Icon = pm.icon;

                  // File attachment state for each method
                  const fileStateMap: Record<string, [string | File | null, (v: string | File | null) => void]> = {
                    cash: [cashFile, setCashFile],
                    upi: [upiFile, setUpiFile],
                    card: [cardFile, setCardFile],
                    other: [otherFile, setOtherFile],
                  };
                  const [fileValue, setFileValue] = fileStateMap[pm.key];

                  return (
                    <div key={pm.key} className="space-y-1.5">
                      <Label
                        htmlFor={`${pm.key}-input`}
                        className="text-xs text-muted-foreground flex items-center gap-1.5"
                      >
                        <Icon className={`h-3.5 w-3.5 ${pm.color}`} />
                        {pm.label} {pm.key === "other" ? "(Optional)" : ""}
                      </Label>
                      <Input
                        id={`${pm.key}-input`}
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        disabled={isMutating}
                        className="h-9 font-mono text-xs font-semibold"
                      />
                      {/* File upload input for receipts */}
                      <div className="mt-2">
                        <Label className="text-xs text-muted-foreground">
                          <Icon className={`h-3.5 w-3.5 mt-0.5 me-1`} /> Attachment
                        </Label>
                        <Input
                          type="file"
                          id={`${pm.key}-file`}
                          accept="image/*, application/pdf, .jpg, .png, .jpeg"
                          className="mt-1 block w-full text-sm text-muted-foreground file-upload-input"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              // Validate file type
                              const allowedTypes = ["image/jpeg", "image/png", "image/jpg", "application/pdf"];
                              if (allowedTypes.includes(file.type) || file.name.match(/\.(jpg|jpeg|png|pdf)$/i)) {
                                // Validate file size (max 5MB)
                                if (file.size <= 5 * 1024 * 1024) {
                                  setFileValue(file);
                                  // Create preview URL
                                  const reader = new FileReader();
                                  reader.onload = (e) => {
                                    setFileValue(e.target?.result as string | File | null);
                                  };
                                  reader.readAsDataURL(file);
                                } else {
                                  setLocalError("File size must be less than 5MB.");
                                  setFileValue(null);
                                  e.target.value = "";
                                }
                              } else {
                                setLocalError("Allowed files: JPG, PNG, PDF.");
                                setFileValue(null);
                                e.target.value = "";
                              }
                            }
                          }}
                        />
                        {typeof fileValue === "string" && (
                          <div className="mt-1 text-xs">
                            <span className="font-medium">Preview:</span>
                            <img
                              src={fileValue}
                              alt="attachment-preview"
                              className="h-6 w-6 object-cover rounded mt-1"
                            />
                            <Button
                              variant="ghost"
                              size="icon"
                              className="ml-2"
                              onClick={(ev) => {
                                setFileValue(null);
                                const input = document.getElementById(`${pm.key}-file`) as HTMLInputElement | null;
                                if (input) input.value = "";
                              }}
                            >
                              <Loader2 className="h-3 w-3" /> Clear
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Live totals */}
              <div className="rounded-md bg-muted/40 p-3 space-y-2 border text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Fuel Collection Recorded:</span>
                  <span className="font-mono font-semibold text-foreground">{formatCurrency(totalRecorded)}</span>
                </div>
                {lubCollectedSeparate > 0 && (
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Lubricants Collected (Separate):</span>
                    <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                      +{formatCurrency(lubCollectedSeparate)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Fuel Sales Expected:</span>
                  <span className="font-mono">{expectedShift !== currentShift.id ? <InlineSkeleton className="w-20" /> : formatCurrency(fuelExpected)}</span>
                </div>
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Droplets className="h-3 w-3 text-primary" />
                    Lubricant Sales ({lubricantsLoading && !shiftLubEntries.length ? <InlineSkeleton /> : shiftLubEntries.length} items):
                    <Link href={`${ROUTES.ATTENDANT.METER_READINGS}?work=lubricants`} className="text-primary hover:underline ml-1">
                      Edit →
                    </Link>
                  </span>
                  <span className="font-mono text-emerald-700 dark:text-emerald-400">
                    {waitingForExpected ? <InlineSkeleton className="w-20" /> : formatCurrency(lubricantsExpected)}
                  </span>
                </div>
                {waitingForExpected ? <Skeleton className="h-4 w-full" /> : expectedAmount > 0 && (
                  <>
                    <div className="flex items-center justify-between border-t pt-1 font-medium text-foreground">
                      <span>Total Expected (Fuel + Lubs):</span>
                      <span className="font-mono font-semibold">{formatCurrency(expectedAmount)}</span>
                    </div>
                    <div className="flex items-center justify-between pt-1 border-t font-semibold">
                      <span>Variance:</span>
                      <span
                        className={`font-mono font-semibold ${
                          Math.abs(variance) > 0.01
                            ? variance < 0
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-amber-600 dark:text-amber-400"
                            : "text-emerald-600 dark:text-emerald-400"
                        }`}
                      >
                        {formatCurrency(variance)}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Notes */}
          <Card className="border-border shadow-sm">
            <CardContent className="p-4 space-y-2">
              <Label htmlFor="sales-notes" className="text-xs font-semibold">
                Handover Notes (Optional)
              </Label>
              <Textarea
                id="sales-notes"
                placeholder="e.g. Cash bag denomination breakdown or QR settlement remarks..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                disabled={isMutating}
                className="text-xs"
              />
            </CardContent>
          </Card>
        </>
      )}

      {/* Actions Fixed Bottom */}
      {!isReadOnly && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-card border-t shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-10 flex flex-col gap-2 sm:relative sm:bg-transparent sm:border-0 sm:shadow-none sm:p-0">
          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => handleSave(false)}
              disabled={isMutating}
            >
              {isMutating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Save Draft
            </Button>
            <Button
              className="flex-1"
              onClick={() => handleSave(true)}
              disabled={isMutating || totalRecorded === 0}
            >
              {isMutating ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="mr-2 h-4 w-4" />
              )}
              Submit
            </Button>
          </div>
          <Button variant="ghost" asChild className="w-full text-xs text-muted-foreground h-8">
            <Link href={ROUTES.ATTENDANT.METER_READINGS + "/closing"}>Continue to Closing Readings →</Link>
          </Button>
        </div>
      )}

      {isReadOnly && (
        <div className="pt-4 flex justify-center">
          <Button variant="outline" asChild>
            <Link href={ROUTES.ATTENDANT.METER_READINGS + "/closing"}>Continue to Closing Readings →</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
