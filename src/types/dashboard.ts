import { BunkOSStatus } from "./common";

/**
 * Metric Trend Direction and percentage
 */
export interface DashboardMetricTrend {
  value: number; // e.g. 8.4
  trend: "up" | "down" | "neutral";
  label?: string; // e.g. "vs yesterday", "vs target"
}

/**
 * Common Dashboard KPI Metric Model
 */
export interface DashboardMetric {
  id: string;
  title: string;
  value: string;
  rawNumericValue?: number;
  secondaryValue?: string;
  unit?: string;
  trend?: DashboardMetricTrend;
  badge?: {
    text: string;
    variant: "default" | "success" | "warning" | "error" | "info" | "neutral";
  };
  iconName?: string;
}

/**
 * Dashboard Actionable Alert Item
 */
export interface DashboardAlert {
  id: string;
  title: string;
  description: string;
  severity: "critical" | "warning" | "info" | "success";
  category: "inventory" | "reconciliation" | "credit" | "compliance" | "maintenance" | "system";
  timestamp: string;
  actionLabel?: string;
  actionHref?: string;
  stationId?: string;
  stationName?: string;
}

/**
 * Dashboard Operational Activity Log Item
 */
export interface DashboardActivity {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  actorName: string;
  actorRole?: string;
  type: "delivery" | "shift_close" | "meter_entry" | "approval" | "credit_payment" | "calibration" | "audit";
  status?: BunkOSStatus;
  stationName?: string;
  meta?: Record<string, string | number>;
}

/**
 * Dashboard Chart Time Series Point
 */
export interface DashboardChartPoint {
  label: string; // e.g. "06:00", "Mon", "Jan"
  value: number;
  secondaryValue?: number;
  tertiaryValue?: number;
  formattedValue?: string;
  category?: string;
}

/**
 * Fuel Inventory Status Summary per Tank
 */
export interface TankInventorySummary {
  id: string;
  tankName: string;
  fuelGrade: string;
  capacityLitres: number;
  currentVolumeLitres: number;
  percentageFull: number;
  waterLevelMm: number;
  lastDipCm: number;
  lastMeasuredAt: string;
  status: "Normal" | "Low" | "Critical" | "In Decantation";
}

/**
 * Shift Summary for Managers and Attendants
 */
export interface ActiveShiftSummary {
  id: string;
  shiftCode: "Shift A" | "Shift B" | "Shift C";
  startTime: string;
  endTime?: string;
  managerName: string;
  attendantCount: number;
  activeNozzlesCount: number;
  totalFuelDispensedLitres: number;
  grossSalesAmount: number;
  cashCollectedAmount: number;
  upiCollectedAmount?: number;
  cardCollectedAmount?: number;
  digitalPaymentsAmount: number;
  creditSalesAmount: number;
  varianceAmount: number;
  lubricantSalesAmount?: number;
  status: BunkOSStatus;
}

/**
 * Pump Attendant Duty Assignment Summary
 */
export interface AttendantDutySummary {
  operatorId: string;
  operatorName: string;
  shiftCode: string;
  stationName: string;
  dispenserBay: string;
  assignedNozzles: Array<{
    id: string;
    nozzleName: string;
    fuelGrade: string;
    openingMeterReading: number;
    closingMeterReading?: number;
    salesVolumeLitres?: number;
    status: "Active" | "Pending Handover" | "Submitted" | "Verified";
  }>;
  totalCashCollected: number;
  totalUpiCollected: number;
  totalCardCollected: number;
  handoverSubmitted: boolean;
  handoverVerified: boolean;
}

/**
 * Station Performance Card for Dealer Overview
 */
export interface DealerStationPerformance {
  id: string;
  name: string;
  code: string;
  location: string;
  todayVolumeLitres: number;
  todayRevenue: number;
  dispenserCount: number;
  activeNozzles: number;
  varianceLitres: number;
  reconciliationStatus: BunkOSStatus;
  alertsCount: number;
}

// ========================================================
// ROLE SPECIFIC DASHBOARD ROOT CONTRACTS
// ========================================================

export interface DealerRevenueMetrics {
  totalRevenue: DashboardMetric;
  todayRevenue: DashboardMetric;
  monthRevenue: DashboardMetric;
  revenueGrowth: DashboardMetric;
}

export interface DealerSalesMetrics {
  grossSales: DashboardMetric;
  netCollections: DashboardMetric;
  transactionCount: DashboardMetric;
  averageSale: DashboardMetric;
  salesGrowth: DashboardMetric;
}

export interface DealerPaymentBreakdownItem {
  method: string;
  label: string;
  amount: number;
  percentage: number;
  transactionCount: number;
}

export interface DealerFuelRevenueItem {
  fuelType: string;
  code: string;
  revenue: number;
  volume: number;
  unit: string;
  percentage: number;
  ratePerUnit: number;
}

