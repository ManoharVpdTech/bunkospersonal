"use client";

import * as React from "react";
import { useMeterReadings } from "../hooks/useMeterReadings";
import { useAttendantShiftHistory } from "@/features/shifts/hooks/useAttendantShiftHistory";
import { AttendantShiftHistorySelector } from "@/features/shifts/components/AttendantShiftHistorySelector";
import { ShiftMeterReadingsFormData } from "@/types/meter-reading";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/status/StatusBadge";
import { AlertCircle, Save, CheckCircle2, ChevronLeft, ShieldAlert, Loader2, Clock, AlertTriangle } from "lucide-react";
import { ROUTES } from "@/lib/constants/routes";
import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

export function AttendantClosingReadingsView() {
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
    readings, 
    getDispensersForStation, 
    saveShiftReadings,
    submitShiftReadings,
    isMutating,
    isLoading: readingsLoading,
    error,
    currentUserId,
  } = useMeterReadings();

  const isLoading = shiftsLoading || readingsLoading;
  const currentShift = selectedShift || activeShift;

  const [formData, setFormData] = React.useState<Record<string, { value: string; notes: string }>>({});
  const [saveSuccess, setSaveSuccess] = React.useState<boolean>(false);
  const [validationError, setValidationError] = React.useState<string | null>(null);

  const dispensers = currentShift ? getDispensersForStation(currentShift.stationId) : [];

  // Existing opening readings for this shift
  const openingReadings = React.useMemo(() => {
    if (!currentShift) return [];
    return readings.filter(r => r.shiftId === currentShift.id && r.readingType === "OPENING");
  }, [readings, currentShift]);

  // Existing closing readings for this shift
  const closingReadings = React.useMemo(() => {
    if (!currentShift) return [];
    return readings.filter(r => r.shiftId === currentShift.id && r.readingType === "CLOSING");
  }, [readings, currentShift]);

  // Sync form data with existing closing readings — reset on shift change
  React.useEffect(() => {
    React.startTransition(() => {
      if (closingReadings.length > 0) {
        const newFormData: Record<string, { value: string; notes: string }> = {};
        closingReadings.forEach(r => {
          newFormData[r.nozzleId] = {
            value: r.readingValue.toString(),
            notes: r.notes || ""
          };
        });
        setFormData(newFormData);
      } else {
        setFormData({});
      }
    });
  }, [closingReadings, currentShift?.id]);

  if (isLoading) {
    return (
      <div className="space-y-4 max-w-lg mx-auto animate-pulse">
        <div className="h-40 bg-card rounded-lg border border-border"></div>
        <div className="h-64 bg-card rounded-lg border border-border"></div>
      </div>
    );
  }

  if (!currentShift) {
    return (
      <div className="max-w-lg mx-auto space-y-4">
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
              You do not have an active shift. Select a historical shift above to inspect past closing readings.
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
      <div className="max-w-lg mx-auto space-y-4">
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
              Your shift is scheduled to begin at {currentShift.startTime}. Closing readings will be available at the end of the shift.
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

  const isAllSubmitted = closingReadings.length > 0 && closingReadings.every(r => r.status === "Submitted" || r.status === "Under Verification" || r.status === "Verified");
  const anyReturned = closingReadings.some(r => r.status === "Returned");
  const returnedReadings = closingReadings.filter(r => r.status === "Returned");

  const totalNozzles = dispensers.reduce((acc, d) => acc + d.nozzles.length, 0);
  const filledNozzles = dispensers.reduce((acc, d) => {
    return acc + d.nozzles.filter(n => formData[n.id]?.value && !isNaN(Number(formData[n.id].value))).length;
  }, 0);

  const isReadOnly = isHistorical || (isAllSubmitted && !anyReturned);

  const handleValueChange = (nozzleId: string, value: string) => {
    setValidationError(null);
    setFormData(prev => ({
      ...prev,
      [nozzleId]: { ...prev[nozzleId], value, notes: prev[nozzleId]?.notes || "" }
    }));
  };

  const validateReadings = (): boolean => {
    for (const d of dispensers) {
      for (const n of d.nozzles) {
        const closingValStr = formData[n.id]?.value;
        if (!closingValStr) continue;

        const closingVal = Number(closingValStr);
        if (isNaN(closingVal)) {
          setValidationError(`Invalid reading for Nozzle ${n.nozzleNumber}.`);
          return false;
        }
        if (closingVal < 0) {
          setValidationError(`Closing reading for Nozzle ${n.nozzleNumber} cannot be negative.`);
          return false;
        }

        const openingRec = openingReadings.find(r => r.nozzleId === n.id);
        if (openingRec && openingRec.readingValue !== undefined) {
          if (closingVal < openingRec.readingValue) {
            setValidationError(`Closing reading for Nozzle ${n.nozzleNumber} cannot be lower than the opening reading (${openingRec.readingValue}).`);
            return false;
          }
        }
      }
    }
    return true;
  };

  const handleSaveDraft = async () => {
    if (isHistorical || !currentUserId) return;
    setValidationError(null);
    
    if (!validateReadings()) return;

    try {
      const payload: ShiftMeterReadingsFormData = {
        stationId: currentShift.stationId,
        shiftId: currentShift.id,
        readingType: "CLOSING",
        recordedBy: currentUserId,
        status: "Draft",
        entries: Object.entries(formData).map(([nozzleId, data]) => {
          const dispenser = dispensers.find(d => d.nozzles.some(n => n.id === nozzleId));
          return {
            dispenserId: dispenser?.id || "",
            nozzleId,
            readingValue: Number(data.value),
            notes: data.notes
          };
        }).filter(e => !isNaN(e.readingValue) && e.dispenserId)
      };
      
      await saveShiftReadings(payload);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (e: unknown) {
      setValidationError((e instanceof Error ? e.message : null) || "Failed to save drafts.");
    }
  };

  const handleSubmit = async () => {
    if (isHistorical || !currentUserId || filledNozzles < totalNozzles) return;
    setValidationError(null);

    if (!validateReadings()) return;

    try {
      const payload: ShiftMeterReadingsFormData = {
        stationId: currentShift.stationId,
        shiftId: currentShift.id,
        readingType: "CLOSING",
        recordedBy: currentUserId,
        status: "Submitted",
        entries: Object.entries(formData).map(([nozzleId, data]) => {
          const dispenser = dispensers.find(d => d.nozzles.some(n => n.id === nozzleId));
          return {
            dispenserId: dispenser?.id || "",
            nozzleId,
            readingValue: Number(data.value),
            notes: data.notes
          };
        }).filter(e => !isNaN(e.readingValue) && e.dispenserId)
      };
      
      await saveShiftReadings(payload);
      await submitShiftReadings(currentShift.id, "CLOSING");
      
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (e: unknown) {
      setValidationError((e instanceof Error ? e.message : null) || "Failed to submit readings.");
    }
  };

  return (
    <div className="space-y-6 max-w-lg mx-auto pb-20">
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
          <Link href={ROUTES.ATTENDANT.SHIFTS}>
            <ChevronLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-xl font-bold tracking-tight">Closing Readings</h1>
          <p className="text-xs text-muted-foreground">{currentShift.name} ({currentShift.shiftCode}) • {currentShift.shiftDate}</p>
        </div>
      </div>

      {(error || validationError) && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error || validationError}</AlertDescription>
        </Alert>
      )}

      {saveSuccess && (
        <Alert className="bg-emerald-50 text-emerald-900 border-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <AlertTitle>Success</AlertTitle>
          <AlertDescription>Readings saved successfully.</AlertDescription>
        </Alert>
      )}

      {anyReturned && (
        <Alert variant="destructive">
          <ShieldAlert className="h-4 w-4" />
          <AlertTitle>Returned for Correction</AlertTitle>
          <AlertDescription className="text-xs mt-1">
            <ul className="list-disc pl-4 space-y-1">
              {returnedReadings.map(r => (
                <li key={r.id}>Nozzle {r.nozzleId}: {r.returnReason || "Please verify reading."}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {isAllSubmitted && !anyReturned && (
        <Alert className="bg-blue-50 text-blue-900 border-blue-200">
          <CheckCircle2 className="h-4 w-4 text-blue-600" />
          <AlertTitle>Submitted</AlertTitle>
          <AlertDescription>Your closing readings have been submitted. Shift submission will complete the process.</AlertDescription>
        </Alert>
      )}

      {/* Progress Summary */}
      <Card className="border-border shadow-sm">
        <CardContent className="p-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Progress</p>
            <p className="text-xs text-muted-foreground">{filledNozzles} of {totalNozzles} readings entered</p>
          </div>
          <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
            <div 
              className="h-full bg-primary transition-all" 
              style={{ width: `${totalNozzles > 0 ? (filledNozzles / totalNozzles) * 100 : 0}%` }} 
            />
          </div>
        </CardContent>
      </Card>

      {/* Nozzles list */}
      <div className="space-y-4">
        {dispensers.map(dispenser => (
          <div key={dispenser.id} className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground bg-muted/50 px-3 py-1.5 rounded-md border border-border">
              {dispenser.name} ({dispenser.dispenserNumber})
            </h3>
            
            {dispenser.nozzles.map(nozzle => {
              const existingRecord = closingReadings.find(r => r.nozzleId === nozzle.id);
              const openingRecord = openingReadings.find(r => r.nozzleId === nozzle.id);
              const isNozzleReturned = existingRecord?.status === "Returned";
              
              const closingValStr = formData[nozzle.id]?.value || "";
              const closingVal = parseFloat(closingValStr);
              const openingVal = openingRecord?.readingValue;
              const hasOpening = openingVal !== undefined;
              
              const estimatedQty = (hasOpening && !isNaN(closingVal) && closingVal >= openingVal) 
                ? (closingVal - openingVal) 
                : null;
              
              const isLower = hasOpening && !isNaN(closingVal) && closingVal < openingVal;

              return (
                <Card key={nozzle.id} className={`border-border shadow-sm ${isNozzleReturned ? "border-destructive/50 ring-1 ring-destructive/20" : isLower ? "border-amber-400/50" : ""}`}>
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold">Nozzle {nozzle.nozzleNumber}</span>
                          <Badge variant="outline" className="text-[10px] uppercase">{nozzle.fuelType.name}</Badge>
                        </div>
                        {existingRecord && (
                          <div className="mt-1">
                            {/* @ts-expect-error StatusBadge uses BunkOSStatus */}
                            <StatusBadge status={existingRecord.status} size="sm" />
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Opening Reading</Label>
                        <div className="h-9 px-3 py-2 border rounded-md bg-muted/40 font-mono text-xs text-muted-foreground flex items-center">
                          {hasOpening ? openingVal.toFixed(2) : "N/A"}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor={`reading-${nozzle.id}`} className="text-xs text-muted-foreground">Closing Reading</Label>
                        <Input
                          id={`reading-${nozzle.id}`}
                          type="number"
                          step="0.01"
                          placeholder="e.g. 12543.67"
                          value={formData[nozzle.id]?.value || ""}
                          onChange={(e) => handleValueChange(nozzle.id, e.target.value)}
                          disabled={isReadOnly || isMutating}
                          className={`h-9 font-mono text-xs font-semibold ${isNozzleReturned ? "border-destructive focus-visible:ring-destructive" : isLower ? "border-amber-500 focus-visible:ring-amber-500" : ""}`}
                        />
                        {isLower && (
                          <p className="text-[10px] text-amber-600 flex items-center gap-0.5 mt-0.5">
                            <AlertTriangle className="h-3 w-3" /> Lower than opening
                          </p>
                        )}
                      </div>
                    </div>

                    {estimatedQty !== null && (
                      <div className="rounded bg-muted/40 p-2 mt-3 text-xs flex items-center justify-between border">
                        <span className="text-muted-foreground">Estimated Dispensed:</span>
                        <span className="font-mono font-bold text-foreground">
                          {estimatedQty.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {nozzle.fuelType.code === "CNG" ? "KG" : "L"}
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
      {!isReadOnly && (
        <div className="space-y-3">
          {validationError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{validationError}</AlertDescription>
            </Alert>
          )}
          <div className="fixed bottom-0 left-0 right-0 p-4 bg-background/80 backdrop-blur-md border-t shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-10 flex gap-3 flex-col sm:relative sm:bg-transparent sm:border-0 sm:shadow-none sm:p-0">
            <div className="flex gap-3">
              <Button 
                variant="outline" 
                className="flex-1"
                onClick={handleSaveDraft}
                disabled={isMutating || filledNozzles === 0}
              >
                {isMutating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Save Draft
              </Button>
              <Button 
                className="flex-1"
                onClick={handleSubmit}
                disabled={isMutating || filledNozzles < totalNozzles}
              >
                {isMutating ? <Loader2 className="h-4 w-4 animate-spin" /> : "Submit All"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {isReadOnly && (
         <div className="pt-4 flex justify-center">
            <Button variant="outline" asChild>
              <Link href={ROUTES.ATTENDANT.SHIFTS}>Return to My Shift</Link>
            </Button>
         </div>
      )}
    </div>
  );
}
