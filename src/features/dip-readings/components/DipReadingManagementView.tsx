"use client";

import * as React from "react";
import {
  Plus,
  RefreshCw,
  Ruler,
  Search,
  SearchX,
  AlertCircle,
  CheckCircle2,
  Droplets,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DipReading,
  DipReadingType,
  DipVarianceStatus,
  DailyDipBatchFormData,
} from "@/types/dip-reading";
import { useDipReadings } from "../hooks/useDipReadings";
import { DipReadingSummaryCards } from "./DipReadingSummaryCards";
import { DipReadingTable } from "./DipReadingTable";
import { DipReadingFormDialog } from "./DipReadingFormDialog";
import { DipReadingDetailsSheet } from "./DipReadingDetailsSheet";

export function DipReadingManagementView() {
  const {
    stationName,
    todayStr,
    readings,
    stationTanks,
    inventoryByTankMap,
    summary,
    loading,
    isMutating,
    error,
    filter,
    setFilter,
    fetchData,
    submitBatchDipReadings,
  } = useDipReadings();

  const [formOpen, setFormOpen] = React.useState(false);
  const [preselectedTankId, setPreselectedTankId] = React.useState<string | null>(
    null
  );
  const [selectedReading, setSelectedReading] = React.useState<DipReading | null>(
    null
  );
  const [detailsOpen, setDetailsOpen] = React.useState(false);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  // Map today's latest dip reading per tank
  const todayDipByTank = React.useMemo(() => {
    const map = new Map<string, DipReading>();
    readings
      .filter((r) => r.readingDate === todayStr)
      .forEach((r) => {
        if (!map.has(r.tankId)) {
          map.set(r.tankId, r);
        }
      });
    return map;
  }, [readings, todayStr]);

  const handleOpenBatchModal = () => {
    setPreselectedTankId(null);
    setFormOpen(true);
  };

  const handleOpenTankModal = (tankId: string) => {
    setPreselectedTankId(tankId);
    setFormOpen(true);
  };

  const handleSaveDips = async (
    payload: Omit<DailyDipBatchFormData, "stationId" | "recordedBy" | "recordedByName">
  ) => {
    const saved = await submitBatchDipReadings(payload);
    setSuccessMessage(
      `Saved ${saved.length} dip meter reading${saved.length === 1 ? "" : "s"} for ${payload.readingDate}.`
    );
    setTimeout(() => setSuccessMessage(null), 5000);
  };

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8 max-w-7xl mx-auto w-full">
      <PageHeader
        title="Tank dip readings"
        description={`Use a dip rod to measure the fuel level, check for water and compare with recorded stock at ${stationName}.`}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchData()}
              disabled={loading}
              className="h-9"
            >
              <RefreshCw
                className={`h-4 w-4 mr-1.5 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            <Button
              size="sm"
              onClick={handleOpenBatchModal}
              disabled={stationTanks.length === 0}
              className="h-9"
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Log Daily Dip Reading
            </Button>
          </div>
        }
      />

      {successMessage && (
        <Alert className="border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          <AlertTitle className="text-xs font-semibold">Saved</AlertTitle>
          <AlertDescription className="text-xs">{successMessage}</AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle className="text-xs font-semibold">
            Error Loading Dip Readings
          </AlertTitle>
          <AlertDescription className="text-xs">{error}</AlertDescription>
        </Alert>
      )}

      <DipReadingSummaryCards summary={summary} loading={loading} />

      {/* Today's Station Tanks Quick Dip Status */}
      <Card className="border-border bg-card">
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Ruler className="h-4 w-4 text-primary" />
                Today&apos;s Tank Dip Status ({todayStr})
              </CardTitle>
              <CardDescription className="text-xs">
                Click any tank to log or update today&apos;s physical dip rod reading.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleOpenBatchModal}
              disabled={stationTanks.length === 0}
              className="h-8 text-xs"
            >
              Log All Tanks
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-28 w-full rounded-lg" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {stationTanks.map((tank) => {
                const todayDip = todayDipByTank.get(tank.id);
                const inv = inventoryByTankMap.get(tank.id);

                return (
                  <div
                    key={tank.id}
                    className="rounded-lg border border-border bg-muted/20 p-3 flex flex-col justify-between gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-semibold text-foreground">
                            {tank.tankNumber}
                          </span>
                          <Badge variant="secondary" size="sm">
                            {tank.fuelType.code}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                          {tank.name}
                        </p>
                      </div>
                      <Badge
                        variant={todayDip ? "success" : "warning"}
                        size="sm"
                      >
                        {todayDip ? "Logged" : "Pending"}
                      </Badge>
                    </div>

                    {todayDip ? (
                      <div className="text-xs font-mono space-y-0.5 bg-background/60 rounded p-2 border border-border/50">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Dip:</span>
                          <span className="font-semibold">
                            {todayDip.dipLevelCm.toFixed(1)} cm (
                            {todayDip.measuredVolumeLitres.toLocaleString("en-IN")} L)
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground inline-flex items-center gap-0.5">
                            <Droplets className="h-3 w-3 text-sky-500" />
                            Water:
                          </span>
                          <span>{todayDip.waterLevelMm.toFixed(1)} mm</span>
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-muted-foreground bg-background/40 rounded p-2 border border-dashed border-border">
                        System Stock:{" "}
                        <span className="font-mono font-semibold text-foreground">
                          {(inv?.closingStock ?? 0).toLocaleString("en-IN")} L
                        </span>
                      </div>
                    )}

                    <Button
                      variant={todayDip ? "outline" : "default"}
                      size="sm"
                      onClick={() => handleOpenTankModal(tank.id)}
                      className="h-7 text-xs w-full"
                    >
                      {todayDip ? "Update / Log Closing" : "Log Dip Reading"}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-card p-3 rounded-lg border border-border">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search tank, grade, notes..."
            value={filter.search || ""}
            onChange={(e) =>
              setFilter((prev) => ({ ...prev, search: e.target.value }))
            }
            className="pl-8 h-9 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="date"
            value={filter.date || ""}
            onChange={(e) =>
              setFilter((prev) => ({ ...prev, date: e.target.value }))
            }
            className="h-9 w-36 text-xs"
            aria-label="Filter by date"
          />

          <Select
            value={filter.tankId || "ALL"}
            onValueChange={(val) =>
              setFilter((prev) => ({ ...prev, tankId: val }))
            }
          >
            <SelectTrigger className="h-9 w-36 text-xs">
              <SelectValue placeholder="All Tanks" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Tanks</SelectItem>
              {stationTanks.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.tankNumber} ({t.fuelType.code})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={filter.readingType || "ALL"}
            onValueChange={(val) =>
              setFilter((prev) => ({
                ...prev,
                readingType: val as DipReadingType | "ALL",
              }))
            }
          >
            <SelectTrigger className="h-9 w-36 text-xs">
              <SelectValue placeholder="All Sessions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Sessions</SelectItem>
              <SelectItem value="OPENING">Opening Dip</SelectItem>
              <SelectItem value="CLOSING">Closing Dip</SelectItem>
              <SelectItem value="INTERMEDIATE">Intermediate</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={filter.varianceStatus || "ALL"}
            onValueChange={(val) =>
              setFilter((prev) => ({
                ...prev,
                varianceStatus: val as DipVarianceStatus | "ALL",
              }))
            }
          >
            <SelectTrigger className="h-9 w-32 text-xs">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Status</SelectItem>
              <SelectItem value="Normal">Normal</SelectItem>
              <SelectItem value="Warning">Warning</SelectItem>
              <SelectItem value="Critical">Critical</SelectItem>
            </SelectContent>
          </Select>

          {(filter.search ||
            filter.date ||
            filter.tankId !== "ALL" ||
            filter.readingType !== "ALL" ||
            filter.varianceStatus !== "ALL") && (
            <Button
              variant="ghost"
              size="sm"
              className="h-9 text-xs"
              onClick={() =>
                setFilter((prev) => ({
                  ...prev,
                  tankId: "ALL",
                  readingType: "ALL",
                  varianceStatus: "ALL",
                  date: "",
                  search: "",
                }))
              }
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Historical Dip Readings Table */}
      {loading ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : readings.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No dip readings found"
          description="Change the filters or record a dip reading for this tank."
        />
      ) : (
        <DipReadingTable
          readings={readings}
          onViewDetails={(r) => {
            setSelectedReading(r);
            setDetailsOpen(true);
          }}
        />
      )}

      <DipReadingFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        tanks={stationTanks}
        inventoryByTankMap={inventoryByTankMap}
        preselectedTankId={preselectedTankId}
        defaultDate={todayStr}
        onSubmit={handleSaveDips}
        isMutating={isMutating}
      />

      <DipReadingDetailsSheet
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        reading={selectedReading}
      />
    </div>
  );
}
