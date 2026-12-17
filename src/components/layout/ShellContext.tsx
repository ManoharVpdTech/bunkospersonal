"use client";

import * as React from "react";
import { UserRole, AppPlane } from "@/types/common";
import { AuthUser } from "@/types/auth";
import { FuelStationSummary } from "@/types/station";
import { mockStations } from "@/mocks/stations";
import { mockNotifications } from "@/mocks/notifications";
import { SystemNotification } from "@/types/notification";
import { useAuth } from "@/lib/auth/AuthContext";
import { stationService } from "@/features/stations/services/stationService";

interface ShellContextType {
  role: UserRole;
  setRole: (role: UserRole) => void;
  plane: AppPlane;
  user: AuthUser;
  currentStation: FuelStationSummary | null;
  stations: FuelStationSummary[];
  isStationLoading: boolean;
  selectStation: (stationId: string | null) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  notifications: SystemNotification[];
  unreadNotificationCount: number;
  markAllNotificationsAsRead: () => void;
  markNotificationAsRead: (id: string) => void;
  logout: () => Promise<void>;
}

const ShellContext = React.createContext<ShellContextType | undefined>(undefined);

export function ShellProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = useAuth();
  const [stations, setStations] = React.useState<FuelStationSummary[]>(mockStations);
  const [selectedStationId, setSelectedStationId] = React.useState<string | null>("stn-01");
  const [isStationLoading, setIsStationLoading] = React.useState(false);

  const authUserId = auth.user?.id;
  const authPreferredStationId = auth.user?.stationId;
  const hasLoadedStationsRef = React.useRef(false);

  React.useEffect(() => {
    if (!auth.isAuthenticated || !authUserId) return;
    let active = true;

    async function loadStations() {
      if (!hasLoadedStationsRef.current) {
        setIsStationLoading(true);
      }
      try {
        const fetched = await stationService.getStations();
        if (!active || !fetched.length) return;
        const summaries: FuelStationSummary[] = fetched.map((s) => ({
          id: s.id,
          name: s.name,
          code: s.code,
          location: [s.city, s.state].filter(Boolean).join(", "),
          dealerId: s.dealerId,
          dealerName: s.dealerName || "Vikramaditya Rao",
          status: s.status,
          dispenserCount: s.dispenserCount ?? 0,
          nozzleCount: s.nozzleCount ?? 0,
          tankCount: s.tankCount ?? 0,
        }));
        hasLoadedStationsRef.current = true;
        setStations(summaries);
        if (authPreferredStationId && summaries.some((s) => s.id === authPreferredStationId)) {
          setSelectedStationId(authPreferredStationId);
        } else {
          setSelectedStationId((prev) =>
            prev && summaries.some((s) => s.id === prev) ? prev : summaries[0].id
          );
        }
      } catch {
        // Keep fallback stations if backend is temporarily unreachable
      } finally {
        if (active) setIsStationLoading(false);
      }
    }

    loadStations();
    return () => {
      active = false;
    };
  }, [auth.isAuthenticated, authUserId, authPreferredStationId]);
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [notifications, setNotifications] = React.useState<SystemNotification[]>(mockNotifications);

  const currentStation = React.useMemo(() => {
    if (!selectedStationId) return null;
    return stations.find((s) => s.id === selectedStationId) || null;
  }, [selectedStationId, stations]);

  const activeUser: AuthUser = React.useMemo(() => {
    if (auth.user) return auth.user;

    return {
      id: "usr-guest",
      fullName: "Guest User",
      email: "",
      role: "DEALER_OWNER",
      plane: "WEB",
      status: "Inactive",
      permissions: [],
      createdAt: "",
    };
  }, [auth.user]);

  const logout = React.useCallback(async () => {
    setSelectedStationId(null);
    await auth.logout();
  }, [auth]);

  const setRole = React.useCallback(
    (newRole: UserRole) => {
      auth.switchMockUser?.(newRole);
    },
    [auth]
  );

  const toggleSidebar = React.useCallback(() => {
    setSidebarCollapsed((prev) => !prev);
  }, []);

  const selectStation = React.useCallback((stationId: string | null) => {
    setIsStationLoading(true);
    setTimeout(() => {
      setSelectedStationId(stationId);
      setIsStationLoading(false);
    }, 150);
  }, []);

  const markAllNotificationsAsRead = React.useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, status: "READ" })));
  }, []);

  const markNotificationAsRead = React.useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, status: "READ" } : n))
    );
  }, []);

  const unreadNotificationCount = React.useMemo(() => {
    return notifications.filter((n) => n.status === "UNREAD").length;
  }, [notifications]);

  const contextValue = React.useMemo<ShellContextType>(
    () => ({
      role: auth.role || "DEALER_OWNER",
      setRole,
      plane: auth.plane || "WEB",
      user: activeUser,
      currentStation,
      stations,
      isStationLoading,
      selectStation,
      sidebarCollapsed,
      setSidebarCollapsed,
      toggleSidebar,
      mobileMenuOpen,
      setMobileMenuOpen,
      notifications,
      unreadNotificationCount,
      markAllNotificationsAsRead,
      markNotificationAsRead,
      logout,
    }),
    [
      auth.role,
      auth.plane,
      logout,
      setRole,
      activeUser,
      currentStation,
      stations,
      isStationLoading,
      selectStation,
      sidebarCollapsed,
      toggleSidebar,
      mobileMenuOpen,
      notifications,
      unreadNotificationCount,
      markAllNotificationsAsRead,
      markNotificationAsRead,
    ]
  );

  return (
    <ShellContext.Provider value={contextValue}>
      {children}
    </ShellContext.Provider>
  );
}

export function useShell(): ShellContextType {
  const context = React.useContext(ShellContext);
  if (!context) {
    throw new Error("useShell must be used within a ShellProvider");
  }
  return context;
}
