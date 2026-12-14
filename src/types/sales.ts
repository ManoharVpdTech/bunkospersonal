import { FuelTypeRef } from "./dispenser";

/**
 * BunkOS Sales & Payment Reconciliation Domain Types (Module 13)
 * Connects operational fuel dispensing with financial reconciliation per shift.
 */

/**
 * Supported payment methods for retail fuel sales.
 */
export type PaymentMethod = "CASH" | "UPI" | "CARD" | "OTHER";

/**
 * Lifecycle status of a sales / payment reconciliation record.
 * Follows the workflow:
 * Draft -> Submitted -> Under Reconciliation -> Reconciled (with Returned for corrections)
 */
export type ReconciliationStatus =
  | "Draft"
  | "Submitted"
  | "Under Reconciliation"
  | "Reconciled"
  | "Returned";

/**
 * Itemized breakdown of payment collections by tender method.
 */
export interface PaymentBreakdownItem {
  method: PaymentMethod;
  amount: number;
  transactionCount?: number;
  transactionRef?: string;
  notes?: string;
}

/**
 * Atomic domain entity representing a shift sale record per fuel type / nozzle.
 */
export interface SaleRecord {
  id: string;
  stationId: string;
  shiftId: string;
  fuelType: FuelTypeRef;
  dispenserId?: string;
  nozzleId?: string;
  fuelDispensingRecordId?: string;
  quantity: number; // Volume sold in Litres / KG
  unit: "Litres" | "KG";
  ratePerUnit: number; // Reference fuel rate (e.g. INR 96.72)
  amount: number; // Informational total: quantity * ratePerUnit
  paymentMethod: PaymentMethod;
  recordedBy: string; // Attendant user ID
  recordedAt: string;
  status: ReconciliationStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Shift-Level Payment Reconciliation Entity.
 * Aggregates expected sales from dispensed fuel against recorded collections.
 */
export interface PaymentReconciliation {
  id: string;
  stationId: string;
  shiftId: string;
  expectedAmount: number; // Computed expected sales from dispensed quantities
  recordedAmount: number; // Total collections recorded across payment methods
  variance: number; // recordedAmount - expectedAmount (+ surplus, - shortage)
  paymentBreakdown: PaymentBreakdownItem[];
  salesRecordIds: string[];
  status: ReconciliationStatus;
  recordedBy: string; // Attendant user ID
  reconciledBy?: string; // Manager user ID
  reconciledAt?: string;
  returnReason?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ShiftReconciliationGroup {
  shiftId: string;
  stationId: string;
  fuelRec: PaymentReconciliation | null;
  lubricantsRec: PaymentReconciliation | null;
  records: PaymentReconciliation[];
  expectedAmount: number;
  recordedAmount: number;
  variance: number;
  aggregateStatus: ReconciliationStatus;
  recordedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ShiftExpectedBreakdown {
  shiftId: string;
  stationId: string | null;
  fuelExpected: number;
  lubricantsExpected: number;
  totalExpected: number;
  lubricantsCount: number;
  nozzlesCalculated: number;
}

/**
 * Form payload for submitting shift sales and payment collection.
 */
export interface SalesFormData {
  stationId: string;
  shiftId: string;
  scope?: "fuel" | "lubricants";
  expectedAmount?: number;
  cashAmount: number;
  upiAmount: number;
  cardAmount: number;
  otherAmount?: number;
  notes?: string;
  status: "Draft" | "Submitted";
  /** Attachments/receipts for each payment method */
  attachments?: {
    cash?: string; // file URL or base64 string
    upi?: string;
    card?: string;
    other?: string;
  };
}

/**
 * Filter parameters for querying sales and reconciliations.
 */
export interface SalesFilter {
  stationId?: string | "ALL";
  shiftId?: string | "ALL";
  status?: ReconciliationStatus | "ALL";
  fuelTypeId?: string | "ALL";
  paymentMethod?: PaymentMethod | "ALL";
  date?: string; // YYYY-MM-DD
  search?: string;
}

/**
 * Summary metrics for sales and reconciliation overview.
 */
export interface SalesSummaryMetrics {
  totalSalesAmount: number;
  totalCollectedAmount: number;
  totalVariance: number;
  pendingReconciliation: number;
  reconciled: number;
  returned: number;
  varianceCases: number;
}

/**
 * Sorting options for sales listings.
 */
export type SalesSortField =
  | "recordedAt"
  | "stationId"
  | "shiftId"
  | "amount"
  | "expectedAmount"
  | "recordedAmount"
  | "variance"
  | "status";

export type SalesSortDirection = "asc" | "desc";
