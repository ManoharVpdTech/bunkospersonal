"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { MetricsSkeleton, TableSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import {
  Fuel,
  Search,
  Building2,
  MapPin,
  Eye,
  CheckCircle2,
} from "lucide-react";
import { usePlatformStations, useOrganizations } from "../hooks/useControl";
import { PlatformStation } from "@/types/control";
import { BunkOSStatus } from "@/types/common";
import { PageHeader } from "@/components/layout/PageHeader";
import { MetricCard } from "@/components/common/MetricCard";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ControlStatusBadge } from "./ControlStatusBadge";
import { EmptyState } from "@/components/common/EmptyState";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

export function ControlStationsView() {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedOrgId, setSelectedOrgId] = React.useState<string>("ALL");
  const [statusFilter, setStatusFilter] = React.useState<string>("ALL");

  const { organizations, isLoading: organizationsLoading } = useOrganizations();
  const { stations, isLoading } = usePlatformStations({
    search: searchQuery,
    organizationId: selectedOrgId,
    status: statusFilter !== "ALL" ? (statusFilter as BunkOSStatus) : undefined,
  });

  const [selectedStation, setSelectedStation] = React.useState<PlatformStation | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = React.useState(false);

  const totalStations = stations.length;
  const activeStations = stations.filter((s) => s.status === "Active").length;
  const totalDispensers = stations.reduce((acc, curr) => acc + curr.dispenserCount, 0);

  const handleOpenDetails = (stn: PlatformStation) => {
    setSelectedStation(stn);
    setIsDetailsOpen(true);
  };

  return (
    <div className="space-y-6 select-none pb-8">
      {/* 1. Header */}
      <PageHeader
        title="Station Network Catalog"
        description="Find a station and check which organization manages it"
      />

      {/* 2. Metric Summary */}
      {isLoading && !stations.length ? (
        <MetricsSkeleton count={3} grid="grid-cols-1 sm:grid-cols-3 gap-4" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <MetricCard
            title="Total Stations"
            value={totalStations}
            secondaryValue="Across All Tenants"
            icon={<Fuel className="h-4 w-4 text-primary" />}
          />
          <MetricCard
            title="Active Operational"
            value={activeStations}
            secondaryValue={`${Math.round((activeStations / (totalStations || 1)) * 100)}% Online`}
            badge={{ text: "Healthy", variant: "success" }}
            icon={<CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
          />
          <MetricCard
            title="Dispensers Deployed"
            value={totalDispensers}
            secondaryValue="Pump Hardware Nodes"
            icon={<Building2 className="h-4 w-4 text-primary" />}
          />
        </div>
      )}

      {/* 3. Filter Bar */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search station name, code, city..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-9 text-xs bg-background"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Organization Filter */}
            {organizationsLoading && !organizations.length ? (
              <Skeleton className="h-9 w-[180px]" />
            ) : (
              <Select value={selectedOrgId} onValueChange={setSelectedOrgId}>
                <SelectTrigger className="h-9 text-xs w-[180px] bg-background">
                  <SelectValue placeholder="All Organizations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Organizations ({organizations.length})</SelectItem>
                  {organizations.map((org) => (
                    <SelectItem key={org.id} value={org.id}>
                      {org.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {/* Status Filter */}
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 text-xs w-[120px] bg-background">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* 4. Stations Table / Cards */}
      {isLoading && stations.length === 0 ? (
        <TableSkeleton />
      ) : stations.length === 0 ? (
        <EmptyState
          icon={Fuel}
          title="No stations found"
          description="No fuel stations match your current search and filter criteria."
          actionLabel="Reset Filters"
          onAction={() => {
            setSearchQuery("");
            setSelectedOrgId("ALL");
            setStatusFilter("ALL");
          }}
        />
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden md:block rounded-lg border border-border bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[120px]">Station Code</TableHead>
                  <TableHead>Station Name</TableHead>
                  <TableHead>Tenant Organization</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead className="text-center">Hardware</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stations.map((stn) => (
                  <TableRow
                    key={stn.id}
                    className="cursor-pointer hover:bg-muted/40 transition-colors"
                    onClick={() => handleOpenDetails(stn)}
                  >
                    <TableCell className="font-mono text-xs font-semibold text-foreground">
                      <span className="bg-muted px-2 py-0.5 rounded border border-border">
                        {stn.code}
                      </span>
                    </TableCell>
                    <TableCell className="font-medium text-xs text-foreground">
                      {stn.name}
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="flex items-center gap-1.5">
                        <Building2 className="h-3 w-3 text-muted-foreground" />
                        <span className="font-medium text-foreground">{stn.organizationName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-muted-foreground" />
                        <span>{stn.city}, {stn.state}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center text-xs font-mono text-muted-foreground">
                      {stn.dispenserCount} Dispensers • {stn.nozzleCount} Nozzles
                    </TableCell>
                    <TableCell className="text-center">
                      <ControlStatusBadge status={stn.status} size="sm" />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs gap-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenDetails(stn);
                        }}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Inspect
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Card List View (<768px) */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {stations.map((stn) => (
              <Card
                key={stn.id}
                className="border-border hover:border-primary/40 transition-colors cursor-pointer"
                onClick={() => handleOpenDetails(stn)}
              >
                <CardHeader className="p-4 pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-mono text-xs bg-muted px-1.5 py-0.5 rounded border border-border">
                        {stn.code}
                      </span>
                      <h4 className="text-sm font-semibold text-foreground pt-1">{stn.name}</h4>
                    </div>
                    <ControlStatusBadge status={stn.status} size="sm" />
                  </div>
                </CardHeader>
                <CardContent className="p-4 pt-1 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Tenant:</span>
                    <span className="font-medium text-foreground">{stn.organizationName}</span>
                  </div>
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Location:</span>
                    <span>{stn.city}, {stn.state}</span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-border/50 text-xs font-mono text-muted-foreground">
                    <span>{stn.dispenserCount} Dispensers</span>
                    <span>{stn.nozzleCount} Nozzles</span>
                    <span>{stn.tankCount} Tanks</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      {/* 5. Station Details Sheet */}
      <Sheet open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <SheetContent className="sm:max-w-md overflow-y-auto">
          {selectedStation && (
            <div className="space-y-6">
              <SheetHeader className="pb-3 border-b border-border">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs bg-muted px-2 py-0.5 rounded font-semibold">
                    {selectedStation.code}
                  </span>
                  <ControlStatusBadge status={selectedStation.status} size="sm" />
                </div>
                <SheetTitle className="text-lg font-semibold text-foreground pt-1">
                  {selectedStation.name}
                </SheetTitle>
                <SheetDescription className="text-xs text-muted-foreground">
                  Belongs to {selectedStation.organizationName}
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-3">
                <h4 className="text-xs font-semibold tracking-normal text-muted-foreground">
                  Tenant Organization
                </h4>
                <div className="rounded-lg border border-border p-3.5 space-y-2 bg-card text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Organization:</span>
                    <span className="font-semibold text-foreground">{selectedStation.organizationName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tenant ID:</span>
                    <span className="font-mono text-muted-foreground">{selectedStation.organizationId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Operating State:</span>
                    <Badge variant="outline" size="sm" className="font-mono">
                      {selectedStation.operatingStatus}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-semibold tracking-normal text-muted-foreground">
                  Physical Hardware Nodes
                </h4>
                <div className="grid grid-cols-3 gap-2 text-center font-mono">
                  <div className="rounded-lg border border-border p-2.5 bg-card">
                    <span className="text-xs text-muted-foreground block uppercase">Dispensers</span>
                    <span className="text-base font-semibold text-foreground">{selectedStation.dispenserCount}</span>
                  </div>
                  <div className="rounded-lg border border-border p-2.5 bg-card">
                    <span className="text-xs text-muted-foreground block uppercase">Nozzles</span>
                    <span className="text-base font-semibold text-foreground">{selectedStation.nozzleCount}</span>
                  </div>
                  <div className="rounded-lg border border-border p-2.5 bg-card">
                    <span className="text-xs text-muted-foreground block uppercase">Tanks</span>
                    <span className="text-base font-semibold text-foreground">{selectedStation.tankCount}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-semibold tracking-normal text-muted-foreground">
                  Operational Staff Assignment
                </h4>
                <div className="rounded-lg border border-border p-3.5 space-y-2 bg-card text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Assigned Managers:</span>
                    <span className="font-mono font-medium text-foreground">{selectedStation.assignedManagersCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Assigned Pump Attendants:</span>
                    <span className="font-mono font-medium text-foreground">{selectedStation.assignedAttendantsCount}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