export interface DealerStationRevenueRanking {
  id: string;
  name: string;
  code: string;
  location: string;
  revenue: number;
  volumeLitres: number;
  transactionCount: number;
  revenueSharePercent: number;
  growthTrend: string;
  trendDirection: "up" | "down" | "neutral";
  reconciliationRate: number;
}

export interface DealerDashboardData {
  stationId?: string; // If filtered to specific station or all stations
  dateRange: string;
  metrics: {
    totalSales: DashboardMetric;
    fuelVolume: DashboardMetric;
    inventoryLevel: DashboardMetric;
    reconciliationRate: DashboardMetric;
    fleetKhataReceivables: DashboardMetric;
    complianceHealth: DashboardMetric;
  };
  revenueMetrics?: DealerRevenueMetrics;
  salesMetrics?: DealerSalesMetrics;
  paymentBreakdown?: DealerPaymentBreakdownItem[];
  fuelRevenueBreakdown?: DealerFuelRevenueItem[];
  stationRankings?: DealerStationRevenueRanking[];
  revenueAlerts?: DashboardAlert[];
  revenueTrendByRange?: {
    today: DashboardChartPoint[];
    sevenDays: DashboardChartPoint[];
    thirtyDays: DashboardChartPoint[];
  };
  salesTrend: DashboardChartPoint[];
  fuelVolumeByGrade: DashboardChartPoint[];
  tanksSummary: TankInventorySummary[];
  stationPerformances: DealerStationPerformance[];
  alerts: DashboardAlert[];
  recentActivities: DashboardActivity[];
  lastRefreshedAt: string;
}

export interface PaymentCollectionSummaryItem {
  id: string;
  shiftId: string;
  shiftCode: string;
  saleDate: string;
  scope: "Fuel" | "Lubricants" | "Shift";
  attendantId: string;
  attendantName: string;
  cashAmount: number;
  upiAmount: number;
  cardAmount: number;
  otherAmount: number;
  expectedAmount: number;
  recordedAmount: number;
  variance: number;
  status: string;
  notes?: string;
}

/**
 * 2. Station Manager Dashboard Data Contract (Operate + Verify + Reconcile)
 */
export interface ManagerDashboardData {
  stationId: string;
  stationName: string;
  activeShift: ActiveShiftSummary;
  metrics: {
    todaySales: DashboardMetric;
    fuelDispensed: DashboardMetric;
    openingDipStock: DashboardMetric;
    activeAttendants: DashboardMetric;
    cashReconciled: DashboardMetric;
    dipVariance: DashboardMetric;
  };
  hourlyDispenseTrend: DashboardChartPoint[];
  tanks: TankInventorySummary[];
  attendantRoster: Array<{
    operatorId: string;
    operatorName: string;
    bay: string;
    nozzles: string;
    openingSubmitted: boolean;
    closingSubmitted: boolean;
    cashCollected: number;
    cashAmount?: number;
    upiAmount?: number;
    cardAmount?: number;
    otherAmount?: number;
    status: BunkOSStatus;
  }>;
  paymentCollections?: PaymentCollectionSummaryItem[];
  alerts: DashboardAlert[];
  recentActivities: DashboardActivity[];
  lastRefreshedAt: string;
}

/**
 * 3. Pump Attendant / Operator Dashboard Data Contract (Record + Submit)
 */
export interface AttendantDashboardData {
  operatorId: string;
  operatorName: string;
  stationName: string;
  stationCode: string;
  currentShift: {
    shiftCode: string;
    timing: string;
    status: BunkOSStatus;
    elapsedTime: string;
  };
  dutyAssignment: AttendantDutySummary;
  metrics: {
    myVolumeDispensed: DashboardMetric;
    totalVehiclesServed: DashboardMetric;
    cashInHand: DashboardMetric;
    digitalSlipPayments: DashboardMetric;
  };
  recentSlips: Array<{
    id: string;
    time: string;
    fuelGrade: string;
    volumeLitres: number;
    amount: number;
    paymentMode: "Cash" | "UPI / QR" | "Card POS" | "Fleet Credit";
    vehicleNo?: string;
  }>;
  alerts: DashboardAlert[];
  lastRefreshedAt: string;
}

/**
 * 4. Control Plane / Super Admin Dashboard Data Contract (Platform Governance)
 */
export interface ControlDashboardData {
  metrics: {
    activeDealers: DashboardMetric;
    connectedStations: DashboardMetric;
    totalPlatformUsers: DashboardMetric;
    activeSubscriptions: DashboardMetric;
    dailyTelemetryEvents: DashboardMetric;
    openSupportIssues: DashboardMetric;
  };
  platformGrowthTrend: DashboardChartPoint[];
  subscriptionTierBreakdown: DashboardChartPoint[];
  recentDealers: Array<{
    id: string;
    orgName: string;
    ownerName: string;
    stationsCount: number;
    plan: "Enterprise" | "Standard" | "Starter";
    status: BunkOSStatus;
    joinedAt: string;
  }>;
  alerts: DashboardAlert[];
  auditLogs: DashboardActivity[];
  lastRefreshedAt: string;
}
