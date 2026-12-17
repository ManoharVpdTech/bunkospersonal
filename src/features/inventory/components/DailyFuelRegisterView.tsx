"use client";

import { TableSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  Download,
  RefreshCw,
  BookOpenCheck,
  AlertCircle,
  Calendar,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { DailyFuelRegisterEntry } from "@/types/inventory";
import { inventoryService } from "../services/inventoryService";
import { useAuth } from "@/lib/auth/AuthContext";
import { useShell } from "@/components/layout/ShellContext";
import { MOCK_FUEL_TYPES } from "@/mocks/dispensers/dispenserMockData";

function n(val: number) {
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(val);
}

function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function DailyFuelRegisterView() {
  const { user } = useAuth();
  const { currentStation, isStationLoading } = useShell();
  const stationId =
    (currentStation?.id && currentStation.id !== "ALL" ? currentStation.id : null) ||
    user?.stationId ||
    user?.assignedStations?.[0] ||
    "stn-01";
  const stationName =
    (currentStation?.id && currentStation.id !== "ALL" ? currentStation.name : null) ||
    user?.stationName ||
    "Station";

  const [month, setMonth] = React.useState<string>(getCurrentMonth());
  const [fuelTypeCode, setFuelTypeCode] = React.useState<string>("MS");
  const [entriesState, setEntriesState] = React.useState<{ key: string; rows: DailyFuelRegisterEntry[] }>({
    key: "",
    rows: [],
  });
  const [syncing, setSyncing] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = React.useState<string | null>(null);
  const [expandedDates, setExpandedDates] = React.useState<Record<string, boolean>>({});
  const reqSeqRef = React.useRef<number>(0);

  const queryKey = `${stationId}:${month}:${fuelTypeCode}`;
  const loading = entriesState.key !== queryKey;
  const showSkeleton = loading || isStationLoading;
  const entries = React.useMemo(
    () => (entriesState.key === queryKey ? entriesState.rows : []),
    [entriesState, queryKey]
  );

  const fetchRegister = React.useCallback(async () => {
    const reqId = ++reqSeqRef.current;
    const activeKey = `${stationId}:${month}:${fuelTypeCode}`;
    try {
      const data = await inventoryService.getDailyRegister(stationId, month, fuelTypeCode);
      if (reqId !== reqSeqRef.current) return;
      setEntriesState({ key: activeKey, rows: data });
      setError(null);
      setLastSyncedAt(
        new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    } catch (e) {
      if (reqId !== reqSeqRef.current) return;
      setEntriesState((prev) => (prev.key === activeKey ? prev : { key: activeKey, rows: [] }));
      setError(e instanceof Error ? e.message : "Failed to load daily stock register.");
    }
  }, [stationId, month, fuelTypeCode]);

  React.useEffect(() => {
    let cancelled = false;
    const activeKey = `${stationId}:${month}:${fuelTypeCode}`;
    const loadNow = () => {
      const reqId = ++reqSeqRef.current;
      inventoryService
        .getDailyRegister(stationId, month, fuelTypeCode)
        .then((data) => {
          if (cancelled || reqId !== reqSeqRef.current) return;
          setEntriesState({ key: activeKey, rows: data });
          setError(null);
          setLastSyncedAt(
            new Date().toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })
          );
        })
        .catch((e) => {
          if (cancelled || reqId !== reqSeqRef.current) return;
          setEntriesState((prev) => (prev.key === activeKey ? prev : { key: activeKey, rows: [] }));
          setError(e instanceof Error ? e.message : "Failed to load daily stock register.");
        });
    };

    loadNow();

    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") {
        loadNow();
      }
    };
    const interval = window.setInterval(refreshIfVisible, 10000);
    window.addEventListener("focus", refreshIfVisible);
    document.addEventListener("visibilitychange", refreshIfVisible);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshIfVisible);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, [stationId, month, fuelTypeCode]);

  const handleSyncToday = async () => {
    setSyncing(true);
    setError(null);
    try {
      const todayStr = new Date().toISOString().slice(0, 10);
      await inventoryService.syncDailyRegister(stationId, todayStr, fuelTypeCode);
      await fetchRegister();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to sync register.");
    } finally {
      setSyncing(false);
    }
  };

  // Discover dynamic tank and pump columns from returned entries
  const tankHeaders = React.useMemo(() => {
    const map = new Map<string, string>();
    entries.forEach((e) =>
      e.tankDips.forEach((t) => {
        if (!map.has(t.tankId)) map.set(t.tankId, t.tankNumber || t.tankId);
      })
    );
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [entries]);

  const pumpHeaders = React.useMemo(() => {
    const map = new Map<string, string>();
    entries.forEach((e) =>
      e.pumpReadings.forEach((p) => {
        if (!map.has(p.nozzleId)) {
          map.set(p.nozzleId, `${p.dispenserNumber || p.dispenserId} ${p.nozzleNumber}`.trim());
        }
      })
    );
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [entries]);

  const totals = React.useMemo(() => {
    return entries.reduce(
      (acc, e) => ({
        receipts: acc.receipts + e.receiptsLitres,
        meterSales: acc.meterSales + e.meterSalesLitres,
        pumpTesting: acc.pumpTesting + e.pumpTestingLitres,
        actualSales: acc.actualSales + e.actualSalesLitres,
      }),
      { receipts: 0, meterSales: 0, pumpTesting: 0, actualSales: 0 }
    );
  }, [entries]);

  const handleDownloadDsrPdf = () => {
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a3" });
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("DAILY STOCK & METER SALES REGISTER (DSR)", 14, 14);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(
      `Station: ${stationName} (${stationId})    |    Month: ${month}    |    Product: ${fuelTypeCode}`,
      14,
      21
    );

    const headRow = [
      "Date",
      "Opening\nStock",
      "Receipts",
      "Total",
      "Actual\nSales",
      "Closing\nStock",
      "Variation\n+/-",
      ...tankHeaders.flatMap((t) => [`${t.label}\nDip (cm)`, `${t.label}\nStock (L)`]),
      "Total Dip\nStock",
      ...pumpHeaders.flatMap((p) => [`${p.label}\nOpen`, `${p.label}\nSales`]),
      "Total Meter\nSales",
      "Pump\nTesting",
      "Water\nDip (mm)",
      "Remarks",
    ];

    const bodyRows = entries.map((e) => {
      const tankMap = new Map(e.tankDips.map((t) => [t.tankId, t]));
      const pumpMap = new Map(e.pumpReadings.map((p) => [p.nozzleId, p]));
      return [
        e.registerDate.slice(8, 10) || e.registerDate,
        n(e.openingStock),
        e.receiptsLitres > 0 ? n(e.receiptsLitres) : "-",
        n(e.totalAvailable),
        n(e.actualSalesLitres),
        n(e.closingStock),
        e.totalDipStock > 0 ? `${e.variationLitres >= 0 ? "+" : ""}${n(e.variationLitres)}` : "-",
        ...tankHeaders.flatMap((t) => {
          const td = tankMap.get(t.id);
          return [td && td.dipLevelCm > 0 ? n(td.dipLevelCm) : "-", td && td.measuredVolumeLitres > 0 ? n(td.measuredVolumeLitres) : "-"];
        }),
        e.totalDipStock > 0 ? n(e.totalDipStock) : "-",
        ...pumpHeaders.flatMap((p) => {
          const pr = pumpMap.get(p.id);
          return [pr ? n(pr.openingReading) : "-", pr && pr.meterSales > 0 ? n(pr.meterSales) : "-"];
        }),
        n(e.meterSalesLitres),
        n(e.pumpTestingLitres),
        e.waterDipMm > 0 ? n(e.waterDipMm) : "NIL",
        e.remarks || "",
      ];
    });

    bodyRows.push([
      "TOTAL",
      "-",
      n(totals.receipts),
      "-",
      n(totals.actualSales),
      "-",
      "-",
      ...tankHeaders.flatMap(() => ["-", "-"]),
      "-",
      ...pumpHeaders.flatMap(() => ["-", "-"]),
      n(totals.meterSales),
      n(totals.pumpTesting),
      "-",
      "",
    ]);

    autoTable(doc, {
      startY: 26,
      head: [headRow],
      body: bodyRows,
      styles: { fontSize: 7.2, cellPadding: 1.8, halign: "right" },
      headStyles: { fillColor: [15, 59, 95], textColor: 255, halign: "center", fontStyle: "bold" },
      columnStyles: { 0: { halign: "center", fontStyle: "bold" }, [headRow.length - 1]: { halign: "left" } },
    });

    doc.save(`BunkOS_DSR_${stationId}_${fuelTypeCode}_${month}.pdf`);
  };

  return (
    <div className="space-y-4">
      <Card className="border-border shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2 flex-wrap">
                <BookOpenCheck className="h-4 w-4 text-primary" />
                Daily Fuel Stock Register (DSR)
                <Badge
                  variant="outline"
                  className="text-xs font-semibold border-emerald-500/40 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse" />
                  LIVE
                </Badge>
                {lastSyncedAt && (
                  <span className="text-xs font-normal text-muted-foreground">
                    Updated {lastSyncedAt}
                  </span>
                )}
              </CardTitle>
              <CardDescription className="text-xs mt-1">
                Monthly date-by-date register combining Opening Stock, Tanker Receipts, Meter Sales, Pump Testing, Closing Stock, Tank Dips &amp; Variation. Click any date to inspect per-nozzle and per-tank live figures.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  type="month"
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  className="h-8 w-[145px] text-xs font-mono"
                />
              </div>
              <Select value={fuelTypeCode} onValueChange={setFuelTypeCode}>
                <SelectTrigger className="h-8 w-[150px] text-xs">
                  <SelectValue placeholder="Product" />
                </SelectTrigger>
                <SelectContent>
                  {MOCK_FUEL_TYPES.filter((f) => ["MS", "HSD", "XP95"].includes(f.code)).map((f) => (
                    <SelectItem key={f.id} value={f.code}>
                      {f.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" className="h-8 text-xs" onClick={handleSyncToday} disabled={syncing || loading}>
                <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${syncing || loading ? "animate-spin" : ""}`} />
                Sync Today
              </Button>
              <Button size="sm" className="h-8 text-xs" onClick={handleDownloadDsrPdf} disabled={entries.length === 0}>
                <Download className="h-3.5 w-3.5 mr-1.5" />
                Export DSR PDF
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Unable to load register</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Monthly summary pills */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-lg border p-3 bg-muted/20">
              <p className="text-xs text-muted-foreground uppercase font-semibold">Total Receipts ({fuelTypeCode})</p>
              <p className="text-lg font-semibold font-mono mt-0.5">{showSkeleton ? <span aria-hidden="true" className="bunk-skeleton inline-block rounded-md h-5 w-20" /> : `${n(totals.receipts)} L`}</p>
            </div>
            <div className="rounded-lg border p-3 bg-muted/20">
              <p className="text-xs text-muted-foreground uppercase font-semibold">Meter Sales ({fuelTypeCode})</p>
              <p className="text-lg font-semibold font-mono mt-0.5">{showSkeleton ? <span aria-hidden="true" className="bunk-skeleton inline-block rounded-md h-5 w-20" /> : `${n(totals.meterSales)} L`}</p>
            </div>
            <div className="rounded-lg border p-3 bg-amber-50/60 dark:bg-amber-950/20">
              <p className="text-xs text-amber-700 dark:text-amber-400 uppercase font-semibold">Pump Testing (-)</p>
              <p className="text-lg font-semibold font-mono mt-0.5 text-amber-700 dark:text-amber-400">{showSkeleton ? <span aria-hidden="true" className="bunk-skeleton inline-block rounded-md h-5 w-20" /> : `${n(totals.pumpTesting)} L`}</p>
            </div>
            <div className="rounded-lg border p-3 bg-emerald-50/60 dark:bg-emerald-950/20">
              <p className="text-xs text-emerald-700 dark:text-emerald-400 uppercase font-semibold">Actual Sales ({fuelTypeCode})</p>
              <p className="text-lg font-semibold font-mono mt-0.5 text-emerald-700 dark:text-emerald-400">{showSkeleton ? <span aria-hidden="true" className="bunk-skeleton inline-block rounded-md h-5 w-20" /> : `${n(totals.actualSales)} L`}</p>
            </div>
          </div>

          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 text-xs">
                  <TableHead className="font-semibold">Date</TableHead>
                  <TableHead className="text-right font-semibold">Opening</TableHead>
                  <TableHead className="text-right font-semibold">Receipts</TableHead>
                  <TableHead className="text-right font-semibold">Total</TableHead>
                  <TableHead className="text-right font-semibold">Meter Sales</TableHead>
                  <TableHead className="text-right font-semibold">Testing</TableHead>
                  <TableHead className="text-right font-semibold">Actual Sales</TableHead>
                  <TableHead className="text-right font-semibold">Closing (Book)</TableHead>
                  <TableHead className="text-right font-semibold">Dip Stock</TableHead>
                  <TableHead className="text-right font-semibold">Variation</TableHead>
                  <TableHead className="text-right font-semibold">Water Dip</TableHead>
                  <TableHead className="font-semibold">Remarks</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {showSkeleton ? (
          <TableRow><TableCell colSpan={12} className="p-0"><TableSkeleton columns={12} header={false} /></TableCell></TableRow>
        ) : entries.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={12} className="text-center py-8 text-xs text-muted-foreground">
                      No daily register entries recorded yet for {fuelTypeCode} in {month}. Click &quot;Sync Today&quot; after logging shifts, tankers, or dip readings.
                    </TableCell>
                  </TableRow>
                ) : (
                  entries.map((row) => {
                    const isExpanded = !!expandedDates[row.id];
                    return (
                      <React.Fragment key={row.id}>
                        <TableRow
                          className="text-xs font-mono cursor-pointer hover:bg-muted/30"
                          onClick={() =>
                            setExpandedDates((prev) => ({ ...prev, [row.id]: !prev[row.id] }))
                          }
                        >
                          <TableCell className="font-semibold whitespace-nowrap">
                            <span className="inline-flex items-center gap-1">
                              {isExpanded ? (
                                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                              )}
                              {row.registerDate}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">{n(row.openingStock)}</TableCell>
                          <TableCell className="text-right text-blue-600 dark:text-blue-400">
                            {row.receiptsLitres > 0 ? `+${n(row.receiptsLitres)}` : "—"}
                          </TableCell>
                          <TableCell className="text-right">{n(row.totalAvailable)}</TableCell>
                          <TableCell className="text-right">{n(row.meterSalesLitres)}</TableCell>
                          <TableCell className="text-right text-amber-600 dark:text-amber-400">
                            {row.pumpTestingLitres > 0 ? `-${n(row.pumpTestingLitres)}` : "0"}
                          </TableCell>
                          <TableCell className="text-right font-semibold">{n(row.actualSalesLitres)}</TableCell>
                          <TableCell className="text-right font-semibold">{n(row.closingStock)}</TableCell>
                          <TableCell className="text-right">
                            {row.totalDipStock > 0 ? n(row.totalDipStock) : "—"}
                          </TableCell>
                          <TableCell className="text-right">
                            {row.totalDipStock > 0 ? (
                              <Badge
                                variant="outline"
                                className={`text-xs font-mono ${
                                  row.variationLitres < -150
                                    ? "border-rose-500 text-rose-600"
                                    : row.variationLitres < 0
                                    ? "border-amber-500 text-amber-600"
                                    : "border-emerald-500 text-emerald-600"
                                }`}
                              >
                                {row.variationLitres >= 0 ? "+" : ""}
                                {n(row.variationLitres)} L
                              </Badge>
                            ) : (
                              "—"
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            {row.waterDipMm > 0 ? (
                              <span className="text-rose-600 font-semibold">{n(row.waterDipMm)} mm</span>
                            ) : (
                              <span className="text-muted-foreground">NIL</span>
                            )}
                          </TableCell>
                          <TableCell className="font-sans text-xs max-w-[180px] truncate" title={row.remarks || ""}>
                            {row.remarks || "—"}
                          </TableCell>
                        </TableRow>
                        {isExpanded && (
                          <TableRow className="bg-muted/20 hover:bg-muted/20">
                            <TableCell colSpan={12} className="p-3">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                                <div className="rounded border bg-background p-2.5 space-y-1.5">
                                  <p className="font-semibold text-xs uppercase text-muted-foreground">
                                    Nozzle Meter Breakdown ({fuelTypeCode})
                                  </p>
                                  {row.pumpReadings.length === 0 ? (
                                    <p className="text-muted-foreground text-xs">No nozzles mapped for {fuelTypeCode}.</p>
                                  ) : (
                                    <div className="space-y-1">
                                      {row.pumpReadings.map((p) => (
                                        <div key={p.nozzleId} className="flex items-center justify-between font-mono text-xs border-b last:border-0 pb-1 last:pb-0">
                                          <span className="font-medium">
                                            {p.dispenserNumber || p.dispenserId} • {p.nozzleNumber}
                                          </span>
                                          <span className="text-muted-foreground">
                                            {n(p.openingReading)} → {n(p.closingReading)} | Sales:{" "}
                                            <strong className="text-foreground">{n(p.actualSales)} L</strong>
                                            {p.pumpTesting > 0 ? ` (Test: ${n(p.pumpTesting)} L)` : ""}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                                <div className="rounded border bg-background p-2.5 space-y-1.5">
                                  <p className="font-semibold text-xs uppercase text-muted-foreground">
                                    Tank Dips ({fuelTypeCode})
                                  </p>
                                  {row.tankDips.length === 0 ? (
                                    <p className="text-muted-foreground text-xs">No tanks mapped for {fuelTypeCode}.</p>
                                  ) : (
                                    <div className="space-y-1">
                                      {row.tankDips.map((t) => (
                                        <div key={t.tankId} className="flex items-center justify-between font-mono text-xs border-b last:border-0 pb-1 last:pb-0">
                                          <span className="font-medium">{t.tankNumber || t.tankId}</span>
                                          <span className="text-muted-foreground">
                                            Dip: {t.dipLevelCm > 0 ? `${n(t.dipLevelCm)} cm` : "—"} | Vol:{" "}
                                            <strong className="text-foreground">
                                              {t.measuredVolumeLitres > 0 ? `${n(t.measuredVolumeLitres)} L` : "—"}
                                            </strong>
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
