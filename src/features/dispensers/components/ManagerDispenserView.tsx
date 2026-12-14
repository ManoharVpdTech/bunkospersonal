"use client";

import * as React from "react";
import {
  Fuel,
  Search,
  Gauge,
  AlertCircle,
  RotateCw,
  Eye,
  CheckCircle2,
  XCircle,
  MapPin,
  Layers,
  Pencil,
  Plus,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/status/StatusBadge";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useAuth } from "@/lib/auth/AuthContext";
import { useShell } from "@/components/layout/ShellContext";
import { useDispensers } from "../hooks/useDispensers";
import { FuelDispenser, FuelNozzle, NozzleFormData } from "@/types/dispenser";
import { BunkOSStatus } from "@/types/common";
import { FuelTank } from "@/types/tank";
import { tankService } from "@/features/tanks/services/tankService";
import { NozzleBadge } from "./NozzleBadge";
import { NozzleFormDialog } from "./NozzleFormDialog";

export function ManagerDispenserView() {
  const { user } = useAuth();
  const { currentStation } = useShell();

  // Resolve manager station
  const stationId = currentStation?.id || user?.stationId || "stn-01";
  const stationName = currentStation?.name || user?.stationName || "Station Dispensers";

  const {
    dispensers,
    filteredDispensers,
    summary,
    fuelTypes,
    isLoading,
    error,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    refetch,
    addNozzle,
    updateNozzle,
  } = useDispensers(stationId);

  const [tanks, setTanks] = React.useState<FuelTank[]>([]);
  React.useEffect(() => {
    let active = true;
    tankService
      .getTanks(stationId)
      .then((list) => {
        if (active) setTanks(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [stationId]);

  const tankMap = React.useMemo(() => new Map(tanks.map((t) => [t.id, t])), [tanks]);

  const [selectedDispenserId, setSelectedDispenserId] = React.useState<string | null>(null);
  const selectedDispenser = React.useMemo(
    () => dispensers.find((d) => d.id === selectedDispenserId) || null,
    [dispensers, selectedDispenserId]
  );
  const [detailsOpen, setDetailsOpen] = React.useState(false);
  const [nozzleFormOpen, setNozzleFormOpen] = React.useState(false);
  const [editingNozzle, setEditingNozzle] = React.useState<FuelNozzle | null>(null);

  const handleInspect = (dispenser: FuelDispenser) => {
    setSelectedDispenserId(dispenser.id);
    setDetailsOpen(true);
  };

  const handleNozzleSubmit = async (data: NozzleFormData) => {
    if (!selectedDispenser) return;
    if (editingNozzle) {
      await updateNozzle(selectedDispenser.id, editingNozzle.id, data);
    } else {
      await addNozzle(selectedDispenser.id, data);
    }
  };

  return (
    <div className="space-y-6 pb-20 select-none">
      <PageHeader
        title="Dispensers & Nozzles"
        description={`Operational telemetry and active nozzle monitoring for ${stationName}.`}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isLoading}
            className="text-xs h-8"
          >
            <RotateCw className={`mr-1.5 h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        }
      />

      <div className="px-4 sm:px-6 max-w-7xl mx-auto space-y-6">
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Telemetry Warning</AlertTitle>
            <AlertDescription className="text-xs">{error}</AlertDescription>
          </Alert>
        )}

        {/* 1. Summary Cards */}
        {isLoading && !summary ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-lg" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border-border shadow-xs bg-card">
              <CardHeader className="p-4 pb-1">
                <CardTitle className="text-xs text-muted-foreground uppercase font-semibold">
                  Total Dispensers
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="text-2xl font-bold font-mono text-foreground">
                  {summary?.totalDispensers ?? 0}
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">Assigned multi-product units</p>
              </CardContent>
            </Card>

            <Card className="border-border shadow-xs bg-card">
              <CardHeader className="p-4 pb-1">
                <CardTitle className="text-xs text-emerald-700 dark:text-emerald-400 uppercase font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Active Dispensers
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                  {summary?.activeDispensers ?? 0}
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">Online & dispensing</p>
              </CardContent>
            </Card>

            <Card className="border-border shadow-xs bg-card">
              <CardHeader className="p-4 pb-1">
                <CardTitle className="text-xs text-primary uppercase font-semibold flex items-center gap-1.5">
                  <Gauge className="h-3.5 w-3.5" />
                  Active Nozzles
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="text-2xl font-bold font-mono text-foreground">
                  {summary?.activeNozzles ?? 0}
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Across {summary?.totalNozzles ?? 0} total nozzles
                </p>
              </CardContent>
            </Card>

            <Card className="border-border shadow-xs bg-card">
              <CardHeader className="p-4 pb-1">
                <CardTitle className="text-xs text-amber-700 dark:text-amber-400 uppercase font-semibold flex items-center gap-1.5">
                  <XCircle className="h-3.5 w-3.5" />
                  Unavailable Nozzles
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">
                  {summary?.inactiveNozzles ?? 0}
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">Maintenance or locked</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* 2. Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card p-3 rounded-lg border border-border shadow-xs">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by dispenser number or make..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs"
            />
          </div>

          <div className="flex items-center gap-2">
            <Select
              value={statusFilter}
              onValueChange={(val) => setStatusFilter(val as BunkOSStatus | "ALL")}
            >
              <SelectTrigger className="w-[140px] h-9 text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* 3. Dispensers List */}
        {isLoading && !filteredDispensers.length ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        ) : filteredDispensers.length === 0 ? (
          <EmptyState
            icon={Fuel}
            title="No dispensers found"
            description="No dispensers match your current search or status filter."
            actionLabel="Reset Filters"
            onAction={() => {
              setSearchQuery("");
              setStatusFilter("ALL");
            }}
          />
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block rounded-lg border border-border bg-card shadow-xs overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[120px]">Unit Code</TableHead>
                    <TableHead>Dispenser Name</TableHead>
                    <TableHead>Model / Make</TableHead>
                    <TableHead>Operating State</TableHead>
                    <TableHead>Configured Nozzles</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDispensers.map((d) => (
                    <TableRow
                      key={d.id}
                      className="cursor-pointer hover:bg-muted/40 transition-colors"
                      onClick={() => handleInspect(d)}
                    >
                      <TableCell className="font-mono font-bold text-xs">
                        {d.dispenserNumber}
                      </TableCell>
                      <TableCell className="font-medium text-xs text-foreground">
                        {d.name}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {d.makeModel || "Standard MPD"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            d.operatingStatus === "Open"
                              ? "success"
                              : d.operatingStatus === "Maintenance"
                              ? "warning"
                              : "neutral"
                          }
                          size="sm"
                          className="text-[10px]"
                        >
                          {d.operatingStatus}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1.5 items-center">
                          {d.nozzles.map((nz) => (
                            <NozzleBadge
                              key={nz.id}
                              fuelType={nz.fuelType}
                              size="sm"
                            />
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={d.status} size="sm" />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs gap-1"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleInspect(d);
                          }}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Inspect
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Cards View */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {filteredDispensers.map((d) => (
                <Card
                  key={d.id}
                  className="border-border shadow-xs hover:border-primary/40 transition-colors cursor-pointer"
                  onClick={() => handleInspect(d)}
                >
                  <CardHeader className="p-4 pb-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs bg-muted px-2 py-0.5 rounded border border-border">
                          {d.dispenserNumber}
                        </span>
                        <h4 className="text-sm font-semibold text-foreground truncate">{d.name}</h4>
                      </div>
                      <StatusBadge status={d.status} size="sm" />
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 pt-1 space-y-2">
                    <div className="text-xs text-muted-foreground flex items-center justify-between">
                      <span>Model: {d.makeModel || "Standard MPD"}</span>
                      <Badge variant="outline" size="sm" className="text-[10px]">
                        {d.operatingStatus}
                      </Badge>
                    </div>

                    <div className="pt-2 border-t border-border/50">
                      <span className="text-[10px] uppercase font-semibold text-muted-foreground block mb-1">
                        Nozzles ({d.nozzles.length})
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {d.nozzles.map((nz) => (
                          <NozzleBadge
                            key={nz.id}
                            fuelType={nz.fuelType}
                            size="sm"
                          />
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Dispenser Details Inspection Sheet */}
      <Sheet open={detailsOpen} onOpenChange={setDetailsOpen}>
        <SheetContent className="sm:max-w-md overflow-y-auto">
          {selectedDispenser && (
            <div className="space-y-6">
              <SheetHeader className="text-left">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-xs bg-muted px-2 py-0.5 rounded border">
                    {selectedDispenser.dispenserNumber}
                  </span>
                  <StatusBadge status={selectedDispenser.status} size="sm" />
                </div>
                <SheetTitle className="text-lg font-bold">{selectedDispenser.name}</SheetTitle>
                <SheetDescription className="text-xs">
                  Operational details and physical nozzle telemetry for this unit.
                </SheetDescription>
              </SheetHeader>

              {/* Specs */}
              <div className="space-y-3 rounded-lg border border-border p-3.5 bg-muted/20 text-xs">
                <div className="flex justify-between py-1 border-b border-border/50">
                  <span className="text-muted-foreground">Station</span>
                  <span className="font-medium text-foreground flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {stationName}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-border/50">
                  <span className="text-muted-foreground">Make / Model</span>
                  <span className="font-medium font-mono text-foreground">
                    {selectedDispenser.makeModel || "Standard MPD"}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-border/50">
                  <span className="text-muted-foreground">Operating State</span>
                  <Badge variant="outline" size="sm" className="text-[10px]">
                    {selectedDispenser.operatingStatus}
                  </Badge>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-muted-foreground">Nozzle Capacity</span>
                  <span className="font-mono font-semibold text-foreground">
                    {selectedDispenser.nozzles.length} Configured
                  </span>
                </div>
              </div>

              {/* Nozzle Telemetry List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-primary" />
                    Nozzle Configuration
                  </h4>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs gap-1 px-2"
                    onClick={() => {
                      setEditingNozzle(null);
                      setNozzleFormOpen(true);
                    }}
                  >
                    <Plus className="h-3 w-3" />
                    Add Nozzle
                  </Button>
                </div>

                <div className="space-y-2">
                  {selectedDispenser.nozzles.map((nz) => {
                    const linkedTank = nz.tankId ? tankMap.get(nz.tankId) : undefined;
                    return (
                      <div
                        key={nz.id}
                        className="p-3 rounded-lg border border-border bg-card flex items-center justify-between gap-3 shadow-2xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <NozzleBadge
                            fuelType={nz.fuelType}
                            size="default"
                          />
                          <div>
                            <p className="text-xs font-bold text-foreground">
                              {nz.fuelType.name} ({nz.fuelType.code})
                            </p>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="text-[10px] text-muted-foreground font-mono">
                                Nozzle #{nz.nozzleNumber}
                              </span>
                              {linkedTank && (
                                <span className="font-mono text-[10px] font-semibold px-1.5 py-0.2 rounded bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/20">
                                  → {linkedTank.tankNumber}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <StatusBadge status={nz.status} size="sm" />
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                            title="Edit nozzle & tank link"
                            onClick={() => {
                              setEditingNozzle(nz);
                              setNozzleFormOpen(true);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <NozzleFormDialog
        open={nozzleFormOpen}
        onOpenChange={setNozzleFormOpen}
        dispenser={selectedDispenser}
        nozzle={editingNozzle}
        fuelTypes={fuelTypes}
        tanks={tanks}
        onSubmit={handleNozzleSubmit}
      />
    </div>
  );
}
