export type LubricantCategory =
  | "Engine Oils"
  | "Gear & Transmission Fluids"
  | "Coolants & Brake Fluids"
  | "Grease"
  | "Emission & Maintenance Fluids";

export type LubricantUnitKind =
  | "packets"
  | "bottles"
  | "cans"
  | "jars"
  | "buckets"
  | "ml"
  | "L"
  | "g"
  | "kg";

export type LubricantNetUnit = "ml" | "L" | "g" | "kg";

export type LubricantSaleStatus = "Draft" | "Submitted" | "Verified" | "Returned";

export interface LubricantPackOption {
  id: string;
  label: string;
  unitKind: LubricantUnitKind;
  unitLabel: string;
  /** Net quantity per single unit (e.g. 20 for 20ml pouch, 1000 for 1L bottle, 500 for 500g jar) */
  netQuantity: number;
  netUnit: LubricantNetUnit;
  /** Base equivalent in ml (for liquids) or g (for grease) per 1 unit entered */
  baseQuantity: number;
  baseUnit: "ml" | "g";
  defaultRate: number;
}

export interface LubricantProduct {
  id: string;
  name: string;
  category: LubricantCategory;
  subCategory: string;
  gradeOrVariant: string;
  baseType?: "Mineral" | "Semi-Synthetic" | "Full Synthetic" | "Concentrate" | "Ready-to-Use Premix";
  vehicleApplication: string;
  packOptions: LubricantPackOption[];
  defaultPackId: string;
}

export interface LubricantCatalogInput {
  id?: string;
  name: string;
  category: LubricantCategory;
  subCategory: string;
  gradeOrVariant: string;
  vehicleApplication: string;
  packLabel: string;
  unitKind: LubricantUnitKind;
  unitLabel: string;
  netQuantity: number;
  netUnit: LubricantNetUnit;
  defaultRate: number;
  packOptions?: LubricantPackOption[];
}

export interface LubricantSaleEntry {
  id: string;
  stationId: string;
  shiftId: string;
  shiftCode: string;
  saleDate: string; // YYYY-MM-DD
  attendantId: string;
  attendantName: string;
  productId: string;
  productName: string;
  category: LubricantCategory;
  subCategory: string;
  gradeOrVariant: string;
  packOptionId: string;
  packLabel: string;
  unitKind: LubricantUnitKind;
  unitLabel: string;
  /** Opening physical stock at shift start */
  openingQty: number;
  /** Closing physical stock at shift end (must be <= openingQty) */
  closingQty: number;
  /** Quantity sold during shift (openingQty - closingQty) */
  soldQty: number;
  /** Net volume/weight per unit in baseUnit (ml or g) */
  basePerUnit: number;
  baseUnit: "ml" | "g";
  /** Total net volume/weight sold in baseUnit (ml or g) */
  totalBaseQuantity: number;
  unitRate: number;
  totalAmount: number;
  notes?: string;
  status: LubricantSaleStatus;
  createdAt: string;
  updatedAt: string;
  submittedAt?: string;
  verifiedAt?: string;
  verifiedBy?: string;
  managerNotes?: string;
}

export interface LubricantSaleInput {
  stationId: string;
  shiftId: string;
  shiftCode: string;
  saleDate: string;
  attendantId: string;
  attendantName: string;
  productId: string;
  productName?: string;
  category?: LubricantCategory;
  subCategory?: string;
  gradeOrVariant?: string;
  packOptionId: string;
  packLabel?: string;
  unitKind?: LubricantUnitKind;
  unitLabel?: string;
  basePerUnit?: number;
  baseUnit?: "ml" | "g";
  openingQty: number;
  closingQty: number;
  unitRate?: number;
  notes?: string;
  status?: LubricantSaleStatus;
}

export interface LubricantFilter {
  stationId?: string;
  shiftId?: string;
  category?: LubricantCategory | "ALL";
  status?: LubricantSaleStatus | "ALL";
  saleDate?: string;
  attendantId?: string;
  search?: string;
}

export interface LubricantSummaryMetrics {
  totalEntries: number;
  totalOpeningQty: number;
  totalClosingQty: number;
  totalSoldQty: number;
  totalLiquidMl: number;
  totalGreaseGrams: number;
  totalPacketsSold: number;
  totalRevenue: number;
  pendingVerificationCount: number;
  verifiedCount: number;
  returnedCount: number;
  draftCount: number;
  categoryTotals: Record<LubricantCategory, { units: number; revenue: number }>;
}
