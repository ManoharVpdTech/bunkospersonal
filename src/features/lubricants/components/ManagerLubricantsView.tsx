"use client";

import { InlineSkeleton, ListSkeleton, MetricsSkeleton, TableSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import {
  Droplets,
  Search,
  RefreshCw,
  Gauge,
  Package,
  IndianRupee,
  Clock,
  CheckCheck,
  Plus,
  Pencil,
  Trash2,
  ChevronRight,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { LUBRICANT_CATEGORIES } from "@/mocks/lubricants/lubricantMockData";
import {
  LubricantCatalogInput,
  LubricantCategory,
  LubricantProduct,
  LubricantSaleStatus,
} from "@/types/lubricants";
import { useLubricants } from "../hooks/useLubricants";
import {
  formatLubricantBaseQty,
  groupLubricantEntriesByShift,
} from "../services/lubricantService";
import { LubricantStatusBadge } from "./LubricantStatusBadge";
import { LubricantCatalogFormDialog } from "./LubricantCatalogFormDialog";
import { LubricantShiftDetailDialog } from "./LubricantShiftDetailDialog";
import { useShell } from "@/components/layout/ShellContext";
import { useAuth } from "@/lib/auth/AuthContext";
import { formatCurrency } from "@/lib/utils";

export function ManagerLubricantsView() {
  const { currentStation, isStationLoading } = useShell();
  const { user } = useAuth();
  const stationId = currentStation?.id || user?.stationId || "stn-01";
  const managerName = user?.fullName || "Rajesh Kumar";

  const {
    catalog,
    suggestions,
    entries,
    summary,
    filter,
    setFilter,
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
  } = useLubricants({ stationId });

  React.useEffect(() => {
    setFilter((prev) => ({ ...prev, stationId }));
  }, [stationId, setFilter]);

  const [activeTab, setActiveTab] = React.useState<"submissions" | "catalog">("submissions");
  const [selectedGroupKey, setSelectedGroupKey] = React.useState<string | null>(null);
  const [catalogSearch, setCatalogSearch] = React.useState("");
  const [catalogCategory, setCatalogCategory] = React.useState<LubricantCategory | "ALL">("ALL");
  const [catalogDialogOpen, setCatalogDialogOpen] = React.useState(false);
  const [editingProduct, setEditingProduct] = React.useState<LubricantProduct | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<LubricantProduct | null>(null);

  const handleConfirmDeleteProduct = async () => {
    if (!deleteTarget) return;
    await deleteCatalogProduct(deleteTarget.id);
    setDeleteTarget(null);
  };

  const handleOpenAddLubricant = () => {
    setEditingProduct(null);
    setCatalogDialogOpen(true);
  };

  const handleOpenEditLubricant = (product: LubricantProduct) => {
    setEditingProduct(product);
    setCatalogDialogOpen(true);
  };

  const handleSaveCatalogProduct = async (
    input: LubricantCatalogInput,
    editingId?: string
  ) => {
    if (editingId) {
      await updateCatalogProduct(editingId, input);
    } else {
      await addCatalogProduct(input);
      setActiveTab("catalog");
    }
  };

  const shiftGroups = React.useMemo(
    () => groupLubricantEntriesByShift(entries),
    [entries]
  );
  const selectedGroup = React.useMemo(
    () => shiftGroups.find((g) => g.key === selectedGroupKey) || null,
    [shiftGroups, selectedGroupKey]
  );

  const filteredCatalog = React.useMemo(() => {
    return catalog.filter((item) => {
      if (catalogCategory !== "ALL" && item.category !== catalogCategory) return false;
      if (catalogSearch.trim()) {
        const q = catalogSearch.toLowerCase().trim();
        return (
          item.name.toLowerCase().includes(q) ||
          item.subCategory.toLowerCase().includes(q) ||
          item.gradeOrVariant.toLowerCase().includes(q) ||
          item.vehicleApplication.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [catalog, catalogCategory, catalogSearch]);

  const pendingCount = summary?.pendingVerificationCount ?? 0;

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8 max-w-7xl mx-auto w-full select-none">
      <PageHeader
        title="Lubricants and additives"
        description="Monitor attendant opening &amp; closing lubricant stock readings, verify shift sales (ml, packets, bottles, cans, jars &amp; buckets), and inspect station lubricant SKUs."
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isLoading}
              className="h-9"
            >
              <RefreshCw className={`h-4 w-4 mr-1.5 ${isLoading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleOpenAddLubricant}
              className="h-9 gap-1.5"
            >
              <Plus className="h-4 w-4" />
              Add Lubricant
            </Button>
            {pendingCount > 0 && (
              <Button
                size="sm"
                onClick={() => verifyAllSubmitted(stationId, managerName)}
                disabled={isMutating}
                className="h-9 gap-1.5"
              >
                <CheckCheck className="h-4 w-4" />
                Verify All Submitted ({pendingCount})
              </Button>
            )}
          </div>
        }
      />

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Top KPI Grid */}
      {isStationLoading || (isLoading && !summary) ? (<><MetricsSkeleton grid="grid-cols-2 lg:grid-cols-4 gap-4" /><MetricsSkeleton count={5} grid="gap-3 sm:grid-cols-2 lg:grid-cols-5" /></>) : <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-border bg-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Total Lubricant Revenue</span>
              <IndianRupee className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-semibold font-mono mt-1">
              {formatCurrency(summary?.totalRevenue ?? 0)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Across {summary?.totalEntries ?? 0} recorded line(s)
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Opening vs Closing Stock</span>
              <Gauge className="h-4 w-4 text-primary" />
            </div>
            <p className="text-lg font-semibold font-mono mt-1">
              {summary?.totalOpeningQty ?? 0}{" "}
              <span className="text-xs font-normal text-muted-foreground">/</span>{" "}
              {summary?.totalClosingQty ?? 0}
            </p>
            <p className="text-xs text-muted-foreground mt-1 font-mono">
              Sold (Open − Close): {summary?.totalSoldQty ?? 0} unit(s)
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Volume, Packets &amp; Grease</span>
              <Package className="h-4 w-4 text-primary" />
            </div>
            <p className="text-2xl font-semibold font-mono mt-1">
              {formatLubricantBaseQty(summary?.totalLiquidMl ?? 0, "ml")}
            </p>
            <p className="text-xs text-muted-foreground mt-1 font-mono">
              {summary?.totalPacketsSold ?? 0} Packets •{" "}
              {formatLubricantBaseQty(summary?.totalGreaseGrams ?? 0, "g")} Grease
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Verification Queue</span>
              <Clock className="h-4 w-4 text-amber-600" />
            </div>
            <p className="text-2xl font-semibold font-mono mt-1">{pendingCount}</p>
            <p className="text-xs text-muted-foreground mt-1">
              {summary?.verifiedCount ?? 0} Verified • {summary?.returnedCount ?? 0} Returned
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Category Breakdown Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {LUBRICANT_CATEGORIES.map((cat) => {
          const catStats = summary?.categoryTotals[cat] || { units: 0, revenue: 0 };
          return (
            <Card key={cat} className="border-border bg-card">
              <CardContent className="p-3.5">
                <p className="text-xs font-semibold text-foreground truncate" title={cat}>
                  {cat}
                </p>
                <p className="text-base font-semibold font-mono mt-1">
                  {formatCurrency(catStats.revenue)}
                </p>
                <p className="text-xs text-muted-foreground font-mono">
                  {catStats.units} unit(s) sold
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Tabs */}
      </>}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "submissions" | "catalog")}>
        <TabsList>
          <TabsTrigger value="submissions" className="text-xs">
            Shift Submissions ({isStationLoading || (isLoading && !summary) ? <InlineSkeleton /> : shiftGroups.length})
          </TabsTrigger>
          <TabsTrigger value="catalog" className="text-xs">
            Product catalog ({isStationLoading || (isLoading && !summary) ? <InlineSkeleton /> : catalog.length} SKUs)
          </TabsTrigger>
        </TabsList>

        <TabsContent value="submissions" className="space-y-4 mt-4">
          {/* Filters */}
          <Card className="border-border bg-card">
            <CardContent className="p-3 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  placeholder="Search product, grade, pack, attendant..."
                  value={filter.search || ""}
                  onChange={(e) =>
                    setFilter((prev) => ({ ...prev, search: e.target.value }))
                  }
                  className="pl-9 h-9 text-xs"
                />
              </div>

              <Select
                value={filter.category || "ALL"}
                onValueChange={(v) =>
                  setFilter((prev) => ({
                    ...prev,
                    category: v as LubricantCategory | "ALL",
                  }))
                }
              >
                <SelectTrigger className="w-full sm:w-52 h-9 text-xs">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL" className="text-xs">All Categories</SelectItem>
                  {LUBRICANT_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat} className="text-xs">
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={filter.status || "ALL"}
                onValueChange={(v) =>
                  setFilter((prev) => ({
                    ...prev,
                    status: v as LubricantSaleStatus | "ALL",
                  }))
                }
              >
                <SelectTrigger className="w-full sm:w-44 h-9 text-xs">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL" className="text-xs">All Statuses</SelectItem>
                  <SelectItem value="Submitted" className="text-xs">Sent to Manager</SelectItem>
                  <SelectItem value="Verified" className="text-xs">Verified</SelectItem>
                  <SelectItem value="Returned" className="text-xs">Returned</SelectItem>
                  <SelectItem value="Draft" className="text-xs">Draft</SelectItem>
                </SelectContent>
              </Select>

              <Input
                type="date"
                value={filter.saleDate || ""}
                onChange={(e) =>
                  setFilter((prev) => ({ ...prev, saleDate: e.target.value || undefined }))
                }
                className="w-full sm:w-36 h-9 text-xs font-mono"
              />
            </CardContent>
          </Card>

          {/* Shift-wise & Attendant-wise Table (Click Row to View Oil Breakdown, Verify, Return) */}
          <Card className="border-border bg-card">
            <CardContent className="p-0">
              {isStationLoading || (isLoading && !entries.length) ? <TableSkeleton /> : shiftGroups.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <Droplets className="h-8 w-8 text-muted-foreground mx-auto opacity-60" />
                  <p className="text-sm font-medium">No shift lubricant submissions match your filters</p>
                  <p className="text-xs text-muted-foreground">
                    Click on a shift or attendant once submissions arrive to inspect items and verify.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Shift &amp; Date</TableHead>
                        <TableHead>Attendant</TableHead>
                        <TableHead className="text-center">Items</TableHead>
                        <TableHead className="text-center">Open / Close</TableHead>
                        <TableHead className="text-center">Units Sold</TableHead>
                        <TableHead className="text-right">Total Revenue</TableHead>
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
                          <TableCell className="text-xs font-mono">
                            <p className="font-semibold text-foreground">{group.shiftCode}</p>
                            <p className="text-xs text-muted-foreground">{group.saleDate}</p>
                          </TableCell>
                          <TableCell className="text-xs font-medium text-foreground">
                            {group.attendantName}
                          </TableCell>
                          <TableCell className="text-center font-mono text-xs">
                            {group.totalItems} SKUs
                          </TableCell>
                          <TableCell className="text-center font-mono text-xs">
                            <span className="font-semibold">{group.totalOpeningQty}</span>
                            {" / "}
                            <span className="text-muted-foreground">{group.totalClosingQty}</span>
                          </TableCell>
                          <TableCell className="text-center font-mono text-xs font-semibold">
                            {group.totalSoldQty} units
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
                              variant={group.submittedCount > 0 ? "default" : "outline"}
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
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="catalog" className="space-y-4 mt-4">
          <Card className="border-border bg-card">
            <CardContent className="p-3 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  placeholder="Search the catalog"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  className="pl-9 h-9 text-xs"
                />
              </div>
              <Select
                value={catalogCategory}
                onValueChange={(v) => setCatalogCategory(v as LubricantCategory | "ALL")}
              >
                <SelectTrigger className="w-full sm:w-56 h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL" className="text-xs">All Categories</SelectItem>
                  {LUBRICANT_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat} className="text-xs">
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                size="sm"
                onClick={handleOpenAddLubricant}
                className="h-9 text-xs gap-1.5 shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Lubricant
              </Button>
            </CardContent>
          </Card>

          {isStationLoading || (isLoading && !summary) ? (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map(i => <ListSkeleton key={i} rows={3} form />)}</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredCatalog.map((item) => (
                <Card key={item.id} className="border-border bg-card">
                  <CardHeader className="p-3.5 pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <CardTitle className="text-xs font-semibold">{item.name}</CardTitle>
                        <CardDescription className="text-xs mt-0.5">
                          {item.category} • {item.subCategory}
                        </CardDescription>
                      </div>
                      <Badge variant="secondary" className="text-xs font-mono shrink-0">
                        {item.gradeOrVariant}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="p-3.5 pt-1 space-y-2">
                    <p className="text-xs text-muted-foreground">
                      Use: {item.vehicleApplication}
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1">
                        {item.packOptions.map((pk) => (
                          <Badge key={pk.id} variant="outline" className="text-xs font-mono">
                            {pk.label} • ₹{pk.defaultRate}
                          </Badge>
                        ))}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs px-2 gap-1"
                          onClick={() => handleOpenEditLubricant(item)}
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs px-2 gap-1 text-destructive hover:text-destructive"
                          onClick={() => setDeleteTarget(item)}
                        >
                          <Trash2 className="h-3 w-3" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Shift Lubricant Detail Modal */}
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

      {/* Add / Edit Lubricant Catalog Dialog */}
      <LubricantCatalogFormDialog
        open={catalogDialogOpen}
        onOpenChange={setCatalogDialogOpen}
        editingProduct={editingProduct}
        catalog={catalog}
        suggestions={suggestions}
        isMutating={isMutating}
        onSave={handleSaveCatalogProduct}
      />

      {/* Delete Lubricant Confirmation Dialog */}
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
    </div>
  );
}
