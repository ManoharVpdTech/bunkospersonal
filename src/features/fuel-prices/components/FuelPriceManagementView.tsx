"use client";

import * as React from "react";
import {
  IndianRupee,
  RefreshCw,
  Edit3,
  TrendingUp,
  TrendingDown,
  Minus,
  CheckCircle2,
  AlertCircle,
  History,
  Clock,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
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
import { FuelPriceUpdateItem } from "@/types/fuel-price";
import { formatCurrency } from "@/lib/utils";
import { useFuelPrices } from "../hooks/useFuelPrices";
import { FuelPriceUpdateDialog } from "./FuelPriceUpdateDialog";
import { FuelPriceHistoryTable } from "./FuelPriceHistoryTable";

export function FuelPriceManagementView() {
  const {
    stationName,
    prices,
    revisions,
    stationFuelGrades,
    fuelTypeFilter,
    setFuelTypeFilter,
    loading,
    isMutating,
    error,
    fetchData,
    updateFuelPrices,
  } = useFuelPrices();

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [preselectedGradeId, setPreselectedGradeId] = React.useState<
    string | null
  >(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(
    null
  );

  const handleOpenBulkUpdate = () => {
    setPreselectedGradeId(null);
    setDialogOpen(true);
  };

  const handleOpenSingleUpdate = (fuelTypeId: string) => {
    setPreselectedGradeId(fuelTypeId);
    setDialogOpen(true);
  };

  const handleSavePrices = async (params: {
    effectiveFrom: string;
    reason: string;
    updates: FuelPriceUpdateItem[];
  }) => {
    await updateFuelPrices(params);
    setSuccessMessage(
      `Fuel price${params.updates.length > 1 ? "s" : ""} updated and published to ${stationName}.`
    );
    setTimeout(() => setSuccessMessage(null), 5000);
  };

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8 max-w-7xl mx-auto w-full">
      <PageHeader
        title="Fuel prices"
        description={`Manage active retail selling prices and view rate revision history for ${stationName}.`}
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
              onClick={handleOpenBulkUpdate}
              disabled={prices.length === 0}
              className="h-9"
            >
              <IndianRupee className="h-4 w-4 mr-1.5" />
              Update Daily Prices
            </Button>
          </div>
        }
      />

      {successMessage && (
        <Alert className="border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          <AlertTitle className="text-xs font-semibold">
            Price Published
          </AlertTitle>
          <AlertDescription className="text-xs">
            {successMessage}
          </AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle className="text-xs font-semibold">
            Error Loading Fuel Prices
          </AlertTitle>
          <AlertDescription className="text-xs">{error}</AlertDescription>
        </Alert>
      )}

      {/* Active Fuel Rate Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground tracking-normal">
            Current Effective Forecourt Rates
          </h2>
          <span className="text-xs text-muted-foreground">
            {prices.length} Active Fuel Grade{prices.length === 1 ? "" : "s"}
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-44 w-full rounded-lg" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {prices.map((p) => {
              const unitLabel = p.unit === "Litres" ? "L" : p.unit;
              return (
                <Card
                  key={p.id}
                  className="border-border bg-card flex flex-col justify-between"
                >
                  <CardHeader className="p-4 pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Badge variant="secondary" size="sm">
                          {p.fuelType.code}
                        </Badge>
                        <CardTitle className="text-base font-semibold mt-2">
                          {p.fuelType.name}
                        </CardTitle>
                      </div>

                      {p.priceChange > 0 ? (
                        <Badge
                          variant="warning"
                          size="sm"
                          className="gap-1 font-mono"
                        >
                          <TrendingUp className="h-3 w-3" />+
                          {p.priceChange.toFixed(2)}
                        </Badge>
                      ) : p.priceChange < 0 ? (
                        <Badge
                          variant="success"
                          size="sm"
                          className="gap-1 font-mono"
                        >
                          <TrendingDown className="h-3 w-3" />
                          {p.priceChange.toFixed(2)}
                        </Badge>
                      ) : (
                        <Badge
                          variant="neutral"
                          size="sm"
                          className="gap-1 font-mono"
                        >
                          <Minus className="h-3 w-3" />
                          Unchanged
                        </Badge>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="p-4 pt-2 space-y-3">
                    <div>
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-semibold font-mono tracking-tight text-foreground tabular-nums">
                          {formatCurrency(p.currentPrice)}
                        </span>
                        <span className="text-xs text-muted-foreground font-mono">
                          / {unitLabel}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 font-mono">
                        Previous: {formatCurrency(p.previousPrice)} /{" "}
                        {unitLabel}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 truncate">
                        <Clock className="h-3 w-3 shrink-0" />
                        Effective{" "}
                        {new Date(p.effectiveFrom).toLocaleDateString("en-IN")}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenSingleUpdate(p.fuelType.id)}
                        className="h-7 text-xs gap-1 shrink-0"
                      >
                        <Edit3 className="h-3 w-3" />
                        Update
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Price Revision Audit History */}
      <Card className="border-border bg-card">
        <CardHeader className="p-4 pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <History className="h-4 w-4 text-primary" />
                Price Revision Audit History
              </CardTitle>
              <CardDescription className="text-xs">
                Chronological log of all retail price updates for {stationName}.
              </CardDescription>
            </div>

            <Select
              value={fuelTypeFilter}
              onValueChange={(val) => setFuelTypeFilter(val)}
            >
              <SelectTrigger className="h-9 w-48 text-xs">
                <SelectValue placeholder="Filter by Fuel Grade" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Fuel Grades</SelectItem>
                {stationFuelGrades.map((ft) => (
                  <SelectItem key={ft.id} value={ft.id}>
                    {ft.code} — {ft.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          {loading ? (
            <Skeleton className="h-48 w-full rounded-lg" />
          ) : revisions.length === 0 ? (
            <EmptyState
              icon={IndianRupee}
              title="No price revisions logged"
              description="Publish the first fuel price for this station to start its price history."
            />
          ) : (
            <FuelPriceHistoryTable revisions={revisions} />
          )}
        </CardContent>
      </Card>

      <FuelPriceUpdateDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        prices={prices}
        preselectedFuelTypeId={preselectedGradeId}
        onSubmit={handleSavePrices}
        isMutating={isMutating}
      />
    </div>
  );
}
