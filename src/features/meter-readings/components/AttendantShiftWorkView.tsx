"use client";

import { SectionSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import { useMeterReadings } from "../hooks/useMeterReadings";
import { useSales } from "@/features/sales/hooks/useSales";
import { useFuelPrices } from "@/features/fuel-prices/hooks/useFuelPrices";
import { useAttendantShiftHistory } from "@/features/shifts/hooks/useAttendantShiftHistory";
import { useShifts } from "@/features/shifts/hooks/useShifts";
import { AttendantShiftHistorySelector } from "@/features/shifts/components/AttendantShiftHistorySelector";
import { ShiftMeterReadingsFormData } from "@/types/meter-reading";
import { SalesFormData } from "@/types/sales";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/status/StatusBadge";
import {
  AlertCircle, Save, CheckCircle2, ChevronLeft, Loader2, Banknote,
  QrCode, CreditCard, Layers, IndianRupee, AlertTriangle, Lock,
  Send, Gauge, CircleDot, XCircle, ClipboardCheck, ShieldAlert, Package,
} from "lucide-react";
import { AttendantLubricantsView } from "@/features/lubricants/components/AttendantLubricantsView";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { ROUTES } from "@/lib/constants/routes";
import Link from "next/link";

const STEPS = ["Opening", "Closing", "Payment", "Submit"] as const;
type Step = typeof STEPS[number];
type WorkMode = "fuel" | "lubricants";

const PAYMENT_METHODS = [
  { key: "cash" as const, label: "Cash", icon: Banknote, color: "text-emerald-600" },
  { key: "upi" as const, label: "UPI / QR", icon: QrCode, color: "text-blue-600" },
  { key: "card" as const, label: "Card / POS", icon: CreditCard, color: "text-indigo-600" },
  { key: "other" as const, label: "Other", icon: Layers, color: "text-slate-600" },
];

function fmt(val: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 }).format(val);
}

