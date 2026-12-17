"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { InlineSkeleton, SectionSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import Link from "next/link";
import {
  Droplets,
  Save,
  Send,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ChevronLeft,
  Plus,
  Minus,
  IndianRupee,
  Loader2,
  RotateCcw,
  Trash2,
  Banknote,
  QrCode,
  CreditCard,
  Layers,
  ClipboardCheck,
  CircleDot,
  Lock,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import {
  LubricantCategory,
  LubricantProduct,
  LubricantSaleEntry,
  LubricantSaleInput,
} from "@/types/lubricants";
import { SalesFormData, ShiftExpectedBreakdown } from "@/types/sales";
import {
  LUBRICANT_CATEGORIES,
  getTodayDateString,
} from "@/mocks/lubricants/lubricantMockData";
import {
  formatLubricantBaseQty,
  formatLubricantEntryQty,
} from "../services/lubricantService";
import { useLubricants } from "../hooks/useLubricants";
import { LubricantStatusBadge } from "./LubricantStatusBadge";
import { useAttendantShiftHistory } from "@/features/shifts/hooks/useAttendantShiftHistory";
import { AttendantShiftHistorySelector } from "@/features/shifts/components/AttendantShiftHistorySelector";
import { useSales } from "@/features/sales/hooks/useSales";
import { useAuth } from "@/lib/auth/AuthContext";
import { useShell } from "@/components/layout/ShellContext";
import { ROUTES } from "@/lib/constants/routes";
import { formatCurrency, cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const STEPS = ["Opening", "Closing", "Payment", "Submit"] as const;
type Step = (typeof STEPS)[number];

const PAYMENT_METHODS = [
  { key: "cash" as const, label: "Cash", icon: Banknote, color: "text-emerald-600" },
  { key: "upi" as const, label: "UPI / QR", icon: QrCode, color: "text-blue-600" },
  { key: "card" as const, label: "Card / POS", icon: CreditCard, color: "text-indigo-600" },
  { key: "other" as const, label: "Other", icon: Layers, color: "text-slate-600" },
];

interface DraftLine {
  key: string; // `${productId}::${packOptionId}`
  productId: string;
  packOptionId: string;
  openingQty: string;
  closingQty: string;
  unitRate: string;
  notes: string;
}

export interface AttendantLubricantsViewProps {
  /** When true, omits the standalone page header for hosting inside Shift Work. */
  embedded?: boolean;
  /** Optional externally-controlled shift selection from Shift Work wrapper. */
  externalShiftId?: string;
  onShiftIdChange?: (shiftId: string) => void;
}

export function AttendantLubricantsView({
  embedded = false,
  externalShiftId,
  onShiftIdChange,
}: AttendantLubricantsViewProps = {}) {
  const { user: authUser, role } = useAuth();
  const { currentStation } = useShell();
  const {
    activeShift,
    historicalShifts,
    selectedShift,
    selectedShiftId,
    setSelectedShiftId,
    isLoading: shiftsLoading,
  } = useAttendantShiftHistory(externalShiftId);
  const {
    allReconciliations,
    isLoading: salesLoading,
    getShiftExpected,
    saveSalesAndPayment,
    submitShiftReconciliation,
    isMutating: salesMutating,
    error: salesError,
  } = useSales();

  const currentShift = selectedShift || activeShift;
  const stationId =
    currentShift?.stationId || authUser?.stationId || currentStation?.id || "stn-01";
  const shiftId = currentShift?.id || "sh-01";
  const shiftCode = currentShift?.shiftCode || "SH-DAILY";
  const attendantId = authUser?.id || "usr-attendant-01";
  const attendantName = authUser?.fullName || "Ramesh Kannan";

  const [step, setStep] = React.useState<Step>("Opening");
  const [saleDateOverride, setSaleDateOverride] = React.useState<string | null>(null);
  const saleDate = saleDateOverride ?? currentShift?.shiftDate ?? getTodayDateString();

  const [extraPackKeys, setExtraPackKeys] = React.useState<Record<string, string[]>>({});
  const [activePackByProduct, setActivePackByProduct] = React.useState<Record<string, string>>({});
  const [draftLines, setDraftLines] = React.useState<Record<string, DraftLine>>({});
  const [submittedToManager, setSubmittedToManager] = React.useState(false);

  // Payment step state (null means mirror persisted reconciliation)
  const [cashDraft, setCashDraft] = React.useState<string | null>(null);
  const [upiDraft, setUpiDraft] = React.useState<string | null>(null);
  const [cardDraft, setCardDraft] = React.useState<string | null>(null);
  const [otherDraft, setOtherDraft] = React.useState<string | null>(null);

  const [expectedShift, setExpectedShift] = React.useState<string>();
  const [shiftExpected, setShiftExpected] = React.useState<ShiftExpectedBreakdown | null>(null);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [localSubmitted, setLocalSubmitted] = React.useState(false);

  const [actionMessage, setActionMessage] = React.useState<{
    type: "success" | "submitted" | "error";
    title: string;
    description: string;
  } | null>(null);

  const {
    catalog,
    entries,
    isLoading: lubsLoading,
    isMutating: lubsMutating,
    error: lubError,
    saveOrUpdateBatch,
    deleteEntry,
  } = useLubricants({
    stationId,
    ...(saleDateOverride ? { saleDate: saleDateOverride } : { shiftId }),
  });

  const existingRecon = React.useMemo(
    () =>
      allReconciliations.find(
        (r) =>
          r.shiftId === shiftId &&
          (r.id.startsWith("pr-lub-") || r.salesRecordIds?.includes("LUBRICANTS"))
      ) || null,
    [allReconciliations, shiftId]
  );

  // Sync Lubricants-only expected total with backend
  React.useEffect(() => {
    let cancelled = false;
    getShiftExpected(shiftId, stationId)
      .then((res) => {
        if (!cancelled) {
          setShiftExpected(res);
          setExpectedShift(shiftId);
        }
      })
      .catch(() => {
        if (!cancelled) setExpectedShift(shiftId);
      });
    return () => {
      cancelled = true;
    };
  }, [getShiftExpected, shiftId, stationId, entries, existingRecon]);

  const handleSelectShift = (newShiftId: string) => {
    setSelectedShiftId(newShiftId);
    onShiftIdChange?.(newShiftId);
    setSaleDateOverride(null);
    setDraftLines({});
    setActivePackByProduct({});
    setExtraPackKeys({});
    setCashDraft(null);
    setUpiDraft(null);
    setCardDraft(null);
    setOtherDraft(null);
    setSubmittedToManager(false);
    setLocalSubmitted(false);
    setActionMessage(null);
  };

  const persistedByKey = React.useMemo(() => {
    const map: Record<string, LubricantSaleEntry> = {};
    for (const entry of entries) {
      if (saleDateOverride && entry.saleDate !== saleDateOverride) continue;
      if (!saleDateOverride && currentShift && entry.shiftId !== currentShift.id) continue;
      const key = `${entry.productId}::${entry.packOptionId}`;
      if (!map[key] || map[key].status === "Verified") {
        map[key] = entry;
      }
    }
    return map;
  }, [entries, saleDateOverride, currentShift]);

  const persistedLineInfo = React.useMemo(() => {
    const lines: Record<string, DraftLine> = {};
    const activePacks: Record<string, string> = {};
    const extras: Record<string, string[]> = {};

    for (const entry of Object.values(persistedByKey)) {
      const key = `${entry.productId}::${entry.packOptionId}`;
      lines[key] = {
        key,
        productId: entry.productId,
        packOptionId: entry.packOptionId,
        openingQty: String(entry.openingQty),
        closingQty: String(entry.closingQty),
        unitRate: String(entry.unitRate),
        notes: entry.notes || "",
      };

      if (!activePacks[entry.productId]) {
        activePacks[entry.productId] = entry.packOptionId;
      } else if (activePacks[entry.productId] !== entry.packOptionId) {
        const list = extras[entry.productId] || [];
        if (!list.includes(entry.packOptionId)) {
          list.push(entry.packOptionId);
        }
        extras[entry.productId] = list;
      }
    }

    return { lines, activePacks, extras };
  }, [persistedByKey]);

  const effectiveLines = React.useMemo<Record<string, DraftLine>>(
    () => ({
      ...persistedLineInfo.lines,
      ...draftLines,
    }),
    [persistedLineInfo.lines, draftLines]
  );

  const getProductLineKeys = React.useCallback(
    (product: LubricantProduct): string[] => {
      const primaryPackId =
        activePackByProduct[product.id] ||
        persistedLineInfo.activePacks[product.id] ||
        product.defaultPackId;
      const mergedExtras = Array.from(
        new Set([
          ...(persistedLineInfo.extras[product.id] || []),
          ...(extraPackKeys[product.id] || []),
        ])
      );
      const packIds = [primaryPackId, ...mergedExtras.filter((id) => id !== primaryPackId)];
      return packIds.map((packId) => `${product.id}::${packId}`);
    },
    [activePackByProduct, extraPackKeys, persistedLineInfo]
  );

  const updateLineField = (
    product: LubricantProduct,
    packOptionId: string,
    field: keyof Omit<DraftLine, "key" | "productId" | "packOptionId">,
    value: string
  ) => {
    const key = `${product.id}::${packOptionId}`;
    const pack = product.packOptions.find((p) => p.id === packOptionId) || product.packOptions[0];

    setSubmittedToManager(false);
    setDraftLines((prev) => {
      const current = prev[key] ||
        persistedLineInfo.lines[key] || {
          key,
          productId: product.id,
          packOptionId,
          openingQty: "",
          closingQty: "",
          unitRate: String(pack.defaultRate),
          notes: "",
        };
      return {
        ...prev,
        [key]: {
          ...current,
          [field]: value,
        },
      };
    });
  };

  const adjustQty = (
    product: LubricantProduct,
    packOptionId: string,
    field: "openingQty" | "closingQty",
    delta: number
  ) => {
    const key = `${product.id}::${packOptionId}`;
    const pack = product.packOptions.find((p) => p.id === packOptionId) || product.packOptions[0];
    const stepSize = pack.unitKind === "ml" ? delta * 50 : delta;
    const currentVal = parseFloat(effectiveLines[key]?.[field] || "0") || 0;
    const nextVal = Math.max(0, currentVal + stepSize);
    updateLineField(product, packOptionId, field, nextVal === 0 ? "" : String(nextVal));
  };

  const handlePackChange = (product: LubricantProduct, oldPackId: string, newPackId: string) => {
    const oldKey = `${product.id}::${oldPackId}`;
    const newKey = `${product.id}::${newPackId}`;
    const newPack = product.packOptions.find((p) => p.id === newPackId) || product.packOptions[0];

    setSubmittedToManager(false);
    setActivePackByProduct((prev) => ({ ...prev, [product.id]: newPackId }));
    setDraftLines((prev) => {
      const existingOld = prev[oldKey];
      const next = { ...prev };
      if (existingOld && !persistedByKey[oldKey]) {
        delete next[oldKey];
      }
      if (!next[newKey]) {
        next[newKey] = {
          key: newKey,
          productId: product.id,
          packOptionId: newPackId,
          openingQty: existingOld && !persistedByKey[oldKey] ? existingOld.openingQty : "",
          closingQty: existingOld && !persistedByKey[oldKey] ? existingOld.closingQty : "",
          unitRate: String(newPack.defaultRate),
          notes: existingOld && !persistedByKey[oldKey] ? existingOld.notes : "",
        };
      }
      return next;
    });
  };

  const handleAddExtraPack = (product: LubricantProduct) => {
    const usedPackIds = new Set(getProductLineKeys(product).map((k) => k.split("::")[1]));
    const available = product.packOptions.find((p) => !usedPackIds.has(p.id));
    if (!available) return;

    setExtraPackKeys((prev) => ({
      ...prev,
      [product.id]: [...(prev[product.id] || []), available.id],
    }));
  };

  const liveTotals = React.useMemo(() => {
    let totalOpening = 0;
    let totalClosing = 0;
    let totalSold = 0;
    let totalRevenue = 0;
    let totalLiquidMl = 0;
    let totalGreaseGrams = 0;
    let totalPackets = 0;
    let activeLines = 0;
    let editableLines = 0;
    let invalidCount = 0;
    let missingClosingCount = 0;

    for (const line of Object.values(effectiveLines)) {
      const hasOpen = line.openingQty !== "" && !Number.isNaN(parseFloat(line.openingQty));
      const hasClose = line.closingQty !== "" && !Number.isNaN(parseFloat(line.closingQty));
      if (!hasOpen && !hasClose) continue;

      const openVal = hasOpen ? parseFloat(line.openingQty) : 0;
      const closeVal = hasClose ? parseFloat(line.closingQty) : 0;
      if (openVal === 0 && closeVal === 0) continue;

      const product = catalog.find((p) => p.id === line.productId);
      const pack =
        product?.packOptions.find((pk) => pk.id === line.packOptionId) || product?.packOptions[0];
      if (!product || !pack) continue;

      activeLines += 1;
      editableLines += 1;

      if (openVal < 0 || closeVal < 0 || (hasClose && closeVal > openVal)) {
        invalidCount += 1;
        continue;
      }

      if (hasOpen && !hasClose) {
        missingClosingCount += 1;
      }

      const effectiveClose = hasClose ? closeVal : openVal;
      const sold = Math.max(0, openVal - effectiveClose);
      const rate = parseFloat(line.unitRate || String(pack.defaultRate)) || 0;

      totalOpening += openVal;
      totalClosing += effectiveClose;
      totalSold += sold;
      totalRevenue += sold * rate;

      if (pack.unitKind === "packets") totalPackets += sold;
      if (pack.baseUnit === "ml") totalLiquidMl += sold * pack.baseQuantity;
      else totalGreaseGrams += sold * pack.baseQuantity;
    }

    return {
      activeLines,
      editableLines,
      invalidCount,
      missingClosingCount,
      totalOpening,
      totalClosing,
      totalSold,
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalLiquidMl,
      totalGreaseGrams,
      totalPackets,
    };
  }, [effectiveLines, catalog]);

  const groupedCatalog = React.useMemo(() => {
    const groups: Partial<Record<LubricantCategory, LubricantProduct[]>> = {};
    for (const product of catalog) {
      if (!groups[product.category]) groups[product.category] = [];
      groups[product.category]!.push(product);
    }
    return groups;
  }, [catalog]);

  // Step & Submission status helpers
  const shiftEntries = React.useMemo(() => Object.values(persistedByKey), [persistedByKey]);
  const isLubOpeningSaved = shiftEntries.length > 0;
  const isLubClosingSubmitted =
    submittedToManager ||
    (shiftEntries.length > 0 &&
      shiftEntries.every((e) => e.status === "Submitted" || e.status === "Verified"));
  const isPaymentSubmitted =
    !!existingRecon && existingRecon.status !== "Draft" && existingRecon.status !== "Returned";
  const isPaymentLocked =
    existingRecon?.status === "Reconciled" || existingRecon?.status === "Under Reconciliation";
  const isLubShiftFinalized =
    currentShift?.status === "Verified" ||
    currentShift?.status === "Closed" ||
    (shiftEntries.length > 0 && shiftEntries.every((e) => e.status === "Verified"));
  const isShiftAlreadySubmitted =
    localSubmitted ||
    isLubShiftFinalized ||
    (isLubClosingSubmitted && isPaymentSubmitted);
  // Allow entering & submitting Lubricants on Submitted shifts before Manager verifies/closes
  const isReadOnly = isLubShiftFinalized;
  const isFuelSubmittedOpenForLubs =
    currentShift?.status === "Submitted" && !isReadOnly;

  // Derived payment values
  const persistedCash = existingRecon?.paymentBreakdown.find((b) => b.method === "CASH")?.amount;
  const persistedUpi = existingRecon?.paymentBreakdown.find((b) => b.method === "UPI")?.amount;
  const persistedCard = existingRecon?.paymentBreakdown.find((b) => b.method === "CARD")?.amount;
  const persistedOther = existingRecon?.paymentBreakdown.find((b) => b.method === "OTHER")?.amount;

  const cash = cashDraft ?? (persistedCash ? String(persistedCash) : "");
  const upi = upiDraft ?? (persistedUpi ? String(persistedUpi) : "");
  const card = cardDraft ?? (persistedCard ? String(persistedCard) : "");
  const other = otherDraft ?? (persistedOther ? String(persistedOther) : "");

  const numCash = parseFloat(cash) || 0;
  const numUpi = parseFloat(upi) || 0;
  const numCard = parseFloat(card) || 0;
  const numOther = parseFloat(other) || 0;
  const totalCashEntered = Number((numCash + numUpi + numCard + numOther).toFixed(2));

  const lubExpected = Number(
    Math.max(shiftExpected?.lubricantsExpected ?? 0, liveTotals.totalRevenue).toFixed(2)
  );
  const totalExpected = lubExpected;
  const variance = totalExpected > 0 ? Number((totalCashEntered - totalExpected).toFixed(2)) : 0;

  const buildLubInputs = (mode: "opening" | "closing", submitClosing: boolean): { inputs: LubricantSaleInput[]; errors: string[] } => {
    const inputs: LubricantSaleInput[] = [];
    const errors: string[] = [];

    for (const line of Object.values(effectiveLines)) {
      const hasOpen = line.openingQty !== "" && !Number.isNaN(parseFloat(line.openingQty));
      const hasClose = line.closingQty !== "" && !Number.isNaN(parseFloat(line.closingQty));
      if (!hasOpen && !hasClose) continue;

      const product = catalog.find((p) => p.id === line.productId);
      const pack = product?.packOptions.find((pk) => pk.id === line.packOptionId);
      if (!product || !pack) continue;

      const openVal = hasOpen ? parseFloat(line.openingQty) : 0;
      const closeVal = hasClose ? parseFloat(line.closingQty) : openVal;

      if (openVal === 0 && closeVal === 0) continue;

      if (openVal < 0 || closeVal < 0) {
        errors.push(`${product.name}: Stock counts cannot be negative.`);
        continue;
      }

      if (hasClose && closeVal > openVal) {
        errors.push(
          `${product.name} (${pack.label}): Closing stock (${closeVal}) cannot be greater than Opening stock (${openVal}).`
        );
        continue;
      }

      if (mode === "closing" && submitClosing && hasOpen && !hasClose) {
        errors.push(
          `${product.name} (${pack.label}): Please enter Closing stock before submitting.`
        );
        continue;
      }

      inputs.push({
        stationId,
        shiftId,
        shiftCode,
        saleDate,
        attendantId,
        attendantName,
        productId: product.id,
        productName: product.name,
        category: product.category,
        subCategory: product.subCategory,
        gradeOrVariant: product.gradeOrVariant,
        packOptionId: pack.id,
        packLabel: pack.label,
        unitKind: pack.unitKind,
        unitLabel: pack.unitLabel,
        basePerUnit: pack.baseQuantity,
        baseUnit: pack.baseUnit,
        openingQty: openVal,
        closingQty: closeVal,
        unitRate: parseFloat(line.unitRate || String(pack.defaultRate)) || pack.defaultRate,
        notes: line.notes.trim() || undefined,
        status: mode === "closing" && submitClosing ? "Submitted" : "Draft",
      });
    }

    return { inputs, errors };
  };

  const handleSaveOpeningStep = async (advanceNext: boolean) => {
    setActionMessage(null);
    const { inputs, errors } = buildLubInputs("opening", false);

    if (errors.length > 0) {
      setActionMessage({ type: "error", title: "Invalid Opening Stock", description: errors[0] });
      return;
    }
    if (inputs.length === 0) {
      setActionMessage({
        type: "error",
        title: "No Opening Stock Entered",
        description: "Enter Opening Stock counts for sold lubricants before saving.",
      });
      return;
    }

    try {
      const saved = await saveOrUpdateBatch(inputs, false);
      setActionMessage({
        type: "success",
        title: advanceNext ? "Opening Saved — Enter Closing Stock" : "Opening Draft Saved",
        description: `${saved.length} opening stock line(s) saved. Now enter closing stock to calculate sales.`,
      });
      if (advanceNext) setStep("Closing");
    } catch (err: unknown) {
      setActionMessage({
        type: "error",
        title: "Save Failed",
        description: err instanceof Error ? err.message : "Could not save opening lubricant counts.",
      });
    }
  };

  const handleSaveClosingStep = async (submitToManagerFlag: boolean) => {
    setActionMessage(null);
    const { inputs, errors } = buildLubInputs("closing", submitToManagerFlag);

    if (errors.length > 0) {
      setActionMessage({ type: "error", title: "Invalid Closing Readings", description: errors[0] });
      return;
    }
    if (inputs.length === 0) {
      setActionMessage({
        type: "error",
        title: "No Stock Readings Entered",
        description: "Enter Opening and Closing stock counts before saving.",
      });
      return;
    }

    try {
      const saved = await saveOrUpdateBatch(inputs, submitToManagerFlag);
      setSubmittedToManager(submitToManagerFlag);
      setActionMessage({
        type: submitToManagerFlag ? "submitted" : "success",
        title: submitToManagerFlag ? "Closing Sales Submitted to Manager" : "Closing Draft Saved",
        description: submitToManagerFlag
          ? `${saved.length} lubricant reading(s) (${formatCurrency(liveTotals.totalRevenue)} total) submitted. Proceed to Payment handover.`
          : `${saved.length} lubricant reading(s) saved as draft.`,
      });
      if (submitToManagerFlag) setStep("Payment");
    } catch (err: unknown) {
      setActionMessage({
        type: "error",
        title: "Save Failed",
        description: err instanceof Error ? err.message : "Could not save lubricant records.",
      });
    }
  };

  const handleSavePaymentStep = async (submitPayment: boolean) => {
    setActionMessage(null);
    if (submitPayment && totalCashEntered <= 0) {
      setActionMessage({
        type: "error",
        title: "Enter Payment Collection",
        description: "Please record Cash, UPI, Card, or Other collection amounts before submitting.",
      });
      return;
    }

    try {
      const payload: SalesFormData = {
        stationId,
        shiftId,
        scope: "lubricants",
        expectedAmount: lubExpected,
        cashAmount: numCash,
        upiAmount: numUpi,
        cardAmount: numCard,
        otherAmount: numOther,
        status: "Draft",
      };
      await saveSalesAndPayment(payload);
      if (submitPayment) {
        await submitShiftReconciliation(shiftId, "lubricants");
      }
      setActionMessage({
        type: submitPayment ? "submitted" : "success",
        title: submitPayment ? "Lubricant Payment Submitted" : "Lubricant Payment Draft Saved",
        description: submitPayment
          ? `Collected ${formatCurrency(totalCashEntered)} (Lubricants Expected ${formatCurrency(lubExpected)}) submitted for Manager verification.`
          : `Draft lubricant collection of ${formatCurrency(totalCashEntered)} saved.`,
      });
      if (submitPayment) setStep("Submit");
    } catch (err: unknown) {
      setActionMessage({
        type: "error",
        title: "Payment Save Failed",
        description: err instanceof Error ? err.message : "Could not save payment reconciliation.",
      });
    }
  };

  const checklistItems = React.useMemo(() => {
    type CheckStatus = "complete" | "pending" | "warning";
    const items: { label: string; detail: string; status: CheckStatus; href?: string }[] = [];

    items.push(
      shiftEntries.length === 0
        ? { label: "Opening Lubricant Stock", detail: "No lubricant opening stock recorded", status: "pending" }
        : {
            label: "Opening Lubricant Stock",
            detail: `${shiftEntries.length} pack line(s) • ${liveTotals.totalOpening.toLocaleString()} opening units`,
            status: "complete",
          }
    );

    const submittedCount = shiftEntries.filter((e) => e.status === "Submitted" || e.status === "Verified").length;
    const draftCount = shiftEntries.filter((e) => e.status === "Draft").length;
    items.push(
      shiftEntries.length === 0
        ? { label: "Closing Lubricant Sales", detail: "No closing stock calculated", status: "pending" }
        : draftCount > 0
        ? {
            label: "Closing Lubricant Sales",
            detail: `${submittedCount}/${shiftEntries.length} submitted (${draftCount} draft) • ${formatCurrency(liveTotals.totalRevenue)}`,
            status: "warning",
          }
        : {
            label: "Closing Lubricant Sales",
            detail: `${submittedCount} line(s) submitted • ${formatCurrency(liveTotals.totalRevenue)}`,
            status: "complete",
          }
    );

    items.push(
      !existingRecon
        ? { label: "Lubricant Payment Collection", detail: "No cash/UPI/card handover recorded for lubricants", status: "pending" }
        : existingRecon.status === "Draft" || existingRecon.status === "Returned"
        ? {
            label: "Lubricant Payment Collection",
            detail: `${existingRecon.status} (${formatCurrency(existingRecon.recordedAmount)})`,
            status: "warning",
          }
        : {
            label: "Lubricant Payment Collection",
            detail: `${existingRecon.status} • Collected ${formatCurrency(existingRecon.recordedAmount)} vs Expected ${formatCurrency(existingRecon.expectedAmount)}`,
            status: "complete",
          }
    );

    return items;
  }, [shiftEntries, liveTotals, existingRecon]);

  const handleFinalLubricantSubmit = async () => {
    if (!currentShift || isReadOnly) return;
    setActionMessage(null);
    try {
      const { inputs, errors } = buildLubInputs("closing", true);
      if (errors.length > 0) {
        setConfirmOpen(false);
        setActionMessage({ type: "error", title: "Invalid Readings", description: errors[0] });
        return;
      }
      if (inputs.length > 0) {
        await saveOrUpdateBatch(inputs, true);
        setSubmittedToManager(true);
      }
      if (totalCashEntered > 0) {
        await saveSalesAndPayment({
          stationId,
          shiftId,
          scope: "lubricants",
          expectedAmount: lubExpected,
          cashAmount: numCash,
          upiAmount: numUpi,
          cardAmount: numCard,
          otherAmount: numOther,
          status: "Draft",
        });
        await submitShiftReconciliation(shiftId, "lubricants");
      } else if (existingRecon && (existingRecon.status === "Draft" || existingRecon.status === "Returned")) {
        await submitShiftReconciliation(shiftId, "lubricants");
      }
      setConfirmOpen(false);
      setLocalSubmitted(true);
      setActionMessage({
        type: "submitted",
        title: "Lubricant Sales Submitted to Manager",
        description: "Lubricant stock counts and collections are now in the Manager Dashboard & Verification queue.",
      });
    } catch (err: unknown) {
      setConfirmOpen(false);
      setActionMessage({
        type: "error",
        title: "Submit Failed",
        description: err instanceof Error ? err.message : "Could not submit lubricant sales.",
      });
    }
  };

  const isLoading = shiftsLoading || lubsLoading || (salesLoading && !allReconciliations.length);
  const isMutating = lubsMutating || salesMutating;
  const combinedError = lubError || salesError;
  const isManagerRole = role === "STATION_MANAGER" || role === "DEALER_OWNER" || role === "SUPER_ADMIN";

  const statusIconMap = {
    complete: <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />,
    pending: <CircleDot className="h-5 w-5 text-muted-foreground shrink-0" />,
    warning: <AlertCircle className="h-5 w-5 text-amber-500 shrink-0" />,
  };

  const renderStockCards = (mode: "opening" | "closing") => {
    if (catalog.length === 0) {
      return (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center space-y-2">
            <Droplets className="h-8 w-8 text-muted-foreground mx-auto opacity-60" />
            <p className="text-sm font-medium">No lubricants found in catalog</p>
            <p className="text-xs text-muted-foreground">
              Add lubricant products in the manager catalog to record shift stock.
            </p>
          </CardContent>
        </Card>
      );
    }

    return (
      <div className="space-y-6">
        {LUBRICANT_CATEGORIES.map((category) => {
          const products = groupedCatalog[category];
          if (!products || products.length === 0) return null;

          return (
            <div key={category} className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <Droplets className="h-4 w-4 text-primary" />
                  <h2 className="text-sm font-semibold tracking-normal text-foreground">
                    {category}
                  </h2>
                </div>
                <Badge variant="outline" className="text-xs font-mono">
                  {products.length} items
                </Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {products.map((product) => {
                  const lineKeys = getProductLineKeys(product);
                  const canAddMorePacks = lineKeys.length < product.packOptions.length;

                  return (
                    <Card key={product.id} className="border-border bg-card">
                      <CardHeader className="p-3.5 pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1">
                            <CardTitle className="text-xs sm:text-sm font-semibold text-foreground leading-snug">
                              {product.name}
                            </CardTitle>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <Badge variant="secondary" className="text-xs px-1.5 py-0 font-mono">
                                {product.gradeOrVariant}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                {product.vehicleApplication}
                              </span>
                            </div>
                          </div>

                          {canAddMorePacks && !isReadOnly && mode === "opening" && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleAddExtraPack(product)}
                              className="h-7 px-2 text-xs text-primary shrink-0"
                              title="Log an additional pack size / ml unit"
                            >
                              <Plus className="h-3 w-3 mr-1" />
                              Pack/ml
                            </Button>
                          )}
                        </div>
                      </CardHeader>

                      <CardContent className="p-3.5 pt-1 space-y-3">
                        {lineKeys.map((key, idx) => {
                          const packId = key.split("::")[1];
                          const pack =
                            product.packOptions.find((pk) => pk.id === packId) ||
                            product.packOptions[0];
                          const persisted = persistedByKey[key];
                          const line = effectiveLines[key] || {
                            key,
                            productId: product.id,
                            packOptionId: pack.id,
                            openingQty: "",
                            closingQty: "",
                            unitRate: String(pack.defaultRate),
                            notes: "",
                          };

                          const hasOpen =
                            line.openingQty !== "" && !Number.isNaN(parseFloat(line.openingQty));
                          const hasClose =
                            line.closingQty !== "" && !Number.isNaN(parseFloat(line.closingQty));
                          const openVal = hasOpen ? parseFloat(line.openingQty) : 0;
                          const closeVal = hasClose ? parseFloat(line.closingQty) : 0;

                          const isNegative = (hasOpen && openVal < 0) || (hasClose && closeVal < 0);
                          const isClosingGreater = hasClose && closeVal > openVal;
                          const hasError = isNegative || isClosingGreater;

                          const soldQty =
                            !hasError && hasOpen && hasClose ? Math.max(0, openVal - closeVal) : 0;
                          const rate = parseFloat(line.unitRate || String(pack.defaultRate)) || 0;
                          const lineAmount = soldQty * rate;
                          const lineBaseTotal = soldQty * pack.baseQuantity;
                          const lineLocked =
                            isReadOnly || persisted?.status === "Verified";

                          return (
                            <div
                              key={key}
                              className={cn(
                                "p-2.5 rounded-lg border bg-muted/20 space-y-2.5",
                                hasError && "border-destructive bg-destructive/5",
                                !hasError && soldQty > 0 && "border-primary/40 bg-primary/[0.03]",
                                persisted?.status === "Returned" &&
                                  !hasError &&
                                  "border-rose-300 bg-rose-50/40 dark:bg-rose-950/20"
                              )}
                            >
                              {/* Pack selector + status */}
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex-1 min-w-0">
                                  {idx === 0 ? (
                                    <Select
                                      value={pack.id}
                                      onValueChange={(val) =>
                                        handlePackChange(product, pack.id, val)
                                      }
                                      disabled={isMutating || lineLocked || mode === "closing"}
                                    >
                                      <SelectTrigger className="h-8 text-xs bg-background">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {product.packOptions.map((opt) => (
                                          <SelectItem key={opt.id} value={opt.id} className="text-xs">
                                            {opt.label} (₹{opt.defaultRate})
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  ) : (
                                    <div className="flex items-center justify-between">
                                      <Badge variant="outline" className="text-xs">
                                        {pack.label}
                                      </Badge>
                                      {!persisted && (
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon"
                                          className="h-6 w-6 text-muted-foreground hover:text-destructive"
                                          onClick={() =>
                                            setExtraPackKeys((prev) => ({
                                              ...prev,
                                              [product.id]: (prev[product.id] || []).filter(
                                                (id) => id !== pack.id
                                              ),
                                            }))
                                          }
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </Button>
                                      )}
                                    </div>
                                  )}
                                </div>

                                {persisted && <LubricantStatusBadge status={persisted.status} size="sm" />}
                              </div>

                              {persisted?.status === "Returned" && persisted.managerNotes && (
                                <div className="text-xs text-rose-700 dark:text-rose-300 bg-rose-100/60 dark:bg-rose-950/50 px-2 py-1 rounded flex items-center gap-1.5">
                                  <RotateCcw className="h-3 w-3 shrink-0" />
                                  <span>Manager note: {persisted.managerNotes}</span>
                                </div>
                              )}

                              {mode === "opening" ? (
                                /* Step 1: Opening Stock focus */
                                <div className="space-y-1.5">
                                  <Label className="text-xs text-muted-foreground">
                                    Opening Stock ({pack.unitLabel})
                                  </Label>
                                  <div className="flex items-center gap-1.5">
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="icon"
                                      className="h-8 w-8 shrink-0"
                                      disabled={isMutating || lineLocked}
                                      onClick={() => adjustQty(product, pack.id, "openingQty", -1)}
                                    >
                                      <Minus className="h-3 w-3" />
                                    </Button>
                                    <Input
                                      type="number"
                                      min="0"
                                      step={pack.unitKind === "ml" ? "10" : "1"}
                                      placeholder="0"
                                      value={line.openingQty}
                                      onChange={(e) =>
                                        updateLineField(product, pack.id, "openingQty", e.target.value)
                                      }
                                      disabled={isMutating || lineLocked}
                                      className="h-8 text-center font-mono text-xs"
                                    />
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="icon"
                                      className="h-8 w-8 shrink-0"
                                      disabled={isMutating || lineLocked}
                                      onClick={() => adjustQty(product, pack.id, "openingQty", 1)}
                                    >
                                      <Plus className="h-3 w-3" />
                                    </Button>
                                    <div className="text-right pl-2 shrink-0">
                                      <p className="text-xs text-muted-foreground">MRP Rate</p>
                                      <p className="text-xs font-mono font-semibold">₹{rate}</p>
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                /* Step 2: Closing Stock focus (Read-only Opening reference + Closing + Rate + Live Sold) */
                                <>
                                  <div className="grid grid-cols-2 gap-2.5">
                                    <div className="space-y-1">
                                      <Label className="text-xs text-muted-foreground">
                                        Opening ({pack.unitLabel})
                                      </Label>
                                      <div className="h-8 px-2.5 border rounded-md bg-muted/40 font-mono text-xs text-muted-foreground flex items-center justify-center">
                                        {hasOpen ? openVal : "N/A"}
                                      </div>
                                    </div>

                                    <div className="space-y-1">
                                      <Label className="text-xs text-muted-foreground">
                                        Closing ({pack.unitLabel})
                                      </Label>
                                      <div className="flex items-center gap-1">
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="icon"
                                          className="h-8 w-7 shrink-0"
                                          disabled={isMutating || lineLocked || !hasOpen}
                                          onClick={() => adjustQty(product, pack.id, "closingQty", -1)}
                                        >
                                          <Minus className="h-3 w-3" />
                                        </Button>
                                        <Input
                                          type="number"
                                          min="0"
                                          max={hasOpen ? openVal : undefined}
                                          step={pack.unitKind === "ml" ? "10" : "1"}
                                          placeholder="0"
                                          value={line.closingQty}
                                          onChange={(e) =>
                                            updateLineField(
                                              product,
                                              pack.id,
                                              "closingQty",
                                              e.target.value
                                            )
                                          }
                                          disabled={isMutating || lineLocked || !hasOpen}
                                          className={cn(
                                            "h-8 text-center font-mono text-xs px-1",
                                            hasError && "border-destructive text-destructive"
                                          )}
                                        />
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="icon"
                                          className="h-8 w-7 shrink-0"
                                          disabled={isMutating || lineLocked || !hasOpen || (hasOpen && closeVal >= openVal)}
                                          onClick={() => adjustQty(product, pack.id, "closingQty", 1)}
                                        >
                                          <Plus className="h-3 w-3" />
                                        </Button>
                                      </div>
                                    </div>
                                  </div>

                                  {isClosingGreater && (
                                    <div className="flex items-center gap-1.5 text-xs font-medium text-destructive bg-destructive/10 px-2 py-1 rounded">
                                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                      <span>
                                        Closing ({closeVal}) cannot exceed Opening ({openVal}).
                                      </span>
                                    </div>
                                  )}
                                  {isNegative && (
                                    <div className="flex items-center gap-1.5 text-xs font-medium text-destructive bg-destructive/10 px-2 py-1 rounded">
                                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                      <span>Opening and Closing counts cannot be negative.</span>
                                    </div>
                                  )}

                                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/60 text-xs">
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-xs text-muted-foreground">Rate ₹:</span>
                                      <Input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={line.unitRate}
                                        onChange={(e) =>
                                          updateLineField(product, pack.id, "unitRate", e.target.value)
                                        }
                                        disabled={isMutating || lineLocked || !hasOpen}
                                        className="h-7 w-20 font-mono text-xs px-1.5 bg-background"
                                      />
                                    </div>

                                    <div className="text-right">
                                      {hasError ? (
                                        <span className="text-xs font-semibold text-destructive">
                                          Fix reading
                                        </span>
                                      ) : hasOpen && !hasClose ? (
                                        <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">
                                          Enter Closing
                                        </span>
                                      ) : soldQty > 0 ? (
                                        <>
                                          <span className="font-mono font-semibold text-foreground block">
                                            {formatCurrency(lineAmount)}
                                          </span>
                                          <span className="text-xs font-mono text-muted-foreground">
                                            Sold:{" "}
                                            {pack.unitKind === "ml"
                                              ? formatLubricantBaseQty(lineBaseTotal, "ml")
                                              : `${soldQty} ${pack.unitLabel} • ${formatLubricantBaseQty(
                                                  lineBaseTotal,
                                                  pack.baseUnit
                                                )}`}
                                          </span>
                                        </>
                                      ) : (
                                        <span className="text-xs text-muted-foreground">
                                          Sold: 0 (Open − Close)
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </>
                              )}
                            </div>
                          );
                        })}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const saleDatePicker = (
    <div className="flex items-center gap-2">
      <Label htmlFor="lub-sale-date" className="text-xs text-muted-foreground whitespace-nowrap">
        Sale Date:
      </Label>
      <Input
        id="lub-sale-date"
        type="date"
        value={saleDate}
        onChange={(e) => {
          setSaleDateOverride(e.target.value || null);
          setDraftLines({});
          setActivePackByProduct({});
          setExtraPackKeys({});
          setSubmittedToManager(false);
          setActionMessage(null);
        }}
        className="h-8 w-36 text-xs font-mono"
      />
    </div>
  );

  return (
    <div className={cn("space-y-6 select-none", embedded ? "pb-24" : "max-w-5xl mx-auto pb-28")}>
      {/* Header */}
      {!embedded ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Button variant="ghost" size="icon" asChild className="h-8 w-8 shrink-0">
              <Link href={ROUTES.ATTENDANT.SHIFTS}>
                <ChevronLeft className="h-4 w-4" />
              </Link>
            </Button>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
                  Lubricants Shift Work
                </h1>
                <Badge variant="outline" className="font-mono text-xs">
                  {shiftsLoading && !currentShift ? <InlineSkeleton /> : shiftCode}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                4-step workflow: Opening Stock → Closing Stock → Payment Handover → Submit to Manager
              </p>
            </div>
          </div>

          {saleDatePicker}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="text-xs text-muted-foreground">
            Opening Stock → Closing Stock → Payment Handover → Submit
          </p>
          {saleDatePicker}
        </div>
      )}

      {/* Shift Switcher (Active + Finalized) */}
      {shiftsLoading && !currentShift ? (
        <Skeleton className="h-10 w-full" />
      ) : (
        <AttendantShiftHistorySelector
          activeShift={activeShift}
          historicalShifts={historicalShifts}
          selectedShiftId={selectedShiftId}
          onSelectShift={handleSelectShift}
          isHistorical={isReadOnly}
        />
      )}

      {isFuelSubmittedOpenForLubs && !isShiftAlreadySubmitted && (
        <Alert className="border-sky-200 bg-sky-50/70 text-sky-950 dark:border-sky-800 dark:bg-sky-950/30 dark:text-sky-100 py-2.5">
          <Droplets className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          <AlertTitle className="text-xs font-semibold">
            Fuel Shift Submitted — Lubricants Pending
          </AlertTitle>
          <AlertDescription className="text-xs text-sky-800 dark:text-sky-200/90 mt-0.5">
            Fuel meters for {currentShift?.name} ({shiftCode}) are submitted. You can still record Opening/Closing Lubricant stock, log collections, and submit Lubricants for this shift before Manager verification.
          </AlertDescription>
        </Alert>
      )}

      {(isLoading && !entries.length) || (shiftsLoading && !currentShift) ? <SectionSkeleton form rows={4} /> : (
      <>
      {/* 4-Step Wizard Tabs */}
      <div className="flex rounded-lg border border-border overflow-hidden">
        {STEPS.map((s, i) => {
          const done =
            (s === "Opening" && isLubOpeningSaved) ||
            (s === "Closing" && isLubClosingSubmitted) ||
            (s === "Payment" && isPaymentSubmitted) ||
            (s === "Submit" && isShiftAlreadySubmitted);
          return (
            <button
              key={s}
              type="button"
              onClick={() => {
                setActionMessage(null);
                setStep(s);
              }}
              className={cn(
                "flex-1 py-2.5 text-xs font-medium transition-colors flex items-center justify-center gap-1.5",
                step === s
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted/40 text-muted-foreground hover:bg-muted",
                i > 0 && "border-l border-border"
              )}
            >
              {done && <CheckCircle2 className="h-3.5 w-3.5" />}
              <span>
                {i + 1}. {s}
              </span>
            </button>
          );
        })}
      </div>

      {/* Feedback Alerts */}
      {(combinedError || actionMessage) && (
        <Alert
          variant={actionMessage?.type === "error" || combinedError ? "destructive" : "default"}
          className={cn(
            actionMessage?.type === "submitted" &&
              "bg-emerald-50 text-emerald-950 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-100 dark:border-emerald-800",
            actionMessage?.type === "success" &&
              "bg-sky-50 text-sky-950 border-sky-200 dark:bg-sky-950/30 dark:text-sky-100 dark:border-sky-800"
          )}
        >
          {actionMessage?.type === "error" || combinedError ? (
            <AlertCircle className="h-4 w-4" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          )}
          <AlertTitle>{actionMessage?.title || "Error"}</AlertTitle>
          <AlertDescription className="mt-1">
            {actionMessage?.description || combinedError}
          </AlertDescription>
        </Alert>
      )}

      {/* ── STEP 1: OPENING STOCK ── */}
      {step === "Opening" && (
        <div className="space-y-4">
          {renderStockCards("opening")}

          {!isReadOnly && (
            <div className="fixed bottom-0 left-0 right-0 p-3 sm:p-4 bg-card border-t shadow-[0_-4px_12px_rgba(0,0,0,0.06)] z-20 md:left-64">
              <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">{liveTotals.activeLines}</span> pack line(s) with opening count
                </div>
                <div className="flex items-center gap-2.5 w-full sm:w-auto">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1 sm:flex-initial text-xs gap-1.5"
                    onClick={() => handleSaveOpeningStep(false)}
                    disabled={isMutating || liveTotals.editableLines === 0 || liveTotals.invalidCount > 0}
                  >
                    {isMutating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                    <span>Save Draft</span>
                  </Button>
                  <Button
                    type="button"
                    className="flex-1 sm:flex-initial text-xs gap-1.5"
                    onClick={() => handleSaveOpeningStep(true)}
                    disabled={isMutating || liveTotals.editableLines === 0 || liveTotals.invalidCount > 0}
                  >
                    {isMutating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowRight className="h-3.5 w-3.5" />}
                    <span>Submit &amp; Next: Closing</span>
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── STEP 2: CLOSING STOCK & SALES ── */}
      {step === "Closing" && (
        <div className="space-y-4">
          {renderStockCards("closing")}

          {shiftEntries.length > 0 && (
            <Card className="border-border bg-card">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-sm font-semibold">
                  Recorded Lubricant Readings ({shiftCode} • {saleDate})
                </CardTitle>
                <CardDescription className="text-xs">
                  Shift lubricant stock counts and calculated sales submitted with this shift.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 pt-1">
                <div className="divide-y divide-border/60">
                  {shiftEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-foreground">{entry.productName}</span>
                          <Badge variant="outline" className="text-xs">
                            {entry.packLabel}
                          </Badge>
                          <LubricantStatusBadge status={entry.status} size="sm" />
                        </div>
                        <p className="text-xs text-muted-foreground font-mono mt-0.5">
                          Opening: {entry.openingQty} • Closing: {entry.closingQty} • Sold:{" "}
                          {formatLubricantEntryQty(entry)}
                        </p>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end gap-3">
                        <span className="font-mono text-xs font-semibold text-foreground">
                          {formatCurrency(entry.totalAmount)}
                        </span>
                        {entry.status === "Draft" && !isReadOnly && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                            onClick={() => deleteEntry(entry.id)}
                            disabled={isMutating}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {!isReadOnly && (
            <div className="fixed bottom-0 left-0 right-0 p-3 sm:p-4 bg-card border-t shadow-[0_-4px_12px_rgba(0,0,0,0.06)] z-20 md:left-64">
              <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs w-full sm:w-auto justify-between sm:justify-start">
                  <div>
                    <span className="text-muted-foreground">Lub Sales (Open − Close): </span>
                    <span className="font-mono font-semibold text-foreground">
                      {formatCurrency(liveTotals.totalRevenue)}
                    </span>
                  </div>
                  <Badge
                    variant={liveTotals.invalidCount > 0 ? "destructive" : "outline"}
                    className="font-mono text-xs"
                  >
                    {liveTotals.invalidCount > 0
                      ? `${liveTotals.invalidCount} invalid`
                      : `${liveTotals.editableLines} ready`}
                  </Badge>
                </div>

                <div className="flex items-center gap-2.5 w-full sm:w-auto">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1 sm:flex-initial text-xs gap-1.5"
                    onClick={() => handleSaveClosingStep(false)}
                    disabled={isMutating || liveTotals.editableLines === 0 || liveTotals.invalidCount > 0}
                  >
                    {isMutating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                    <span>Save Draft</span>
                  </Button>

                  <Button
                    type="button"
                    className="flex-1 sm:flex-initial text-xs gap-1.5"
                    onClick={() => handleSaveClosingStep(true)}
                    disabled={isMutating || liveTotals.editableLines === 0 || liveTotals.invalidCount > 0}
                  >
                    {isMutating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                    <span>Submit &amp; Next: Payment</span>
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── STEP 3: COMBINED PAYMENT COLLECTION ── */}
      {step === "Payment" && (
        <div className="space-y-4 max-w-2xl">
          {isPaymentSubmitted && (
            <Alert className="bg-blue-50 text-blue-900 border-blue-200 dark:bg-blue-950/30 dark:text-blue-100">
              <CheckCircle2 className="h-4 w-4 text-blue-600" />
              <AlertTitle>Payment Submitted</AlertTitle>
              <AlertDescription>
                Combined Fuel + Lubricant collections have been submitted for Manager reconciliation.
              </AlertDescription>
            </Alert>
          )}

          <Card className="border-border shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Lubricant Expected Collection</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-1 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Lubricant Sales Expected (Open − Close)</span>
                <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                  {expectedShift !== shiftId ? <InlineSkeleton className="w-20" /> : formatCurrency(lubExpected)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Collected Entered</span>
                <span className="font-mono font-semibold">{formatCurrency(totalCashEntered)}</span>
              </div>
              {expectedShift !== shiftId ? <Skeleton className="h-4 w-full" /> : lubExpected > 0 && (
                <div
                  className={cn(
                    "flex justify-between border-t pt-2 font-semibold",
                    Math.abs(variance) > 0.01
                      ? variance < 0
                        ? "text-rose-600"
                        : "text-amber-600"
                      : "text-emerald-600"
                  )}
                >
                  <span>Variance (Collected − Expected)</span>
                  <span className="font-mono">
                    {variance >= 0 ? "+" : ""}
                    {formatCurrency(variance)}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm">
            <CardContent className="p-4 space-y-4">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <IndianRupee className="h-4 w-4 text-primary" />
                Payment Breakdown (Lubricants Only — INR)
              </h3>
              {PAYMENT_METHODS.map((pm) => {
                const valueMap = { cash, upi, card, other };
                const setterMap = {
                  cash: setCashDraft,
                  upi: setUpiDraft,
                  card: setCardDraft,
                  other: setOtherDraft,
                };
                const Icon = pm.icon;
                const disabled = isReadOnly || isPaymentLocked || isMutating;
                return (
                  <div key={pm.key} className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <Icon className={`h-3.5 w-3.5 ${pm.color}`} />
                      {pm.label}
                    </Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={valueMap[pm.key]}
                      onChange={(e) => setterMap[pm.key](e.target.value)}
                      disabled={disabled}
                      className="h-9 font-mono text-sm font-semibold"
                    />
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {!isReadOnly && !isPaymentLocked && (
            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => handleSavePaymentStep(false)}
                disabled={isMutating}
              >
                {isMutating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Save Draft
              </Button>
              <Button
                type="button"
                className="flex-1"
                onClick={() => handleSavePaymentStep(true)}
                disabled={isMutating || totalCashEntered <= 0}
              >
                {isMutating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ArrowRight className="mr-2 h-4 w-4" />}
                {isPaymentSubmitted ? "Update & Resubmit" : "Submit & Next: Finalize"}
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
            <Button type="button" className="w-full" onClick={() => setStep("Submit")}>
              Next: Submit to Manager →
            </Button>
          )}
        </div>
      )}

      {/* ── STEP 4: SUBMIT TO MANAGER ── */}
      {step === "Submit" && (
        <div className="space-y-4 max-w-2xl">
          {isShiftAlreadySubmitted && (
            <Alert className="bg-blue-50 text-blue-900 border-blue-200 dark:bg-blue-950/30 dark:text-blue-100">
              <CheckCircle2 className="h-4 w-4 text-blue-600" />
              <AlertTitle>
                {currentShift?.status === "Verified"
                  ? "Shift Verified"
                  : currentShift?.status === "Closed"
                  ? "Shift Closed"
                  : "Submitted to Station Manager"}
              </AlertTitle>
              <AlertDescription>
                {currentShift?.status === "Verified"
                  ? "This shift and its lubricant sales have been verified by the Station Manager."
                  : currentShift?.status === "Closed"
                  ? "This shift is closed."
                  : "Lubricants, fuel sales, and payment collections are submitted and waiting in the Manager Dashboard & Verification queue."}
              </AlertDescription>
            </Alert>
          )}

          <Card className="border-border shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4 text-primary" />
                Submission Readiness (Lubricants + Shift Handover)
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 space-y-2">
              {checklistItems.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-3 rounded-lg border p-3 bg-card"
                >
                  {statusIconMap[item.status]}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.detail}</p>
                  </div>
                  {item.href && (
                    <Button variant="ghost" size="sm" asChild className="h-7 text-xs">
                      <Link href={item.href}>Open →</Link>
                    </Button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          {!isShiftAlreadySubmitted && !isReadOnly && currentShift && (
            <Button
              type="button"
              className="w-full"
              size="lg"
              onClick={() => setConfirmOpen(true)}
              disabled={isMutating || shiftEntries.length === 0}
            >
              {isMutating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
              Submit Lubricant Sales to Manager
            </Button>
          )}

          {/* Cross-navigation to My Sales & Manager Dashboard */}
          <div className="flex flex-wrap gap-2.5 pt-2">
            <Button variant="outline" asChild className="text-xs">
              <Link href={ROUTES.ATTENDANT.SALES}>View Cash &amp; Collections →</Link>
            </Button>
            {isManagerRole && (
              <>
                <Button variant="default" asChild className="text-xs gap-1.5">
                  <Link href={ROUTES.MANAGER.DASHBOARD}>
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Manager Dashboard →
                  </Link>
                </Button>
                <Button variant="secondary" asChild className="text-xs">
                  <Link href={ROUTES.MANAGER.VERIFICATION}>Manager Verification Queue →</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      )}

      </>
      )}

      {/* Confirmation Dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit Lubricant Sales to Manager</DialogTitle>
            <DialogDescription>
              Total Lubricant Sales: {formatCurrency(lubExpected)}. Submitting forwards your lubricant sales and collections to the Station Manager.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)} disabled={isMutating}>
              Cancel
            </Button>
            <Button onClick={handleFinalLubricantSubmit} disabled={isMutating}>
              {isMutating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirm &amp; Submit Lubricants
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
