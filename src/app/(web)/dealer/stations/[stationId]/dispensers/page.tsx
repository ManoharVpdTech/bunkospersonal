"use client";

import { MetricsSkeleton, TableSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { FuelStation } from "@/types/station";
import { stationService } from "@/features/stations/services/stationService";
import { DispenserManagementView } from "@/features/dispensers/components/DispenserManagementView";
import { Building2 } from "lucide-react";

function StationDispensersContent() {
  const params = useParams();
  const router = useRouter();
  const stationId = Array.isArray(params?.stationId)
    ? params.stationId[0]
    : (params?.stationId as string) || "";

  const [station, setStation] = React.useState<FuelStation | null>(null);
  const [isLoadingStation, setIsLoadingStation] = React.useState(true);

  React.useEffect(() => {
    let isSubscribed = true;

    const loadStation = async () => {
      if (!stationId) return;
      setIsLoadingStation(true);
      try {
        const found = await stationService.getStationById(stationId);
        if (isSubscribed) {
          setStation(found);
        }
      } catch {
        if (isSubscribed) {
          setStation(null);
        }
      } finally {
        if (isSubscribed) {
          setIsLoadingStation(false);
        }
      }
    };

    loadStation();

    return () => {
      isSubscribed = false;
    };
  }, [stationId]);

  if (isLoadingStation) {
    return (
      <div className="p-6 space-y-6 max-w-7xl mx-auto">
        <div className="space-y-2">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-8 w-64" />
        </div>
        <MetricsSkeleton grid="grid-cols-2 md:grid-cols-4 gap-4" />
        <TableSkeleton />
      </div>
    );
  }

  if (!station) {
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <EmptyState
          icon={Building2}
          title="Station Not Found"
          description={`No fuel station found matching ID "${stationId}". Please verify the station identifier or return to the station directory.`}
          actionLabel="Return to Fuel Stations"
          onAction={() => router.push("/dealer/stations")}
        />
      </div>
    );
  }

  return <DispenserManagementView station={station} />;
}

export default function StationDispensersPage() {
  return (
    <AppShell initialRole="DEALER_OWNER">
      <AuthGuard requiredRole="DEALER_OWNER">
        <StationDispensersContent />
      </AuthGuard>
    </AppShell>
  );
}
