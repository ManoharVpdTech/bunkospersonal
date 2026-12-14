"use client";

import * as React from "react";
import { useFuelDispensing } from "../hooks/useFuelDispensing";
import { useAttendantShiftHistory } from "@/features/shifts/hooks/useAttendantShiftHistory";
import { AttendantShiftHistorySelector } from "@/features/shifts/components/AttendantShiftHistorySelector";
import { FuelDispensingFormData } from "@/types/fuel-dispensing";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/status/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Fuel, AlertCircle, Save, CheckCircle2, ChevronLeft, Loader2, Clock, AlertTriangle, Lock } from "lucide-react";
import { ROUTES } from "@/lib/constants/routes";
import Link from "next/link";
import { format } from "date-fns";

export function AttendantFuelDispensingView() {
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
    filteredAndSortedRecords, 
    getDispensersForStation, 
    createOrUpdateRecord,
    submitShiftRecords,
    isMutating,
    isLoading: dispensingLoading,
    error,
    refetch
  } = useFuelDispensing();

  const isLoading = shiftsLoading || dispensingLoading;
  const currentShift = selectedShift || activeShift;

  const [formData, setFormData] = React.useState<Record<string, { opening: string, closing: string, quantity: string, rate: string, notes: string }>>({});
  const [saveSuccess, setSaveSuccess] = React.useState<boolean>(false);
  const [localError, setLocalError] = React.useState<string | null>(null);

  const dispensers = currentShift ? getDispensersForStation(currentShift.stationId) : [];

  // Existing records for this shift
  const existingRecords = React.useMemo(() => {
    if (!currentShift) return [];
    return filteredAndSortedRecords.filter(r => r.shiftId === currentShift.id);
  }, [filteredAndSortedRecords, currentShift]);

  // Sync form data whenever records or shift change
  React.useEffect(() => {
    if (existingRecords.length > 0) {
      const newFormData: typeof formData = {};
      existingRecords.forEach(r => {
        newFormData[r.nozzleId] = {
          opening: r.openingReadingValue !== undefined ? String(r.openingReadingValue) : "",
          closing: r.closingReadingValue !== undefined ? String(r.closingReadingValue) : "",
          quantity: r.dispensedQuantity !== undefined ? String(r.dispensedQuantity) : "",
          rate: r.ratePerUnit !== undefined ? String(r.ratePerUnit) : "",
          notes: r.notes || ""
        };
      });
      setFormData(newFormData);
    } else {
      setFormData({});
    }
  }, [existingRecords, currentShift?.id]);

  if (isLoading && !currentShift) {
    return (
      <div className="space-y-4 max-w-lg mx-auto animate-pulse">
        <div className="h-40 bg-card rounded-lg border border-border"></div>
        <div className="h-64 bg-card rounded-lg border border-border"></div>
      </div>
    );
  }

  if (!currentShift) {
    return (
      <div className="max-w-lg mx-auto pb-20">
        <Card className="border-border shadow-sm">
          <CardHeader className="text-center pb-2">
            <AlertCircle className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
            <CardTitle>No Shifts Available</CardTitle>
            <CardDescription>
              No active or previous shift records found for your account.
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

  const isAllSubmitted = existingRecords.length > 0 && existingRecords.every(r => r.status !== "Draft");

  const totalNozzles = dispensers.reduce((acc, d) => acc + d.nozzles.length, 0);
  const totalVolume = existingRecords.reduce((acc, r) => acc + (r.dispensedQuantity || 0), 0);
  const totalGross = existingRecords.reduce((acc, r) => acc + (r.grossAmount || 0), 0);

  const handleValueChange = (nozzleId: string, field: keyof typeof formData[string], value: string) => {
    setFormData(prev => ({
      ...prev,
      [nozzleId]: { 
        ...(prev[nozzleId] || { opening: "", closing: "", quantity: "", rate: "", notes: "" }),
        [field]: value 
      }
    }));
  };

  const handleSaveAll = async (submit: boolean) => {
    if (isHistorical || !currentShift) return;
    setLocalError(null);
    try {
      const promises = [];
      for (const d of dispensers) {
        for (const n of d.nozzles) {
          const data = formData[n.id];
          if (!data) continue;
          
          const opening = parseFloat(data.opening);
          const closing = parseFloat(data.closing);
          let qty = parseFloat(data.quantity);
          const rate = parseFloat(data.rate);

          if (!isNaN(opening) && !isNaN(closing) && isNaN(qty)) {
            qty = Math.max(0, closing - opening);
          }

          if (isNaN(opening) && isNaN(closing) && isNaN(qty)) continue; // empty

          const payload: FuelDispensingFormData = {
            stationId: currentShift.stationId,
            shiftId: currentShift.id,
            dispenserId: d.id,
            nozzleId: n.id,
            fuelTypeId: n.fuelType.id,
            openingReadingValue: !isNaN(opening) ? opening : undefined,
            closingReadingValue: !isNaN(closing) ? closing : undefined,
            dispensedQuantity: !isNaN(qty) ? qty : undefined,
            unit: n.fuelType.code === "CNG" ? "KG" : "Litres",
            ratePerUnit: !isNaN(rate) ? rate : undefined,
            notes: data.notes.trim() || undefined,
            status: "Draft"
          };

          promises.push(createOrUpdateRecord(payload));
        }
      }

      if (promises.length === 0) {
        setLocalError("No data to save.");
        return;
      }

      await Promise.all(promises);

      if (submit) {
        await submitShiftRecords(currentShift.id);
      } else {
        await refetch();
      }
      
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (e: unknown) {
      setLocalError(e instanceof Error ? e.message : "Failed to save records");
    }
  };

  return (
    <div className="space-y-6 max-w-lg mx-auto pb-24 select-none">
      {/* Header */}
      <div className="flex items-center gap-2 mb-2">
        <Button variant="ghost" size="icon" asChild className="h-8 w-8 shrink-0">
          <Link href={ROUTES.ATTENDANT.SHIFTS}>
            <ChevronLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Fuel Dispensing</h1>
          <p className="text-xs text-muted-foreground">{currentShift.name} ({currentShift.shiftCode})</p>
        </div>
      </div>

      {/* Shared Shift History Selector */}
      <AttendantShiftHistorySelector
        activeShift={activeShift}
        historicalShifts={historicalShifts}
        selectedShiftId={selectedShiftId}
        onSelectShift={setSelectedShiftId}
        isHistorical={isHistorical}
      />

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
          <AlertDescription>Dispensing records updated successfully.</AlertDescription>
        </Alert>
      )}

      {isAllSubmitted && (
        <Alert className="bg-blue-50 text-blue-900 border-blue-200">
          <CheckCircle2 className="h-4 w-4 text-blue-600" />
          <AlertTitle>Submitted</AlertTitle>
          <AlertDescription>Dispensing records have been submitted and are under review.</AlertDescription>
        </Alert>
      )}

      {/* Summary */}
      <Card className="border-border shadow-sm">
        <CardContent className="p-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Total Dispensed</p>
            <p className="text-2xl font-semibold font-mono mt-1">{totalVolume.toLocaleString()} <span className="text-sm font-normal text-muted-foreground">L / KG</span></p>
          </div>
          <div className="text-right">
            <p className="text-sm font-medium">Est. Gross</p>
            <p className="text-lg font-semibold font-mono mt-1">₹{totalGross.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          </div>
        </CardContent>
      </Card>

      {/* Dispensers */}
      <div className="space-y-4">
        {dispensers.map(dispenser => (
          <div key={dispenser.id} className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground bg-muted/50 px-3 py-1.5 rounded-md border border-border">
              {dispenser.name} ({dispenser.dispenserNumber})
            </h3>
            
            {dispenser.nozzles.map(nozzle => {
              const existingRecord = existingRecords.find(r => r.nozzleId === nozzle.id);
              const readOnly = existingRecord && existingRecord.status !== "Draft";
              
              const formEntry = formData[nozzle.id] || { opening: "", closing: "", quantity: "", rate: "", notes: "" };
              
              const numOpen = parseFloat(formEntry.opening);
              const numClose = parseFloat(formEntry.closing);
              const isClosingLower = !isNaN(numOpen) && !isNaN(numClose) && numClose < numOpen;
              const calculatedQty = (!isNaN(numOpen) && !isNaN(numClose)) ? Math.max(0, numClose - numOpen) : null;
              
              const finalQty = !isNaN(parseFloat(formEntry.quantity)) ? parseFloat(formEntry.quantity) : calculatedQty;
              const rate = parseFloat(formEntry.rate);
              const grossPreview = (finalQty !== null && !isNaN(rate)) ? finalQty * rate : null;

              return (
                <Card key={nozzle.id} className="border-border shadow-sm">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">Nozzle {nozzle.nozzleNumber}</span>
                          <Badge variant="outline" className="text-xs uppercase border-primary/30 bg-primary/5 text-primary">
                            <Fuel className="mr-1 h-3 w-3" />
                            {nozzle.fuelType.name}
                          </Badge>
                        </div>
                        {existingRecord && (
                          <div className="mt-2">
                            {/* @ts-expect-error StatusBadge accepts BunkOSStatus */}
                            <StatusBadge status={existingRecord.status} size="sm" />
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Opening Reading</Label>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="e.g. 125430.25"
                          value={formEntry.opening}
                          onChange={(e) => handleValueChange(nozzle.id, 'opening', e.target.value)}
                          disabled={readOnly || isMutating}
                          className="h-9 font-mono text-xs"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Closing Reading</Label>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="e.g. 125782.45"
                          value={formEntry.closing}
                          onChange={(e) => handleValueChange(nozzle.id, 'closing', e.target.value)}
                          disabled={readOnly || isMutating}
                          className={`h-9 font-mono text-xs ${isClosingLower ? "border-amber-500" : ""}`}
                        />
                        {isClosingLower && <p className="text-xs text-amber-500">Lower than opening</p>}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Quantity Dispensed</Label>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder={calculatedQty !== null ? calculatedQty.toFixed(2) : "0.00"}
                          value={formEntry.quantity}
                          onChange={(e) => handleValueChange(nozzle.id, 'quantity', e.target.value)}
                          disabled={readOnly || isMutating}
                          className="h-9 font-mono text-xs font-semibold"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Rate / Unit (₹)</Label>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="e.g. 96.72"
                          value={formEntry.rate}
                          onChange={(e) => handleValueChange(nozzle.id, 'rate', e.target.value)}
                          disabled={readOnly || isMutating}
                          className="h-9 font-mono text-xs"
                        />
                      </div>
                    </div>

                    {grossPreview !== null && (
                      <div className="rounded bg-muted/40 p-2 mt-2 text-xs flex items-center justify-between border">
                        <span className="text-muted-foreground">Gross Value:</span>
                        <span className="font-mono font-semibold text-foreground">
                          ₹{grossPreview.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ))}

        {dispensers.length === 0 && (
          <div className="text-center p-6 border rounded-lg border-dashed">
            <p className="text-sm text-muted-foreground">No dispensers found for this station.</p>
          </div>
        )}
      </div>

      {/* Actions Fixed Bottom */}
      {!isAllSubmitted && dispensers.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-card border-t shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-10 flex flex-col gap-2 sm:relative sm:bg-transparent sm:border-0 sm:shadow-none sm:p-0">
          <div className="flex gap-3">
            <Button 
              variant="outline" 
              className="flex-1"
              onClick={() => handleSaveAll(false)}
              disabled={isMutating}
            >
              {isMutating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Save Drafts
            </Button>
            <Button 
              className="flex-1"
              onClick={() => handleSaveAll(true)}
              disabled={isMutating}
            >
              {isMutating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
              Submit All
            </Button>
          </div>
          <Button variant="ghost" asChild className="w-full text-xs text-muted-foreground h-8">
            <Link href={ROUTES.ATTENDANT.SALES}>Continue to Sales & Payment →</Link>
          </Button>
        </div>
      )}
      
      {isAllSubmitted && (
         <div className="pt-4 flex justify-center">
            <Button variant="outline" asChild>
              <Link href={ROUTES.ATTENDANT.SALES}>Continue to Sales & Payment →</Link>
            </Button>
         </div>
      )}
    </div>
  );
}
