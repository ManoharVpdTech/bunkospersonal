"use client";

import * as React from "react";
import Link from "next/link";
import {
  Droplets,
  CheckCircle2,
  Gauge,
  ChevronRight,
  Package,
  Clock,
  CheckCheck,
  Plus,
  Pencil,
  Trash2,
  AlertCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { LubricantCatalogInput, LubricantProduct } from "@/types/lubricants";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLubricants } from "../hooks/useLubricants";
import {
  formatLubricantBaseQty,
  groupLubricantEntriesByShift,
} from "../services/lubricantService";
import { LubricantStatusBadge } from "./LubricantStatusBadge";
import { LubricantCatalogFormDialog } from "./LubricantCatalogFormDialog";
import { LubricantShiftDetailDialog } from "./LubricantShiftDetailDialog";
import { useAuth } from "@/lib/auth/AuthContext";
import { getTodayDateString } from "@/mocks/lubricants/lubricantMockData";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ROUTES } from "@/lib/constants/routes";
import { formatCurrency } from "@/lib/utils";

interface ManagerLubricantsSummaryWidgetProps {
  stationId: string;
  refreshTrigger?: number;
}

export function ManagerLubricantsSummaryWidget({
  stationId,
  refreshTrigger,
}: ManagerLubricantsSummaryWidgetProps) {
  const { user } = useAuth();
  const managerName = user?.fullName || "Station Manager";

  const {
    catalog,
    suggestions,
    entries,
    summary,
    isLoading,
    isMutating,
    error,
    refetch,
    addCatalogProduct,
    updateCatalogProduct,
    deleteCatalogProduct,
    verifyEntry,
    returnEntry,
    verifyAllSubmitted,
  } = useLubricants({ stationId: stationId || "stn-01" });

  React.useEffect(() => {
    if (refreshTrigger && refreshTrigger > 0) {
      refetch();
    }
  }, [refreshTrigger, refetch]);

  const [dateScope, setDateScope] = React.useState<"today" | "all">("today");
  const [catalogDialogOpen, setCatalogDialogOpen] = React.useState(false);
  const [editingProduct, setEditingProduct] = React.useState<LubricantProduct | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<LubricantProduct | null>(null);
  const [selectedGroupKey, setSelectedGroupKey] = React.useState<string | null>(null);

  const todayStr = React.useMemo(() => getTodayDateString(), []);
  const todayEntries = React.useMemo(
    () => entries.filter((e) => e.saleDate === todayStr),
    [entries, todayStr]
  );
  const effectiveScope =
    dateScope === "today" && todayEntries.length === 0 && entries.length > 0 ? "all" : dateScope;
  const scopedEntries = effectiveScope === "today" ? todayEntries : entries;

  const liveStats = React.useMemo(() => {
    if (scopedEntries.length === 0 && summary && effectiveScope === "all") {
      return {
        totalRevenue: summary.totalRevenue,
        totalOpeningQty: summary.totalOpeningQty,
        totalClosingQty: summary.totalClosingQty,
        totalSoldQty: summary.totalSoldQty,
        totalLiquidMl: summary.totalLiquidMl,
        totalGreaseGrams: summary.totalGreaseGrams,
        totalPacketsSold: summary.totalPacketsSold,
        pendingVerificationCount: summary.pendingVerificationCount,
        verifiedCount: summary.verifiedCount,
      };
    }

    let totalRevenue = 0;
    let totalOpeningQty = 0;
    let totalClosingQty = 0;
    let totalSoldQty = 0;
    let totalLiquidMl = 0;
    let totalGreaseGrams = 0;
    let totalPacketsSold = 0;
    let pendingVerificationCount = 0;
    let verifiedCount = 0;

    for (const e of scopedEntries) {
      totalRevenue += e.totalAmount;
      totalOpeningQty += e.openingQty;
      totalClosingQty += e.closingQty;
      totalSoldQty += e.soldQty;
      if (e.baseUnit === "ml") totalLiquidMl += e.totalBaseQuantity;
      else totalGreaseGrams += e.totalBaseQuantity;
      if (e.unitKind === "packets") totalPacketsSold += e.soldQty;
      if (e.status === "Submitted") pendingVerificationCount += 1;
      else if (e.status === "Verified") verifiedCount += 1;
    }

    return {
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalOpeningQty,
      totalClosingQty,
      totalSoldQty,
      totalLiquidMl,
      totalGreaseGrams,
      totalPacketsSold,
      pendingVerificationCount,
      verifiedCount,
    };
  }, [scopedEntries, summary, effectiveScope]);

  const handleConfirmDeleteProduct = async () => {
    if (!deleteTarget) return;
    await deleteCatalogProduct(deleteTarget.id);
    setDeleteTarget(null);
  };

  const handleSaveCatalogProduct = async (
    input: LubricantCatalogInput,
    editingId?: string
  ) => {
    if (editingId) {
      await updateCatalogProduct(editingId, input);
    } else {
      await addCatalogProduct(input);
    }
  };

  const shiftGroups = React.useMemo(
    () => groupLubricantEntriesByShift(scopedEntries).slice(0, 8),
    [scopedEntries]
  );
  const selectedGroup = React.useMemo(
    () => shiftGroups.find((g) => g.key === selectedGroupKey) || null,
    [shiftGroups, selectedGroupKey]
  );
  const pendingCount = liveStats.pendingVerificationCount;

  return (
    <Card className="border-border bg-card">
      <CardHeader className="p-4 pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Droplets className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <CardTitle className="text-sm font-semibold text-foreground">
                  Lubricants &amp; Additives
                </CardTitle>
                {pendingCount > 0 ? (
                  <Badge variant="warning" size="sm" className="text-xs">
                    <Clock className="h-3 w-3 mr-1" />
                    {pendingCount} Pending Review
                  </Badge>
                ) : (
                  <Badge variant="success" size="sm" className="text-xs">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    All Verified
                  </Badge>
                )}
              </div>
              <CardDescription className="text-xs text-muted-foreground">
                Station lubricant stock readings &amp; Product catalog ({catalog.length} items).
              </CardDescription>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex rounded-md border border-border overflow-hidden text-xs">
              <button
                type="button"
                onClick={() => setDateScope("today")}
                className={`px-2.5 py-1 transition-colors ${
                  effectiveScope === "today"
                    ? "bg-primary text-primary-foreground font-medium"
                    : "bg-background text-muted-foreground hover:bg-muted"
                }`}
              >
                Today ({todayEntries.length})
              </button>
              <button
                type="button"
                onClick={() => setDateScope("all")}
                className={`px-2.5 py-1 border-l border-border transition-colors ${
                  effectiveScope === "all"
                    ? "bg-primary text-primary-foreground font-medium"
                    : "bg-background text-muted-foreground hover:bg-muted"
                }`}
              >
                All ({entries.length})
              </button>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs gap-1.5"
              onClick={() => {
                setEditingProduct(null);
                setCatalogDialogOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Lubricant</span>
            </Button>
            {pendingCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs gap-1.5"
                disabled={isMutating}
                onClick={() => verifyAllSubmitted(stationId || "stn-01", managerName)}
              >
                <CheckCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span>Verify All ({pendingCount})</span>
              </Button>
            )}
            <Button variant="ghost" size="sm" asChild className="h-8 text-xs gap-1">
              <Link href={ROUTES.MANAGER.LUBRICANTS}>
                <span>Full Lubricants Ledger</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 pt-0 space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-xs">{error}</AlertDescription>
          </Alert>
        )}

        {isLoading && entries.length === 0 ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-20 bg-muted/40 animate-pulse rounded-lg" />
              ))}
            </div>
            <div className="h-28 bg-muted/30 animate-pulse rounded-lg" />
          </div>
        ) : (
          <>
            {/* Live KPI Strip (computed directly from real DB entries) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-lg border border-border bg-muted/20 p-3">
                <span className="text-xs tracking-normal text-muted-foreground block">
                  {effectiveScope === "today" ? "Today's Lub Revenue" : "Total Lub Revenue"}
                </span>
                <span className="text-base font-semibold font-mono text-foreground">
                  {formatCurrency(liveStats.totalRevenue)}
                </span>
                <span className="text-xs text-muted-foreground block mt-0.5">
                  {liveStats.verifiedCount} verified • {liveStats.pendingVerificationCount} pending
                </span>
              </div>
              <div className="rounded-lg border border-border bg-muted/20 p-3">
                <span className="text-xs tracking-normal text-muted-foreground flex items-center gap-1">
                  <Gauge className="h-3 w-3 text-primary" />
                  Opening / Closing
                </span>
                <span className="text-base font-semibold font-mono text-foreground">
                  {liveStats.totalOpeningQty}{" "}
                  <span className="text-xs font-normal text-muted-foreground">/</span>{" "}
                  {liveStats.totalClosingQty}
                </span>
                <span className="text-xs text-muted-foreground block mt-0.5">
                  Across {shiftGroups.length} shift group(s)
                </span>
              </div>
              <div className="rounded-lg border border-border bg-muted/20 p-3">
                <span className="text-xs tracking-normal text-muted-foreground block">
                  Units Sold (Open − Close)
                </span>
                <span className="text-base font-semibold font-mono text-foreground">
                  {liveStats.totalSoldQty}
                </span>
                <span className="text-xs text-muted-foreground block mt-0.5">
                  {scopedEntries.length} product line(s)
                </span>
              </div>
              <div className="rounded-lg border border-border bg-muted/20 p-3">
                <span className="text-xs tracking-normal text-muted-foreground flex items-center gap-1">
                  <Package className="h-3 w-3 text-primary" />
                  Volume / Packets
                </span>
                <span className="text-sm font-semibold font-mono text-foreground block">
                  {formatLubricantBaseQty(liveStats.totalLiquidMl, "ml")}
                </span>
                <span className="text-xs text-muted-foreground font-mono">
                  {liveStats.totalPacketsSold} Packets •{" "}
                  {formatLubricantBaseQty(liveStats.totalGreaseGrams, "g")} Grease
                </span>
              </div>
            </div>

            {/* Bunk Lubricant Catalog Quick List with Edit */}
            <div className="rounded-lg border border-border bg-muted/15 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-normal text-muted-foreground">
                  Product catalog ({catalog.length})
                </span>
                <Link
                  href={ROUTES.MANAGER.LUBRICANTS}
                  className="text-xs text-primary hover:underline font-medium"
                >
                  Manage Catalog →
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {catalog.map((item) => {
                  const defPack =
                    item.packOptions.find((p) => p.id === item.defaultPackId) ||
                    item.packOptions[0];
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-md border border-border bg-card px-2.5 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">
                          {item.name}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {item.category} • {defPack?.label} • ₹{defPack?.defaultRate}
                        </p>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-foreground"
                          title={`Edit ${item.name}`}
                          onClick={() => {
                            setEditingProduct(item);
                            setCatalogDialogOpen(true);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          title={`Delete ${item.name}`}
                          onClick={() => setDeleteTarget(item)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Shift-wise & Attendant-wise Lubricant Submissions (Click to View Details & Verify) */}
            {shiftGroups.length === 0 ? (
              <div className="text-center py-6 border border-dashed rounded-lg text-xs text-muted-foreground">
                No lubricant readings recorded yet for this station.
              </div>
            ) : (
              <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Shift &amp; Date</TableHead>
                  <TableHead>Attendant</TableHead>
                  <TableHead className="text-center">Items / Sold</TableHead>
                  <TableHead className="text-right">Total Sales</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shiftGroups.map((group) => (
                  <TableRow
                    key={group.key}
                    onClick={() => setSelectedGroupKey(group.key)}
                    className="cursor-pointer hover:bg-muted/40 transition-colors"
                  >
                    <TableCell className="text-xs">
                      <p className="font-semibold font-mono text-foreground">{group.shiftCode}</p>
                      <p className="text-xs text-muted-foreground font-mono">
                        {group.saleDate}
                      </p>
                    </TableCell>
                    <TableCell className="text-xs font-medium text-foreground">
                      {group.attendantName}
                    </TableCell>
                    <TableCell className="text-center font-mono text-xs">
                      <span className="font-semibold text-foreground">{group.totalItems} SKUs</span>
                      <span className="text-muted-foreground block text-xs">
                        {group.totalSoldQty} units sold
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold">
                      {formatCurrency(group.totalRevenue)}
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex flex-col items-center gap-0.5">
                        <LubricantStatusBadge status={group.overallStatus} size="sm" />
                        {group.submittedCount > 0 && (
                          <span className="text-xs text-amber-600 font-medium">
                            {group.submittedCount} pending
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant={group.submittedCount > 0 ? "outline" : "ghost"}
                        size="sm"
                        className="h-7 text-xs px-2.5 gap-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedGroupKey(group.key);
                        }}
                      >
                        <span>{group.submittedCount > 0 ? "Review & Verify" : "View Details"}</span>
                        <ChevronRight className="h-3 w-3" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
            )}
          </>
        )}
      </CardContent>

      <LubricantShiftDetailDialog
        group={selectedGroup}
        open={!!selectedGroup}
        onOpenChange={(isOpen) => !isOpen && setSelectedGroupKey(null)}
        managerName={managerName}
        isMutating={isMutating}
        onVerifyEntry={async (id, verifiedBy) => {
          await verifyEntry(id, verifiedBy);
        }}
        onReturnEntry={async (id, reason) => {
          await returnEntry(id, reason);
        }}
      />

      <LubricantCatalogFormDialog
        open={catalogDialogOpen}
        onOpenChange={setCatalogDialogOpen}
        editingProduct={editingProduct}
        catalog={catalog}
        suggestions={suggestions}
        isMutating={isMutating}
        onSave={handleSaveCatalogProduct}
      />

      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Lubricant from Catalog</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove <strong>{deleteTarget?.name}</strong> from the Bunk Lubricant Catalog?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmDeleteProduct}
              disabled={isMutating}
            >
              Delete Lubricant
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
