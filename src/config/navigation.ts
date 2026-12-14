import React from "react";
import {
  LayoutDashboard,
  ClipboardCheck,
  Fuel,
  Gauge,
  Receipt,
  Truck,
  CreditCard,
  FileCheck2,
  Wrench,
  BarChart3,
  Users,
  Settings,
  Building2,
  Layers,
  ShieldAlert,
  Headphones,
  Sliders,
  Clock,
  Bell,
  CheckSquare,
  Ruler,
  IndianRupee,
  MessageSquare,
} from "lucide-react";
import { UserRole, AppPlane } from "@/types/common";
import { ROUTES } from "@/lib/constants/routes";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  group: string;
  allowedRoles: UserRole[];
  plane: AppPlane;
  badge?: string | number;
  badgeVariant?: "default" | "success" | "warning" | "destructive" | "info" | "neutral";
  exact?: boolean;
  children?: NavItem[];
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

/**
 * Master Registry of all BunkOS Navigation Items
 * Roles strictly adhere to PRD responsibilities:
 * - Dealer / Owner: Monitor + Analyze + Control
 * - Station Manager: Operate + Verify + Reconcile
 * - Pump Attendant / Operator: Record + Submit
 * - Control Plane: Platform Administration & Governance
 */
export const BUNKOS_NAVIGATION_ITEMS: NavItem[] = [
  // ==========================================
  // ==========================================
  // WEB PLANE: DEALER / OWNER (Monitor + Analyze + Control)
  // ==========================================
  {
    id: "dealer-dashboard",
    label: "Overview",
    href: ROUTES.DEALER.DASHBOARD,
    icon: LayoutDashboard,
    group: "Overview",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
    exact: true,
  },
  {
    id: "dealer-notifications",
    label: "Notifications & Alerts",
    href: ROUTES.DEALER.NOTIFICATIONS,
    icon: Bell,
    group: "Overview",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },

  // --- REVENUE & SALES ---
  {
    id: "dealer-sales",
    label: "Sales",
    href: ROUTES.DEALER.SALES,
    icon: Receipt,
    group: "Revenue & Sales",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },
  {
    id: "dealer-reports",
    label: "Revenue / Reports",
    href: ROUTES.DEALER.REPORTS,
    icon: Layers,
    group: "Revenue & Sales",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },
  {
    id: "dealer-analytics",
    label: "Analytics",
    href: ROUTES.DEALER.ANALYTICS,
    icon: BarChart3,
    group: "Revenue & Sales",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },

  // --- FINANCE ---
  {
    id: "dealer-reconciliation",
    label: "Payments / Reconciliation",
    href: ROUTES.DEALER.SALES,
    icon: CheckSquare,
    group: "Finance",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },
  {
    id: "dealer-credit",
    label: "Credit & Receivables",
    href: ROUTES.DEALER.CREDIT,
    icon: CreditCard,
    group: "Finance",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },

  // --- BUSINESS ---
  {
    id: "dealer-stations",
    label: "Stations",
    href: ROUTES.DEALER.STATIONS,
    icon: Building2,
    group: "Business",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },
  {
    id: "dealer-users",
    label: "Users",
    href: ROUTES.DEALER.USERS,
    icon: Users,
    group: "Business",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },
  {
    id: "dealer-suppliers",
    label: "Fuel Suppliers",
    href: ROUTES.DEALER.SUPPLIERS,
    icon: Truck,
    group: "Business",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },

  // --- ADMINISTRATION ---
  {
    id: "dealer-compliance",
    label: "Compliance",
    href: ROUTES.DEALER.COMPLIANCE,
    icon: FileCheck2,
    group: "Administration",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },
  {
    id: "dealer-maintenance",
    label: "Maintenance",
    href: ROUTES.DEALER.MAINTENANCE,
    icon: Wrench,
    group: "Administration",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },
  {
    id: "dealer-audit",
    label: "Audit",
    href: ROUTES.DEALER.AUDIT,
    icon: ClipboardCheck,
    group: "Administration",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },
  {
    id: "dealer-settings",
    label: "Settings",
    href: ROUTES.DEALER.SETTINGS,
    icon: Settings,
    group: "Administration",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },

  // ==========================================
  // WEB PLANE: STATION MANAGER (Operate + Verify + Reconcile)
  // Streamlined to real-world daily petrol bunk workflows
  // ==========================================
  {
    id: "manager-dashboard",
    label: "Station Dashboard",
    href: ROUTES.MANAGER.DASHBOARD,
    icon: LayoutDashboard,
    group: "Overview",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
    exact: true,
  },
  {
    id: "manager-verification",
    label: "Verification & Exceptions",
    href: ROUTES.MANAGER.VERIFICATION,
    icon: CheckSquare,
    group: "Overview",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-shifts",
    label: "Shift Operations",
    href: ROUTES.MANAGER.SHIFTS,
    icon: Clock,
    group: "Forecourt & Stock",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
    badge: "Live",
    badgeVariant: "success",
  },
  {
    id: "manager-meter-readings",
    label: "Meter Readings",
    href: ROUTES.MANAGER.METER_READINGS,
    icon: Gauge,
    group: "Forecourt & Stock",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-sales",
    label: "Sales & Shift Reconciliation",
    href: ROUTES.MANAGER.SALES,
    icon: Receipt,
    group: "Forecourt & Stock",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-inventory",
    label: "Inventory & Lubricants",
    href: ROUTES.MANAGER.INVENTORY,
    icon: Fuel,
    group: "Forecourt & Stock",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-dip-readings",
    label: "Daily Dip Readings",
    href: ROUTES.MANAGER.DIP_READINGS,
    icon: Ruler,
    group: "Forecourt & Stock",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-deliveries",
    label: "Tanker Decantations",
    href: ROUTES.MANAGER.DELIVERIES,
    icon: Truck,
    group: "Forecourt & Stock",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-fuel-prices",
    label: "Fuel Price Updates",
    href: ROUTES.MANAGER.FUEL_PRICES,
    icon: IndianRupee,
    group: "Forecourt & Stock",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-credit",
    label: "Fleet Khata Ledger",
    href: ROUTES.MANAGER.CREDIT,
    icon: CreditCard,
    group: "Khata, Staff & Admin",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-attendants",
    label: "Staff Management",
    href: ROUTES.MANAGER.ATTENDANTS,
    icon: Users,
    group: "Khata, Staff & Admin",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-reports",
    label: "Reports & PDF",
    href: ROUTES.MANAGER.REPORTS,
    icon: Layers,
    group: "Khata, Staff & Admin",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-maintenance",
    label: "Equipment & Compliance",
    href: ROUTES.MANAGER.MAINTENANCE,
    icon: Wrench,
    group: "Khata, Staff & Admin",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-feedback",
    label: "Customer Feedback",
    href: ROUTES.MANAGER.FEEDBACK,
    icon: MessageSquare,
    group: "Khata, Staff & Admin",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-settings",
    label: "Station Settings",
    href: ROUTES.MANAGER.SETTINGS,
    icon: Settings,
    group: "Khata, Staff & Admin",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },

  // ==========================================
  // WEB PLANE: PUMP OPERATOR (Record + Submit)
  // ==========================================
  {
    id: "attendant-dashboard",
    label: "Duty Terminal",
    href: ROUTES.ATTENDANT.DASHBOARD,
    icon: LayoutDashboard,
    group: "Duty Session",
    allowedRoles: ["PUMP_OPERATOR"],
    plane: "WEB",
    exact: true,
  },
  {
    id: "attendant-shifts",
    label: "My Shifts",
    href: ROUTES.ATTENDANT.SHIFTS,
    icon: Clock,
    group: "Duty Session",
    allowedRoles: ["PUMP_OPERATOR"],
    plane: "WEB",
  },
  {
    id: "attendant-verification",
    label: "Verification Status",
    href: ROUTES.ATTENDANT.VERIFICATION,
    icon: CheckSquare,
    group: "Duty Session",
    allowedRoles: ["PUMP_OPERATOR"],
    plane: "WEB",
  },
  {
    id: "attendant-meter-readings",
    label: "Shift Work",
    href: ROUTES.ATTENDANT.METER_READINGS,
    icon: Gauge,
    group: "Duty Session",
    allowedRoles: ["PUMP_OPERATOR"],
    plane: "WEB",
  },
  {
    id: "attendant-sales",
    label: "Cash & Collections",
    href: ROUTES.ATTENDANT.SALES,
    icon: Receipt,
    group: "Duty Session",
    allowedRoles: ["PUMP_OPERATOR"],
    plane: "WEB",
  },
  {
    id: "attendant-inventory",
    label: "Fuel Availability",
    href: ROUTES.ATTENDANT.INVENTORY,
    icon: Fuel,
    group: "Duty Session",
    allowedRoles: ["PUMP_OPERATOR"],
    plane: "WEB",
  },
  {
    id: "attendant-receipts",
    label: "Recent Deliveries",
    href: ROUTES.ATTENDANT.RECEIPTS,
    icon: Truck,
    group: "Duty Session",
    allowedRoles: ["PUMP_OPERATOR"],
    plane: "WEB",
  },
  {
    id: "attendant-profile",
    label: "My Profile",
    href: ROUTES.ATTENDANT.PROFILE,
    icon: Settings,
    group: "Duty Session",
    allowedRoles: ["PUMP_OPERATOR"],
    plane: "WEB",
  },

  // ==========================================
  // CONTROL PLANE: PLATFORM ADMIN
  // ==========================================
  {
    id: "control-dashboard",
    label: "Dashboard",
    href: ROUTES.CONTROL.DASHBOARD,
    icon: LayoutDashboard,
    group: "Platform",
    allowedRoles: ["SUPER_ADMIN", "SUPPORT_AGENT", "COMPLIANCE_AUDITOR"],
    plane: "CONTROL",
    exact: true,
  },
  {
    id: "control-organizations",
    label: "Organizations",
    href: ROUTES.CONTROL.ORGANIZATIONS,
    icon: Building2,
    group: "Platform",
    allowedRoles: ["SUPER_ADMIN", "SUPPORT_AGENT"],
    plane: "CONTROL",
  },
  {
    id: "control-stations",
    label: "Stations",
    href: ROUTES.CONTROL.STATIONS,
    icon: Fuel,
    group: "Platform",
    allowedRoles: ["SUPER_ADMIN", "SUPPORT_AGENT", "COMPLIANCE_AUDITOR"],
    plane: "CONTROL",
  },
  {
    id: "control-users",
    label: "Users",
    href: ROUTES.CONTROL.USERS,
    icon: Users,
    group: "Platform",
    allowedRoles: ["SUPER_ADMIN", "SUPPORT_AGENT"],
    plane: "CONTROL",
  },
  {
    id: "control-subscriptions",
    label: "Plans & Subscriptions",
    href: ROUTES.CONTROL.SUBSCRIPTIONS,
    icon: Layers,
    group: "Billing",
    allowedRoles: ["SUPER_ADMIN"],
    plane: "CONTROL",
  },
  {
    id: "control-feature-config",
    label: "Feature Configuration",
    href: ROUTES.CONTROL.FEATURE_CONFIG,
    icon: Sliders,
    group: "Configuration",
    allowedRoles: ["SUPER_ADMIN"],
    plane: "CONTROL",
  },
  {
    id: "control-support",
    label: "Support / Issues",
    href: ROUTES.CONTROL.SUPPORT,
    icon: Headphones,
    group: "Support",
    allowedRoles: ["SUPER_ADMIN", "SUPPORT_AGENT"],
    plane: "CONTROL",
  },
  {
    id: "control-audit-logs",
    label: "Audit Logs",
    href: ROUTES.CONTROL.AUDIT_LOGS,
    icon: ShieldAlert,
    group: "Governance",
    allowedRoles: ["SUPER_ADMIN", "COMPLIANCE_AUDITOR"],
    plane: "CONTROL",
  },
];

/**
 * Filter and group navigation items based on the user's role and plane.
 */
export function getNavigationForRole(role: UserRole, plane: AppPlane = "WEB"): NavGroup[] {
  const filtered = BUNKOS_NAVIGATION_ITEMS.filter(
    (item) => item.plane === plane && item.allowedRoles.includes(role)
  );

  const groupsMap = new Map<string, NavItem[]>();

  filtered.forEach((item) => {
    const existing = groupsMap.get(item.group) || [];
    existing.push(item);
    groupsMap.set(item.group, existing);
  });

  const result: NavGroup[] = [];
  groupsMap.forEach((items, groupLabel) => {
    result.push({
      id: groupLabel.toLowerCase().replace(/[^a-z0-9]/g, "-"),
      label: groupLabel,
      items,
    });
  });

  return result;
}

/**
 * Determine if a route is active with prefix matching support.
 * For example, "/dealer/stations/stn-01/dispensers" activates "/dealer/stations".
 */
export function isRouteActive(currentPath: string, targetHref: string, exact: boolean = false): boolean {
  if (exact || targetHref === "/") {
    return currentPath === targetHref;
  }
  return currentPath === targetHref || currentPath.startsWith(`${targetHref}/`);
}
