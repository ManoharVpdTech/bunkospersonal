import { FuelTypeRef } from "./dispenser";

/**
 * BunkOS Fuel Inventory Management Domain Types (Module 14)
 * Provides station-level visibility, tank-level stock monitoring, and physical inventory tracking.
 */

/**
 * Controlled stock health status based on capacity utilization and safety thresholds.
 */
export type StockStatus = "Normal" | "Low" | "Critical" | "Unavailable";

/**
 * Valid physical inventory movement types in accordance with PRD:
 * - RECEIPT: Inflow from tanker decantation / delivery (+)
 * - DISPENSING: Outflow from nozzle sales dispensing (-)
 * - ADJUSTMENT: Physical audit / calibration / density adjustment (+/-)
 */
export type InventoryMovementType = "RECEIPT" | "DISPENSING" | "ADJUSTMENT";

/**
 * Lifecycle states for physical stock adjustments.
 */
export type AdjustmentStatus = "Pending" | "Approved" | "Rejected";

/**
 * Controlled reasons for physical inventory adjustments.
 */
export type AdjustmentReason =
  | "DENSITY_VARIATION"
  | "TEMPERATURE_EXPANSION"
  | "TANK_CLEANING"
  | "CALIBRATION_TESTING"
  | "LEAKAGE_DRAIN"
  | "SURVEY_AUDIT_CORRECTION"
  | "OTHER";

/**
 * Core inventory position entity per Tank.
 * Implements the PRD formula:
 * Opening Stock + Fuel Received - Fuel Dispensed ± Approved Adjustments = Closing Stock
 */
export interface FuelInventory {
  id: string;
  stationId: string;
  tankId: string;
  fuelType: FuelTypeRef;
  openingStock: number; // Volume at shift/period start in Litres
  fuelReceived: number; // Cumulative tanker deliveries (+) in Litres
  fuelDispensed: number; // Cumulative dispensing sales (-) in Litres
  adjustments: number; // Approved physical adjustments (+/-) in Litres
  closingStock: number; // Informational / calculated stock position in Litres
  tankCapacity: number; // Total nominal safe capacity in Litres
  availableCapacity: number; // Remaining headspace in Litres (capacity - closingStock)
  stockLevelPercentage: number; // closingStock / tankCapacity * 100
  stockStatus: StockStatus;
  lastUpdatedAt: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Immutable audit ledger representing physical stock movements into/out of tanks.
 */
export interface InventoryMovement {
  id: string;
  stationId: string;
  tankId: string;
  fuelType: FuelTypeRef;
  movementType: InventoryMovementType;
  quantity: number; // Positive for Received (+), Negative for Dispensed (-), +/- for Adjustment
  unit: "Litres" | "KG";
  referenceType?: "FUEL_RECEIPT" | "FUEL_DISPENSING" | "SHIFT" | "MANUAL_ADJUSTMENT";
  referenceId?: string; // ID of delivery / shift / dispensing / adjustment
  reason?: string;
  notes?: string;
  recordedBy: string; // User ID
  recordedAt: string;
  status: "Completed" | "Pending" | "Approved" | "Rejected";
  createdAt: string;
}

/**
 * Formal request entity for stock adjustment requiring operational approval.
 */
export interface InventoryAdjustmentRequest {
  id: string;
  stationId: string;
  tankId: string;
  fuelType: FuelTypeRef;
  adjustmentQuantity: number; // Positive (+) or Negative (-) in Litres
  reason: AdjustmentReason;
  notes: string;
  status: AdjustmentStatus;
  requestedBy: string; // User ID
  requestedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  createdAt: string;
}

/**
 * Form payload for submitting a new inventory adjustment request.
 */
export interface InventoryAdjustmentFormData {
  stationId: string;
  tankId: string;
  adjustmentQuantity: number;
  reason: AdjustmentReason;
  notes: string;
}

/**
 * Filter parameters for fuel inventory queries.
 */
export interface InventoryFilter {
  stationId?: string | "ALL";
  tankId?: string | "ALL";
  fuelTypeId?: string | "ALL";
  stockStatus?: StockStatus | "ALL";
  search?: string;
}

/**
 * Filter parameters for stock movement queries.
 */
export interface MovementFilter {
  stationId?: string | "ALL";
  tankId?: string | "ALL";
  fuelTypeId?: string | "ALL";
  movementType?: InventoryMovementType | "ALL";
  search?: string;
}

/**
 * Aggregated summary metrics for inventory dashboard.
 */
export interface InventorySummaryMetrics {
  totalFuelStock: number; // Litres
  totalCapacity: number; // Litres
  totalFuelReceived: number; // Litres
  totalFuelDispensed: number; // Litres
  lowStockTanksCount: number;
  criticalStockTanksCount: number;
  pendingAdjustmentsCount: number;
}

/**
 * Sort options for inventory table.
 */
export type InventorySortField =
  | "tankId"
  | "fuelType"
  | "closingStock"
  | "stockLevelPercentage"
  | "tankCapacity"
  | "stockStatus"
  | "lastUpdatedAt";

export type InventorySortDirection = "asc" | "desc";

export interface DailyTankDipItem {
  tankId: string;
  tankNumber: string;
  tankName: string;
  dipLevelCm: number;
  measuredVolumeLitres: number;
  waterLevelMm: number;
}

export interface DailyPumpReadingItem {
  dispenserId: string;
  dispenserNumber: string;
  dispenserName: string;
  nozzleId: string;
  nozzleNumber: string;
  openingReading: number;
  closingReading: number;
  meterSales: number;
  pumpTesting: number;
  actualSales: number;
}

export interface DailyFuelRegisterEntry {
  id: string;
  stationId: string;
  fuelType: FuelTypeRef;
  fuelTypeCode: string;
  registerDate: string; // YYYY-MM-DD
  openingStock: number;
  receiptsLitres: number;
  totalAvailable: number;
  meterSalesLitres: number;
  pumpTestingLitres: number;
  actualSalesLitres: number;
  closingStock: number;
  totalDipStock: number;
  variationLitres: number;
  waterDipMm: number;
  tankDips: DailyTankDipItem[];
  pumpReadings: DailyPumpReadingItem[];
  remarks?: string | null;
  createdAt?: string;
  updatedAt?: string;
}
