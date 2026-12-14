/**
 * BunkOS Meter Reading Domain Types
 * Defines the nozzle-level meter reading entities, opening/closing reading workflows,
 * lifecycle statuses, and query filters.
 */

/**
 * Lifecycle status of a meter reading submission.
 * Follows the operational workflow:
 * Draft -> Submitted -> Under Verification -> Verified
 * (with Returned allowing attendant correction)
 */
export type MeterReadingStatus =
  | "Draft"
  | "Submitted"
  | "Under Verification"
  | "Verified"
  | "Returned";

/**
 * Type of meter reading recorded on a dispenser nozzle.
 */
export type MeterReadingType = "OPENING" | "CLOSING";

/**
 * Atomic domain entity representing a single nozzle meter reading.
 * Belongs strictly to: Station -> Shift -> Dispenser -> Nozzle.
 */
export interface MeterReading {
  id: string;
  stationId: string;
  shiftId: string;
  dispenserId: string;
  nozzleId: string;
  readingType: MeterReadingType;
  readingValue: number;
  pumpTestingLitres?: number;
  recordedAt: string;
  recordedBy: string; // Attendant user ID
  status: MeterReadingStatus;
  verifiedBy?: string; // Manager user ID
  verifiedAt?: string;
  notes?: string;
  returnReason?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Value entry for a specific nozzle when capturing shift readings.
 */
export interface NozzleReadingEntry {
  dispenserId: string;
  nozzleId: string;
  nozzleNumber: string;
  fuelTypeCode: string;
  fuelTypeName: string;
  readingValue: number | "";
  notes?: string;
}

/**
 * Form payload for batch saving or submitting nozzle meter readings for a shift.
 */
export interface ShiftMeterReadingsFormData {
  stationId: string;
  shiftId: string;
  readingType: MeterReadingType;
  recordedBy: string;
  status: "Draft" | "Submitted";
  entries: {
    dispenserId: string;
    nozzleId: string;
    readingValue: number;
    pumpTestingLitres?: number;
    notes?: string;
  }[];
}

/**
 * Filter parameters for querying meter reading logs.
 */
export interface MeterReadingFilter {
  stationId?: string | "ALL";
  shiftId?: string | "ALL";
  readingType?: MeterReadingType | "ALL";
  status?: MeterReadingStatus | "ALL";
  date?: string; // YYYY-MM-DD
  fuelTypeId?: string | "ALL";
  dispenserId?: string | "ALL";
  search?: string;
}

/**
 * Summary metrics for meter readings overview.
 */
export interface MeterReadingSummaryMetrics {
  totalReadings: number;
  pendingVerification: number;
  verified: number;
  returned: number;
  openingReadings: number;
  closingReadings: number;
}

/**
 * Sorting options for meter reading listings.
 */
export type MeterReadingSortField =
  | "recordedAt"
  | "stationId"
  | "shiftId"
  | "readingType"
  | "readingValue"
  | "status";

export type MeterReadingSortDirection = "asc" | "desc";
