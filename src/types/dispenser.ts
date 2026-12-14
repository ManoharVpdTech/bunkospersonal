import { BunkOSStatus } from "./common";

/**
 * Lightweight reference for fuel types assigned to nozzles.
 * Will connect to the Tank & Fuel Configuration module in later phases.
 */
export interface FuelTypeRef {
  id: string;
  name: string;
  code: string;
  badgeVariant: "petrol" | "diesel" | "premium" | "cng" | "lpg";
}

/**
 * Fuel Nozzle entity representing a physical dispensing nozzle.
 * Belongs strictly to a Dispenser and Station.
 */
export interface FuelNozzle {
  id: string;
  stationId: string;
  dispenserId: string;
  tankId?: string | null;
  nozzleNumber: string;
  fuelType: FuelTypeRef;
  status: BunkOSStatus;
  createdAt: string;
  updatedAt: string;
}

/**
 * Fuel Dispenser (Multi-Product Dispenser / DU) entity.
 * Belongs to a Station and contains variable number of nozzles.
 */
export interface FuelDispenser {
  id: string;
  stationId: string;
  dispenserNumber: string;
  name: string;
  makeModel?: string;
  operatingStatus: "Open" | "Closed" | "Maintenance";
  status: BunkOSStatus;
  nozzles: FuelNozzle[];
  nozzleCount: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Form payload for creating or updating a Dispenser.
 */
export interface DispenserFormData {
  dispenserNumber: string;
  name: string;
  makeModel?: string;
  operatingStatus: "Open" | "Closed" | "Maintenance";
  status: BunkOSStatus;
}

/**
 * Form payload for creating or updating a Nozzle.
 */
export interface NozzleFormData {
  nozzleNumber: string;
  fuelTypeId: string;
  tankId?: string | null;
  status: BunkOSStatus;
}

/**
 * Filter options for dispenser queries.
 */
export interface DispenserFilter {
  status?: BunkOSStatus | "ALL";
  search?: string;
}

/**
 * Aggregated metrics for dispenser and nozzle configuration.
 */
export interface DispenserSummaryMetrics {
  totalDispensers: number;
  activeDispensers: number;
  inactiveDispensers: number;
  totalNozzles: number;
  activeNozzles: number;
  inactiveNozzles: number;
}
