"use client";

import * as React from "react";
import { useMeterReadings } from "../hooks/useMeterReadings";
import { useAttendantShiftHistory } from "@/features/shifts/hooks/useAttendantShiftHistory";
import { AttendantShiftHistorySelector } from "@/features/shifts/components/AttendantShiftHistorySelector";
import { ShiftMeterReadingsFormData, MeterReading } from "@/types/meter-reading";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/status/StatusBadge";
import { AlertCircle, Save, CheckCircle2, ChevronLeft, ShieldAlert, Loader2, Clock, Lock } from "lucide-react";
import { format } from "date-fns";
import { ROUTES } from "@/lib/constants/routes";
import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

export function AttendantOpeningReadingsView() {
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

  const dispensers = currentShift ? getDispensersForStation(currentShift.stationId) : [];

  // Existing opening readings for this shift
  const existingReadings = React.useMemo(() => {
    if (!currentShift) return [];
    return readings.filter(r => r.shiftId === currentShift.id && r.readingType === "OPENING");
  }, [readings, currentShift]);

  // Sync form data with existing readings once loaded or shift changes
  React.useEffect(() => {
    if (existingReadings.length > 0) {
      const newFormData: Record<string, { value: string; notes: string }> = {};
      existingReadings.forEach(r => {
        newFormData[r.nozzleId] = {
          value: r.readingValue.toString(),
          notes: r.notes || ""
        };
      });
      setFormData(newFormData);
    } else {
      setFormData({});
    }
  }, [existingReadings, currentShift?.id]);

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

  const isAllVerified = existingReadings.length > 0 && existingReadings.every(r => r.status === "Verified");
  const isAllSubmitted = existingReadings.length > 0 && existingReadings.every(r => r.status === "Submitted" || r.status === "Under Verification" || r.status === "Verified");
  const anyReturned = existingReadings.some(r => r.status === "Returned");
  const returnedReadings = existingReadings.filter(r => r.status === "Returned");

  const totalNozzles = dispensers.reduce((acc, d) => acc + d.nozzles.length, 0);
  const filledNozzles = dispensers.reduce((acc, d) => {
    return acc + d.nozzles.filter(n => formData[n.id]?.value && !isNaN(Number(formData[n.id].value))).length;
  }, 0);

  const handleValueChange = (nozzleId: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [nozzleId]: { ...prev[nozzleId], value, notes: prev[nozzleId]?.notes || "" }
    }));
  };

  const handleSaveDraft = async () => {
    if (isReadOnly || !currentUserId || !activeShift) return;
    try {
      const payload: ShiftMeterReadingsFormData = {
        stationId: activeShift.stationId,
        shiftId: activeShift.id,
        readingType: "OPENING",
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
    } catch (e) {
      // Error is handled by hook
    }
  };

  const handleSubmit = async () => {
    if (isReadOnly || !currentUserId || !activeShift || filledNozzles < totalNozzles) return;
    try {
      // Save first
      const payload: ShiftMeterReadingsFormData = {
        stationId: activeShift.stationId,
        shiftId: activeShift.id,
        readingType: "OPENING",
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
      await submitShiftReadings(activeShift.id, "OPENING");
      
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (e) {
      // Error is handled by hook
    }
  };

  const isReadOnly = isHistorical || (isAllSubmitted && !anyReturned);

  return (
    <div className="space-y-6 max-w-lg mx-auto pb-20 select-none">
      {/* Header */}
      <div className="flex items-center gap-2 mb-2">
        <Button variant="ghost" size="icon" asChild className="h-8 w-8 shrink-0">
          <Link href={ROUTES.ATTENDANT.SHIFTS}>
            <ChevronLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Opening Meter Readings</h1>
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
          <AlertDescription>Your opening readings have been submitted for verification.</AlertDescription>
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
              className="h-full bg-primary transition-colors"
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
              const existingRecord = existingReadings.find(r => r.nozzleId === nozzle.id);
              const isReturned = existingRecord?.status === "Returned";
              
              return (
                <Card key={nozzle.id} className={`border-border shadow-sm ${isReturned ? "border-destructive/50 ring-1 ring-destructive/20" : ""}`}>
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">Nozzle {nozzle.nozzleNumber}</span>
                          <Badge variant="outline" className="text-xs uppercase">{nozzle.fuelType.name}</Badge>
                        </div>
                        {existingRecord && (
                          <div className="mt-1">
                            {/* @ts-expect-error StatusBadge uses BunkOSStatus */}
                            <StatusBadge status={existingRecord.status} size="sm" />
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="space-y-1.5">
                      <Label htmlFor={`reading-${nozzle.id}`} className="text-xs text-muted-foreground">Opening Reading (Litres)</Label>
                      <Input
                        id={`reading-${nozzle.id}`}
                        type="number"
                        step="0.01"
                        placeholder="e.g. 12345.67"
                        value={formData[nozzle.id]?.value || ""}
                        onChange={(e) => handleValueChange(nozzle.id, e.target.value)}
                        disabled={isReadOnly || isMutating}
                        className={isReturned ? "border-destructive focus-visible:ring-destructive" : ""}
                      />
                    </div>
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

      {/* Actions / Read-Only Notice */}
      {isHistorical ? (
        <div className="p-3 bg-muted/40 rounded-lg border border-border flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-muted-foreground shrink-0" />
            <span>Opening readings for shift <strong>{currentShift.shiftCode}</strong> are verified and archived.</span>
          </div>
          <Badge variant="outline" size="sm" className="font-mono text-xs">
            ARCHIVED
          </Badge>
        </div>
      ) : !isReadOnly ? (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-card border-t shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-10 flex gap-3 sm:relative sm:bg-transparent sm:border-0 sm:shadow-none sm:p-0">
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
      ) : null}
    </div>
  );
}