export function AttendantShiftWorkView() {
  const { activeShift, historicalShifts, selectedShift, selectedShiftId, setSelectedShiftId, isHistorical, isLoading: shiftsLoading } = useAttendantShiftHistory();
  const { submitShift, canSubmitShift, isMutating: shiftSubmitMutating, error: shiftSubmitError } = useShifts();
  const { readings, getDispensersForStation, saveShiftReadings, submitShiftReadings, isMutating: readingsMutating, isLoading: readingsLoading, error: readingsError, currentUserId } = useMeterReadings();
  const { allReconciliations, isLoading: salesLoading, saveSalesAndPayment, submitShiftReconciliation, isMutating: salesMutating, error: salesError } = useSales();
  const { prices, loading: pricesLoading } = useFuelPrices();

  const isLoading = shiftsLoading || readingsLoading;
  const isMutating = readingsMutating || salesMutating || shiftSubmitMutating;
  const currentShift = selectedShift || activeShift;
  const dispensers = React.useMemo(
    () => (currentShift ? getDispensersForStation(currentShift.stationId) : []),
    [currentShift, getDispensersForStation]
  );

  const [workMode, setWorkMode] = React.useState<WorkMode>("fuel");
  const [step, setStep] = React.useState<Step>("Opening");

  // Sync optional ?work=lubricants / ?tab=Closing|Payment|Submit query params client-side
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const workParam = params.get("work")?.toLowerCase();
    const tabParam = params.get("tab");
    React.startTransition(() => {
      if (workParam === "lubricants" || workParam === "lubs") {
        setWorkMode("lubricants");
      }
      if (tabParam && (STEPS as readonly string[]).includes(tabParam)) {
        setStep(tabParam as Step);
      }
    });
  }, []);
  const [openingData, setOpeningData] = React.useState<Record<string, string>>({});
  const [closingData, setClosingData] = React.useState<Record<string, string>>({});
  const [testingData, setTestingData] = React.useState<Record<string, string>>({});
  const [cash, setCash] = React.useState("");
  const [upi, setUpi] = React.useState("");
  const [card, setCard] = React.useState("");
  const [other, setOther] = React.useState("");
  const [saveSuccess, setSaveSuccess] = React.useState(false);
  const [localError, setLocalError] = React.useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [submitNotes, setSubmitNotes] = React.useState("");
  const [localSubmitted, setLocalSubmitted] = React.useState(false);

  const openingReadings = React.useMemo(() => {
    if (!currentShift) return [];
    return readings.filter(r => r.shiftId === currentShift.id && r.readingType === "OPENING");
  }, [readings, currentShift]);

  const closingReadings = React.useMemo(() => {
    if (!currentShift) return [];
    return readings.filter(r => r.shiftId === currentShift.id && r.readingType === "CLOSING");
  }, [readings, currentShift]);

  const existingRecon = React.useMemo(() => {
    if (!currentShift) return null;
    return (
      allReconciliations.find(
        r => r.shiftId === currentShift.id && !r.id.startsWith("pr-lub-") && !r.salesRecordIds?.includes("LUBRICANTS")
      ) || null
    );
  }, [allReconciliations, currentShift]);

  // Sync existing readings into form
  React.useEffect(() => {
    React.startTransition(() => {
      if (openingReadings.length > 0) {
        const d: Record<string, string> = {};
        openingReadings.forEach(r => { d[r.nozzleId] = String(r.readingValue); });
        setOpeningData(d);
      }
    });
  }, [openingReadings, currentShift?.id]);

  React.useEffect(() => {
    React.startTransition(() => {
      if (closingReadings.length > 0) {
        const d: Record<string, string> = {};
        const t: Record<string, string> = {};
        closingReadings.forEach(r => {
          d[r.nozzleId] = String(r.readingValue);
          if (r.pumpTestingLitres && r.pumpTestingLitres > 0) {
            t[r.nozzleId] = String(r.pumpTestingLitres);
          }
        });
        setClosingData(d);
        setTestingData(t);
      }
    });
  }, [closingReadings, currentShift?.id]);

  React.useEffect(() => {
    React.startTransition(() => {
      if (existingRecon) {
        setCash(String(existingRecon.paymentBreakdown.find(b => b.method === "CASH")?.amount || ""));
        setUpi(String(existingRecon.paymentBreakdown.find(b => b.method === "UPI")?.amount || ""));
        setCard(String(existingRecon.paymentBreakdown.find(b => b.method === "CARD")?.amount || ""));
        setOther(String(existingRecon.paymentBreakdown.find(b => b.method === "OTHER")?.amount || ""));
      }
    });
  }, [existingRecon, currentShift?.id]);

  // Price lookup by fuel type id
  const priceMap = React.useMemo(() => {
    const m = new Map<string, number>();
    prices.forEach(p => m.set(p.fuelType.id, p.currentPrice));
    return m;
  }, [prices]);

  // Per-nozzle calculations (Net Billable Sold = Meter Dispensed - Pump Testing)
  const nozzleCalcs = React.useMemo(() => {
    const result: Record<string, { rawQty: number; testing: number; qty: number; rate: number; gross: number }> = {};
    dispensers.forEach(d => {
      d.nozzles.forEach(n => {
        const open = parseFloat(openingData[n.id] || "");
        const close = parseFloat(closingData[n.id] || "");
        const rawQty = (!isNaN(open) && !isNaN(close) && close >= open) ? close - open : 0;
        const rawTest = parseFloat(testingData[n.id] || "0");
        const testing = (!isNaN(rawTest) && rawTest > 0) ? Math.min(rawQty, rawTest) : 0;
        const qty = Math.max(0, rawQty - testing);
        const rate = priceMap.get(n.fuelType.id) || 0;
        result[n.id] = { rawQty, testing, qty, rate, gross: qty * rate };
      });
    });
    return result;
  }, [dispensers, openingData, closingData, testingData, priceMap]);

  const totalCollection = Object.values(nozzleCalcs).reduce((s, c) => s + c.gross, 0);
  const totalCash = (parseFloat(cash) || 0) + (parseFloat(upi) || 0) + (parseFloat(card) || 0) + (parseFloat(other) || 0);
  const variance = totalCollection > 0 ? totalCash - totalCollection : 0;

  const isOpeningSubmitted = openingReadings.length > 0 && openingReadings.every(r => r.status === "Submitted" || r.status === "Under Verification" || r.status === "Verified");
  const isClosingSubmitted = closingReadings.length > 0 && closingReadings.every(r => r.status === "Submitted" || r.status === "Under Verification" || r.status === "Verified");
  const isPaymentSubmitted = existingRecon && existingRecon.status !== "Draft" && existingRecon.status !== "Returned";
  const isPaymentLocked = existingRecon?.status === "Reconciled" || existingRecon?.status === "Under Reconciliation";
  const isShiftAlreadySubmitted = localSubmitted || isHistorical ||
    currentShift?.status === "Submitted" || currentShift?.status === "Under Verification" ||
    currentShift?.status === "Verified" || currentShift?.status === "Closed";
  const isReadOnly = isHistorical;

  const checklistItems = React.useMemo(() => {
    type Status = "complete" | "pending" | "warning";
    const items: { label: string; detail: string; status: Status; icon: React.ElementType }[] = [];

    const openingSubmitted = openingReadings.filter(r => r.status === "Submitted" || r.status === "Under Verification" || r.status === "Verified").length;
    const openingDraft = openingReadings.filter(r => r.status === "Draft").length;
    items.push(openingReadings.length === 0
      ? { label: "Opening Meter Readings", detail: "No readings recorded", status: "pending", icon: Gauge }
      : openingDraft > 0
      ? { label: "Opening Meter Readings", detail: `${openingSubmitted}/${openingReadings.length} submitted (${openingDraft} draft)`, status: "warning", icon: Gauge }
      : { label: "Opening Meter Readings", detail: `${openingReadings.length} readings submitted`, status: "complete", icon: Gauge });

    const closingSubmitted = closingReadings.filter(r => r.status === "Submitted" || r.status === "Under Verification" || r.status === "Verified").length;
    const closingDraft = closingReadings.filter(r => r.status === "Draft").length;
    items.push(closingReadings.length === 0
      ? { label: "Closing Meter Readings", detail: "No readings recorded", status: "pending", icon: Gauge }
      : closingDraft > 0
      ? { label: "Closing Meter Readings", detail: `${closingSubmitted}/${closingReadings.length} submitted (${closingDraft} draft)`, status: "warning", icon: Gauge }
      : { label: "Closing Meter Readings", detail: `${closingReadings.length} readings submitted`, status: "complete", icon: Gauge });

    items.push(!existingRecon
      ? { label: "Sales & Payment", detail: "No collections recorded", status: "pending", icon: IndianRupee }
      : existingRecon.status === "Draft" || existingRecon.status === "Returned"
      ? { label: "Sales & Payment", detail: existingRecon.status === "Returned" ? "Returned for correction" : "Draft — not yet submitted", status: "warning", icon: IndianRupee }
      : { label: "Sales & Payment", detail: existingRecon.status, status: "complete", icon: IndianRupee });

    return items;
  }, [openingReadings, closingReadings, existingRecon]);

  const hasChecklistWarnings = checklistItems.some(c => c.status !== "complete");

  const showSuccess = () => { setSaveSuccess(true); setTimeout(() => setSaveSuccess(false), 3000); };

  const handleSaveOpening = async (submit: boolean) => {
    if (!currentUserId || !activeShift) return;
    setLocalError(null);
    try {
      const payload: ShiftMeterReadingsFormData = {
        stationId: activeShift.stationId,
        shiftId: activeShift.id,
        readingType: "OPENING",
        recordedBy: currentUserId,
        status: submit ? "Submitted" : "Draft",
        entries: dispensers.flatMap(d => d.nozzles.map(n => ({
          dispenserId: d.id,
          nozzleId: n.id,
          readingValue: parseFloat(openingData[n.id] || ""),
          notes: "",
        }))).filter(e => !isNaN(e.readingValue)),
      };
      await saveShiftReadings(payload);
      if (submit) await submitShiftReadings(activeShift.id, "OPENING");
      showSuccess();
      if (submit) setStep("Closing");
    } catch (e) { setLocalError(e instanceof Error ? e.message : "Failed to save."); }
  };

  const handleSaveClosing = async (submit: boolean) => {
    if (!currentUserId || !currentShift) return;
    setLocalError(null);
    for (const d of dispensers) {
      for (const n of d.nozzles) {
        const open = parseFloat(openingData[n.id] || "");
        const close = parseFloat(closingData[n.id] || "");
        const testing = parseFloat(testingData[n.id] || "0") || 0;
        if (!isNaN(open) && !isNaN(close) && close < open) {
          setLocalError(`Closing reading for Nozzle ${n.nozzleNumber} cannot be lower than opening.`);
          return;
        }
        if (testing < 0) {
          setLocalError(`Pump testing for Nozzle ${n.nozzleNumber} cannot be negative.`);
          return;
        }
        if (!isNaN(open) && !isNaN(close) && testing > (close - open)) {
          setLocalError(`Pump testing (${testing} L) for Nozzle ${n.nozzleNumber} cannot exceed dispensed volume.`);
          return;
        }
      }
    }
    try {
      const payload: ShiftMeterReadingsFormData = {
        stationId: currentShift.stationId,
        shiftId: currentShift.id,
        readingType: "CLOSING",
        recordedBy: currentUserId,
        status: submit ? "Submitted" : "Draft",
        entries: dispensers.flatMap(d => d.nozzles.map(n => ({
          dispenserId: d.id,
          nozzleId: n.id,
          readingValue: parseFloat(closingData[n.id] || ""),
          pumpTestingLitres: Math.max(0, parseFloat(testingData[n.id] || "0") || 0),
          notes: "",
        }))).filter(e => !isNaN(e.readingValue)),
      };
      await saveShiftReadings(payload);
      if (submit) await submitShiftReadings(currentShift.id, "CLOSING");
      showSuccess();
      if (submit) setStep("Payment");
    } catch (e) { setLocalError(e instanceof Error ? e.message : "Failed to save."); }
  };

  const handleSavePayment = async (submit: boolean) => {
    if (!currentShift) return;
    setLocalError(null);
    if (submit && totalCash === 0) { setLocalError("Enter payment collections before submitting."); return; }
    try {
      const payload: SalesFormData = {
        stationId: currentShift.stationId,
        shiftId: currentShift.id,
        scope: "fuel",
        expectedAmount: totalCollection,
        cashAmount: parseFloat(cash) || 0,
        upiAmount: parseFloat(upi) || 0,
        cardAmount: parseFloat(card) || 0,
        otherAmount: parseFloat(other) || 0,
        status: "Draft",
      };
      await saveSalesAndPayment(payload);
      if (submit) await submitShiftReconciliation(currentShift.id, "fuel");
      showSuccess();
      if (submit) setStep("Submit");
    } catch (e) { setLocalError(e instanceof Error ? e.message : "Failed to save."); }
  };

  const shiftWorkHeader = (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" asChild className="h-8 w-8 shrink-0">
            <Link href={ROUTES.ATTENDANT.SHIFTS}><ChevronLeft className="h-4 w-4" /></Link>
          </Button>
          <div className="flex-1">
            <h1 className="text-xl font-semibold tracking-tight">Shift Work</h1>
            <p className="text-xs text-muted-foreground">
              {currentShift ? `${currentShift.name} (${currentShift.shiftCode})` : "Fuel meters & lubricant stock shift entries"}
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-lg border border-border bg-muted/40 p-1">
          <button
            type="button"
            onClick={() => setWorkMode("fuel")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              workMode === "fuel"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Gauge className="h-3.5 w-3.5" />
            <span>Fuel Meters</span>
          </button>
          <button
            type="button"
            onClick={() => setWorkMode("lubricants")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              workMode === "lubricants"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Package className="h-3.5 w-3.5" />
            <span>Lubricants Stock</span>
          </button>
        </div>
      </div>
    </div>
  );

  if (workMode === "lubricants") {
    return (
      <div className="space-y-6 max-w-5xl mx-auto pb-24 select-none">
        {shiftWorkHeader}
        <AttendantLubricantsView
          embedded
          externalShiftId={selectedShiftId}
          onShiftIdChange={setSelectedShiftId}
        />
      </div>
    );
  }

  const waitingForAmounts = step !== "Opening" && (
    (pricesLoading && !prices.length) || (salesLoading && !allReconciliations.length)
  );
  if ((isLoading && (!currentShift || !readings.length)) || (currentShift && waitingForAmounts)) {
    return (
      <div className="space-y-6 max-w-lg mx-auto pb-24">
        {shiftWorkHeader}
        <SectionSkeleton form rows={4} />
      </div>
    );
  }

  if (!currentShift) {
    return (
      <div className="space-y-4 max-w-lg mx-auto pb-20">
        {shiftWorkHeader}
        <Card className="border-border shadow-sm">
          <CardHeader className="text-center pb-2">
            <AlertCircle className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
            <CardTitle>No Active Shift</CardTitle>
            <CardDescription>No active shift found for your account.</CardDescription>
          </CardHeader>
          <CardFooter className="flex justify-center pt-4">
            <Button variant="outline" asChild><Link href={ROUTES.ATTENDANT.SHIFTS}>Back to My Shift</Link></Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  const error = readingsError || salesError || shiftSubmitError || localError;

  const handleSubmitShift = async () => {
    if (!currentShift || isHistorical) return;
    setLocalError(null);
    try {
      await submitShift(currentShift.id, submitNotes.trim() || undefined);
      setConfirmOpen(false);
      setSubmitNotes("");
      setLocalSubmitted(true);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 5000);
    } catch (e) { setLocalError(e instanceof Error ? e.message : "Failed to submit shift."); setConfirmOpen(false); }
  };

  const statusIconMap = {
    complete: <CheckCircle2 className="h-5 w-5 text-emerald-600" />,
    pending: <CircleDot className="h-5 w-5 text-muted-foreground" />,
    warning: <AlertCircle className="h-5 w-5 text-amber-500" />,
  };

  return (
    <div className="space-y-6 max-w-lg mx-auto pb-24 select-none">
      {/* Header */}
      {shiftWorkHeader}

      <AttendantShiftHistorySelector
        activeShift={activeShift}
        historicalShifts={historicalShifts}
        selectedShiftId={selectedShiftId}
        onSelectShift={setSelectedShiftId}
        isHistorical={isHistorical}
      />

      {/* Step tabs */}
      <div className="flex rounded-lg border border-border overflow-hidden">
        {STEPS.map((s, i) => {
          const done = (s === "Opening" && isOpeningSubmitted) || (s === "Closing" && isClosingSubmitted) || (s === "Payment" && !!isPaymentSubmitted);
          return (
            <button
              key={s}
              onClick={() => setStep(s)}
              className={`flex-1 py-2 text-xs font-medium transition-colors flex items-center justify-center gap-1
                ${step === s ? "bg-primary text-primary-foreground" : "bg-muted/40 text-muted-foreground hover:bg-muted"}
                ${i > 0 ? "border-l border-border" : ""}`}
            >
              {done && <CheckCircle2 className="h-3 w-3" />}
              {s}
            </button>
          );
        })}
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {saveSuccess && (
        <Alert className="bg-emerald-50 text-emerald-900 border-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <AlertTitle>Saved</AlertTitle>
          <AlertDescription>Changes saved successfully.</AlertDescription>
        </Alert>
      )}

      {/* ── OPENING STEP ── */}
      {step === "Opening" && (
        <div className="space-y-4">
          {isOpeningSubmitted && !isReadOnly && (
            <Alert className="bg-blue-50 text-blue-900 border-blue-200">
              <CheckCircle2 className="h-4 w-4 text-blue-600" />
              <AlertTitle>Submitted</AlertTitle>
              <AlertDescription>Opening readings submitted for verification.</AlertDescription>
            </Alert>
          )}
          {dispensers.map(d => (
            <div key={d.id} className="space-y-3">
              <h3 className="text-sm font-semibold bg-muted/50 px-3 py-1.5 rounded-md border border-border">
                {d.name}
              </h3>
              {d.nozzles.map(n => {
                const rec = openingReadings.find(r => r.nozzleId === n.id);
                const readOnly = isReadOnly || (isOpeningSubmitted && rec?.status !== "Returned");
                return (
                  <Card key={n.id} className="border-border shadow-sm">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm">Nozzle {n.nozzleNumber}</span>
                          <Badge variant="outline" className="text-xs uppercase">{n.fuelType.name}</Badge>
                        </div>
                        {rec && <StatusBadge status={rec.status as never} size="sm" />}
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Opening Reading (Litres)</Label>
                        <Input
                          type="number" step="0.01" placeholder="e.g. 12345.67"
                          value={openingData[n.id] || ""}
                          onChange={e => setOpeningData(p => ({ ...p, [n.id]: e.target.value }))}
                          disabled={readOnly || isMutating}
                          className="font-mono text-sm"
                        />
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ))}

          {!isReadOnly && !isOpeningSubmitted && (
            <div className="fixed bottom-0 left-0 right-0 p-4 bg-card border-t z-10 flex gap-3 sm:relative sm:bg-transparent sm:border-0 sm:p-0">
              <Button variant="outline" className="flex-1" onClick={() => handleSaveOpening(false)} disabled={isMutating}>
                {isMutating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Save Draft
              </Button>
              <Button className="flex-1" onClick={() => handleSaveOpening(true)} disabled={isMutating}>
                {isMutating ? <Loader2 className="h-4 w-4 animate-spin" /> : "Submit & Next"}
              </Button>
            </div>
          )}
          {isOpeningSubmitted && (
            <Button className="w-full" onClick={() => setStep("Closing")}>Next: Closing Readings →</Button>
          )}
        </div>
      )}

      {/* ── CLOSING STEP ── */}
      {step === "Closing" && (
        <div className="space-y-4">
          {isClosingSubmitted && (
            <Alert className="bg-blue-50 text-blue-900 border-blue-200">
              <CheckCircle2 className="h-4 w-4 text-blue-600" />
              <AlertTitle>Submitted</AlertTitle>
              <AlertDescription>Closing readings submitted.</AlertDescription>
            </Alert>
          )}

          {/* Total collection preview */}
          <Card className="border-border shadow-sm">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Estimated Collection</p>
                <p className="text-2xl font-semibold font-mono">{fmt(totalCollection)}</p>
              </div>
              <IndianRupee className="h-8 w-8 text-muted-foreground/30" />
            </CardContent>
          </Card>

          {dispensers.map(d => (
            <div key={d.id} className="space-y-3">
              <h3 className="text-sm font-semibold bg-muted/50 px-3 py-1.5 rounded-md border border-border">
                {d.name}
              </h3>
              {d.nozzles.map(n => {
                const rec = closingReadings.find(r => r.nozzleId === n.id);
                const readOnly = isReadOnly || (isClosingSubmitted && rec?.status !== "Returned");
                const calc = nozzleCalcs[n.id];
                const openVal = openingData[n.id];
                const closeVal = closingData[n.id];
                const isLower = openVal && closeVal && parseFloat(closeVal) < parseFloat(openVal);

                return (
                  <Card key={n.id} className={`border-border shadow-sm ${isLower ? "border-amber-400/50" : ""}`}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm">Nozzle {n.nozzleNumber}</span>
                          <Badge variant="outline" className="text-xs uppercase">{n.fuelType.name}</Badge>
                        </div>
                        {rec && <StatusBadge status={rec.status as never} size="sm" />}
                      </div>

                      <div className="grid grid-cols-2 gap-3 mb-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs text-muted-foreground">Opening Reading</Label>
                          <div className="h-9 px-3 py-2 border rounded-md bg-muted/40 font-mono text-xs text-muted-foreground flex items-center">
                            {openVal || "N/A"}
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs text-muted-foreground">Closing Reading</Label>
                          <Input
                            type="number" step="0.01" placeholder="e.g. 12543.67"
                            value={closeVal || ""}
                            onChange={e => setClosingData(p => ({ ...p, [n.id]: e.target.value }))}
                            disabled={readOnly || isMutating}
                            className={`h-9 font-mono text-xs ${isLower ? "border-amber-500" : ""}`}
                          />
                          {isLower && <p className="text-xs text-amber-600 flex items-center gap-0.5"><AlertTriangle className="h-3 w-3" /> Lower than opening</p>}
                        </div>
                      </div>

                      <div className="mb-3 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs text-muted-foreground">Pump Testing (Litres)</Label>
                          <span className="text-xs text-muted-foreground">5L test poured back into tank (optional)</span>
                        </div>
                        <Input
                          type="number" step="0.01" min="0" placeholder="0"
                          value={testingData[n.id] || ""}
                          onChange={e => setTestingData(p => ({ ...p, [n.id]: e.target.value }))}
                          disabled={readOnly || isMutating}
                          className="h-8 font-mono text-xs"
                        />
                      </div>

                      {calc && calc.rawQty > 0 && (
                        <div className="rounded bg-muted/40 p-2 text-xs space-y-1 border">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Meter Dispensed:</span>
                            <span className="font-mono font-medium">{calc.rawQty.toFixed(2)} L</span>
                          </div>
                          {calc.testing > 0 && (
                            <div className="flex justify-between text-amber-700 dark:text-amber-400">
                              <span>Less: Pump Testing:</span>
                              <span className="font-mono">-{calc.testing.toFixed(2)} L</span>
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Net Billable Sold:</span>
                            <span className="font-mono font-semibold">{calc.qty.toFixed(2)} L</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Rate (auto):</span>
                            <span className="font-mono">₹{calc.rate.toFixed(2)}/L</span>
                          </div>
                          <div className="flex justify-between border-t pt-1">
                            <span className="text-muted-foreground">Gross:</span>
                            <span className="font-mono font-semibold text-foreground">{fmt(calc.gross)}</span>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ))}

          {!isReadOnly && !isClosingSubmitted && (
            <div className="space-y-3">
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Error</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <div className="fixed bottom-0 left-0 right-0 p-4 bg-card border-t z-10 flex gap-3 sm:relative sm:bg-transparent sm:border-0 sm:p-0">
                <Button variant="outline" className="flex-1" onClick={() => handleSaveClosing(false)} disabled={isMutating}>
                  {isMutating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  Save Draft
                </Button>
                <Button className="flex-1" onClick={() => handleSaveClosing(true)} disabled={isMutating}>
                  {isMutating ? <Loader2 className="h-4 w-4 animate-spin" /> : "Submit & Next"}
                </Button>
              </div>
            </div>
          )}
          {isClosingSubmitted && (
            <Button className="w-full" onClick={() => setStep("Payment")}>Next: Payment →</Button>
          )}
        </div>
      )}

      {/* ── SUBMIT STEP ── */}
      {step === "Submit" && (
        <div className="space-y-4">
          {isShiftAlreadySubmitted && (
            <Alert className="bg-blue-50 text-blue-900 border-blue-200">
              <CheckCircle2 className="h-4 w-4 text-blue-600" />
              <AlertTitle>
                {currentShift.status === "Verified" ? "Shift Verified" :
                 currentShift.status === "Closed" ? "Shift Closed" : "Shift Submitted"}
              </AlertTitle>
              <AlertDescription>
                {currentShift.status === "Verified" ? "Your shift has been verified by the Station Manager." :
                 currentShift.status === "Closed" ? "Your shift is closed." :
                 "Your shift has been submitted and is awaiting Manager verification."}
              </AlertDescription>
            </Alert>
          )}

          {currentShift.status === "Open" && currentShift.notes?.includes("Revision requested:") && (
            <Alert variant="destructive">
              <ShieldAlert className="h-4 w-4" />
              <AlertTitle>Returned for Revision</AlertTitle>
              <AlertDescription className="text-xs">
                {currentShift.notes?.split("|").map(s => s.trim()).find(s => s.startsWith("Revision requested:"))?.replace("Revision requested:", "").trim() ||
                  "The Manager has returned this shift for corrections."}
              </AlertDescription>
            </Alert>
          )}

          <Card className="border-border shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4 text-primary" />
                Submission Readiness
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 space-y-2">
              {checklistItems.map(item => (
                <div key={item.label} className="flex items-center gap-3 rounded-lg border p-3 bg-card">
                  {statusIconMap[item.status]}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.detail}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {!isShiftAlreadySubmitted && !isHistorical && currentShift.status === "Open" && (
            <div className="fixed bottom-0 left-0 right-0 p-4 bg-card border-t z-10 flex flex-col gap-2 sm:relative sm:bg-transparent sm:border-0 sm:p-0">
              {hasChecklistWarnings && (
                <p className="text-xs text-amber-600 text-center">Some steps have pending items. You may still submit.</p>
              )}
              <Button
                className="w-full" size="lg"
                onClick={() => setConfirmOpen(true)}
                disabled={isMutating || !canSubmitShift(currentShift)}
              >
                {isMutating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                Submit Shift for Verification
              </Button>
            </div>
          )}

          {isShiftAlreadySubmitted && (
            <div className="pt-2 flex justify-center">
              <Button variant="outline" asChild><Link href={ROUTES.ATTENDANT.SHIFTS}>Return to My Shift</Link></Button>
            </div>
          )}
        </div>
      )}

      {/* ── PAYMENT STEP ── */}
      {step === "Payment" && (
        <div className="space-y-4">
          {isPaymentSubmitted && (
            <Alert className="bg-blue-50 text-blue-900 border-blue-200">
              <CheckCircle2 className="h-4 w-4 text-blue-600" />
              <AlertTitle>Submitted</AlertTitle>
              <AlertDescription>Payment collections submitted for reconciliation.</AlertDescription>
            </Alert>
          )}
          {isPaymentSubmitted && !isShiftAlreadySubmitted && (
            <Alert className="bg-amber-50 text-amber-900 border-amber-200">
              <AlertCircle className="h-4 w-4 text-amber-600" />
              <AlertTitle>Next Step</AlertTitle>
              <AlertDescription>Go to the Submit tab to submit your shift for manager verification.</AlertDescription>
            </Alert>
          )}

          {/* Expected total */}
          <Card className="border-border shadow-sm">
            <CardContent className="p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Expected Collection (Fuel Meters)</span>
                <span className="font-mono font-semibold">{fmt(totalCollection)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total Entered</span>
                <span className="font-mono font-semibold">{fmt(totalCash)}</span>
              </div>
              {totalCollection > 0 && (
                <div className={`flex justify-between text-sm border-t pt-2 font-semibold ${Math.abs(variance) > 0.01 ? variance < 0 ? "text-rose-600" : "text-amber-600" : "text-emerald-600"}`}>
                  <span>Variance</span>
                  <span className="font-mono">{fmt(variance)}</span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm">
            <CardContent className="p-4 space-y-4">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <IndianRupee className="h-4 w-4 text-primary" />
                Payment Collections (INR)
              </h3>
              {PAYMENT_METHODS.map(pm => {
                const stateMap: Record<string, [string, (v: string) => void]> = {
                  cash: [cash, setCash], upi: [upi, setUpi], card: [card, setCard], other: [other, setOther],
                };
                const [value, setValue] = stateMap[pm.key];
                const Icon = pm.icon;
                const readOnly = isReadOnly || !!isPaymentLocked;
                return (
                  <div key={pm.key} className="space-y-1.5">
                    <Label className={`text-xs text-muted-foreground flex items-center gap-1.5`}>
                      <Icon className={`h-3.5 w-3.5 ${pm.color}`} />{pm.label}
                    </Label>
                    <Input
                      type="number" step="0.01" min="0" placeholder="0.00"
                      value={value}
                      onChange={e => setValue(e.target.value)}
                      disabled={readOnly || isMutating}
                      className="h-9 font-mono text-sm font-semibold"
                    />
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {!isReadOnly && !isPaymentLocked && (
            <div className="fixed bottom-0 left-0 right-0 p-4 bg-card border-t z-10 flex gap-3 sm:relative sm:bg-transparent sm:border-0 sm:p-0">
              <Button variant="outline" className="flex-1" onClick={() => handleSavePayment(false)} disabled={isMutating}>
                {isMutating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Save Draft
              </Button>
              <Button className="flex-1" onClick={() => handleSavePayment(true)} disabled={isMutating || totalCash === 0}>
                {isMutating ? <Loader2 className="h-4 w-4 animate-spin" /> : isPaymentSubmitted ? "Update & Resubmit" : "Submit & Next"}
              </Button>
            </div>
          )}

          {isReadOnly && (
            <div className="p-3 bg-muted/40 rounded-lg border flex items-center gap-2 text-xs text-muted-foreground">
              <Lock className="h-4 w-4 shrink-0" />
              <span>This shift is archived and read-only.</span>
            </div>
          )}
          {isPaymentSubmitted && !isReadOnly && (
            <Button className="w-full" onClick={() => setStep("Submit")}>Next: Submit Shift →</Button>
          )}
        </div>
      )}

      {/* Confirmation Dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Send className="h-5 w-5 text-primary" />
              Submit Shift
            </DialogTitle>
            <DialogDescription className="text-xs">
              This will submit your shift to the Station Manager for verification.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="submit-notes" className="text-xs font-semibold">Notes (Optional)</Label>
            <Textarea
              id="submit-notes"
              placeholder="Any remarks for the Station Manager..."
              value={submitNotes}
              onChange={e => setSubmitNotes(e.target.value)}
              rows={2}
              className="text-xs"
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setConfirmOpen(false)} disabled={isMutating} className="text-xs">Cancel</Button>
            <Button onClick={handleSubmitShift} disabled={isMutating} className="text-xs gap-1.5">
              {isMutating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
              Confirm Submission
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
