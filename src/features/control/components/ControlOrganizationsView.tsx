"use client";

import { MetricsSkeleton, TableSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import Link from "next/link";
import {
  Building2,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  Layers,
  Users,
  Fuel,
  ShieldCheck,
  Eye,
  Power,
} from "lucide-react";
import { useOrganizations } from "../hooks/useControl";
import { Organization, OrganizationFormData, OrganizationStatus } from "@/types/control";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

export function ControlOrganizationsView() {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("ALL");
  const [planFilter, setPlanFilter] = React.useState<string>("ALL");

  const { organizations, isLoading, createOrganization, setStatus } =
    useOrganizations({
      search: searchQuery,
      status: statusFilter as OrganizationStatus | "ALL",
      plan: planFilter,
    });

  // Modal & Sheet state
  const [isCreateOpen, setIsCreateOpen] = React.useState(false);
  const [selectedOrg, setSelectedOrg] = React.useState<Organization | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Form State
  const [formData, setFormData] = React.useState<OrganizationFormData>({
    name: "",
    legalName: "",
    contactPerson: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    country: "India",
    timezone: "Asia/Kolkata",
    subscriptionPlan: "Enterprise",
    status: "Active",
  });
  const [formErrors, setFormErrors] = React.useState<Record<string, string>>({});

  const validateForm = () => {
    const errs: Record<string, string> = {};
    if (!formData.name.trim()) errs.name = "Organization name is required.";
    if (!formData.contactPerson.trim()) errs.contactPerson = "Primary contact name is required.";
    if (!formData.email.trim()) {
      errs.email = "Email address is required.";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errs.email = "Please enter a valid email address.";
    }
    if (!formData.phone.trim()) {
      errs.phone = "Phone number is required.";
    } else if (formData.phone.trim().length < 10) {
      errs.phone = "Phone number must be at least 10 digits.";
    }
    if (!formData.city.trim()) errs.city = "City is required.";
    if (!formData.state.trim()) errs.state = "State is required.";
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsSubmitting(true);
    try {
      await createOrganization(formData);
      setIsCreateOpen(false);
      setFormData({
        name: "",
        legalName: "",
        contactPerson: "",
        email: "",
        phone: "",
        address: "",
        city: "",
        state: "",
        country: "India",
        timezone: "Asia/Kolkata",
        subscriptionPlan: "Enterprise",
        status: "Active",
      });
    } catch {
      // Handled by service
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenDetails = (org: Organization) => {
    setSelectedOrg(org);
    setIsDetailsOpen(true);
  };

  const handleToggleStatus = async (org: Organization) => {
    const newStatus: OrganizationStatus =
      org.status === "Active" ? "Suspended" : org.status === "Suspended" ? "Active" : "Active";
    await setStatus(org.id, newStatus);
    if (selectedOrg && selectedOrg.id === org.id) {
      setSelectedOrg({ ...selectedOrg, status: newStatus });
    }
  };

  const totalCount = organizations.length;
  const activeCount = organizations.filter((o) => o.status === "Active").length;
  const trialCount = organizations.filter((o) => o.status === "Trial").length;
  const suspendedCount = organizations.filter((o) => o.status === "Suspended").length;

  return (
    <div className="space-y-6 select-none pb-8">
      {/* 1. Page Header */}
      <PageHeader
        title="Customer Organizations"
        description="Manage customer organizations, account status and plans"
        actions={
          <Button
            size="sm"
            className="gap-1.5 font-medium"
            onClick={() => {
              setFormErrors({});
              setIsCreateOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Provision Organization
          </Button>
        }
      />

      {/* 2. Summary Metric Cards */}
      {isLoading && !organizations.length ? (
        <MetricsSkeleton count={4} grid="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Total Organizations"
            value={totalCount}
            secondaryValue="Tenant Accounts"
            icon={<Building2 className="h-4 w-4 text-primary" />}
          />
          <MetricCard
            title="Active Organizations"
            value={activeCount}
            secondaryValue={`${Math.round((activeCount / (totalCount || 1)) * 100)}% of network`}
            badge={{ text: "Operational", variant: "success" }}
            icon={<CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
          />
          <MetricCard
            title="Trial Accounts"
            value={trialCount}
            secondaryValue="14-day evaluation"
            badge={{ text: "Evaluating", variant: "info" }}
            icon={<Clock className="h-4 w-4 text-primary" />}
          />
          <MetricCard
            title="Suspended / Past Due"
            value={suspendedCount}
            secondaryValue={suspendedCount > 0 ? "Requires Review" : "Zero Arrears"}
            badge={suspendedCount > 0 ? { text: "Action Needed", variant: "warning" } : { text: "Healthy", variant: "success" }}
            icon={<AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />}
          />
        </div>
      )}

      {/* 3. Toolbar & Filters */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by organization, contact, city..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-9 text-xs bg-background"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 text-xs w-[130px] bg-background">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Trial">Trial</SelectItem>
                <SelectItem value="Suspended">Suspended</SelectItem>
                <SelectItem value="Inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>

            <Select value={planFilter} onValueChange={setPlanFilter}>
              <SelectTrigger className="h-9 text-xs w-[140px] bg-background">
                <SelectValue placeholder="Plan" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Plans</SelectItem>
                <SelectItem value="Enterprise">Enterprise</SelectItem>
                <SelectItem value="Growth">Growth</SelectItem>
                <SelectItem value="Starter">Starter</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* 4. Organizations Table / Mobile Cards */}
      {isLoading && organizations.length === 0 ? (
        <TableSkeleton />
      ) : organizations.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No organizations found"
          description="No customer organizations match your current search or status filter."
          actionLabel="Reset Filters"
          onAction={() => {
            setSearchQuery("");
            setStatusFilter("ALL");
            setPlanFilter("ALL");
          }}
        />
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden md:block rounded-lg border border-border bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[260px]">Organization</TableHead>
                  <TableHead>Primary Contact</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead className="text-center">Stations</TableHead>
                  <TableHead className="text-center">Users</TableHead>
                  <TableHead>Subscription</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {organizations.map((org) => (
                  <TableRow
                    key={org.id}
                    className="cursor-pointer hover:bg-muted/40 transition-colors"
                    onClick={() => handleOpenDetails(org)}
                  >
                    <TableCell className="font-medium text-xs">
                      <div>
                        <p className="font-semibold text-foreground leading-tight">{org.name}</p>
                        <p className="text-xs text-muted-foreground font-mono">
                          {org.id} • {org.legalName}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs">
                      <p className="font-medium text-foreground">{org.contactPerson}</p>
                      <p className="text-xs text-muted-foreground font-mono">{org.email}</p>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {org.city}, {org.state}
                    </TableCell>
                    <TableCell className="text-center font-mono text-xs font-semibold text-foreground">
                      {org.stationCount}
                    </TableCell>
                    <TableCell className="text-center font-mono text-xs text-muted-foreground">
                      {org.userCount}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" size="sm" className="font-mono text-xs">
                        {org.subscriptionPlan}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <ControlStatusBadge status={org.status} size="sm" />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs gap-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenDetails(org);
                        }}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Details
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Card List View (<768px) */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {organizations.map((org) => (
              <Card
                key={org.id}
                className="border-border hover:border-primary/40 transition-colors cursor-pointer"
                onClick={() => handleOpenDetails(org)}
              >
                <CardHeader className="p-4 pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-foreground">{org.name}</h4>
                      <p className="text-xs text-muted-foreground font-mono">{org.legalName}</p>
                    </div>
                    <ControlStatusBadge status={org.status} size="sm" />
                  </div>
                </CardHeader>
                <CardContent className="p-4 pt-1 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Contact:</span>
                    <span className="text-foreground font-medium">{org.contactPerson} ({org.phone})</span>
                  </div>
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Subscription Plan:</span>
                    <Badge variant="outline" size="sm" className="font-mono text-xs">
                      {org.subscriptionPlan}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/50 text-center font-mono text-xs">
                    <div>
                      <span className="text-xs uppercase text-muted-foreground block">Stations</span>
                      <span className="font-semibold text-foreground">{org.stationCount}</span>
                    </div>
                    <div>
                      <span className="text-xs uppercase text-muted-foreground block">Users</span>
                      <span className="font-semibold text-foreground">{org.userCount}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      {/* 5. Create Organization Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">Provision Customer Organization</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Create an isolated SaaS tenant entity on BunkOS.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-4 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Organization Display Name *</label>
                <Input
                  placeholder="e.g. Apex Fuels Network"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="h-8 text-xs"
                />
                {formErrors.name && <p className="text-xs text-rose-500">{formErrors.name}</p>}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Legal / Business Entity Name</label>
                <Input
                  placeholder="e.g. Apex Fuels Retail LLP"
                  value={formData.legalName}
                  onChange={(e) => setFormData({ ...formData, legalName: e.target.value })}
                  className="h-8 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Primary Contact *</label>
                <Input
                  placeholder="Full Name"
                  value={formData.contactPerson}
                  onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                  className="h-8 text-xs"
                />
                {formErrors.contactPerson && <p className="text-xs text-rose-500">{formErrors.contactPerson}</p>}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Contact Email *</label>
                <Input
                  type="email"
                  placeholder="contact@company.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="h-8 text-xs"
                />
                {formErrors.email && <p className="text-xs text-rose-500">{formErrors.email}</p>}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Phone Number *</label>
                <Input
                  placeholder="+91 98000 00000"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="h-8 text-xs"
                />
                {formErrors.phone && <p className="text-xs text-rose-500">{formErrors.phone}</p>}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Registered Office Address</label>
              <Input
                placeholder="Street address, building, floor"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="h-8 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">City *</label>
                <Input
                  placeholder="City"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  className="h-8 text-xs"
                />
                {formErrors.city && <p className="text-xs text-rose-500">{formErrors.city}</p>}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">State *</label>
                <Input
                  placeholder="State"
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  className="h-8 text-xs"
                />
                {formErrors.state && <p className="text-xs text-rose-500">{formErrors.state}</p>}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Plan Tier</label>
                <Select
                  value={formData.subscriptionPlan}
                  onValueChange={(val: "Starter" | "Growth" | "Enterprise") =>
                    setFormData({ ...formData, subscriptionPlan: val })
                  }
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Starter">Starter</SelectItem>
                    <SelectItem value="Growth">Growth</SelectItem>
                    <SelectItem value="Enterprise">Enterprise</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Initial Status</label>
                <Select
                  value={formData.status}
                  onValueChange={(val: OrganizationStatus) => setFormData({ ...formData, status: val })}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Trial">Trial</SelectItem>
                    <SelectItem value="Suspended">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter className="pt-3 border-t border-border">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={isSubmitting}>
                {isSubmitting ? "Provisioning..." : "Provision Tenant"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 6. Organization Details Sheet */}
      <Sheet open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <SheetContent className="sm:max-w-lg overflow-y-auto">
          {selectedOrg && (
            <div className="space-y-6">
              <SheetHeader className="pb-3 border-b border-border">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs bg-muted px-2 py-0.5 rounded font-semibold">
                    {selectedOrg.id}
                  </span>
                  <ControlStatusBadge status={selectedOrg.status} size="sm" />
                </div>
                <SheetTitle className="text-lg font-semibold text-foreground pt-1">
                  {selectedOrg.name}
                </SheetTitle>
                <SheetDescription className="text-xs font-mono text-muted-foreground">
                  {selectedOrg.legalName}
                </SheetDescription>
              </SheetHeader>

              {/* Status Action Bar */}
              <div className="rounded-lg border border-border p-3 bg-muted/30 flex items-center justify-between">
                <div>
                  <span className="text-xs text-muted-foreground block">Tenant Status:</span>
                  <span className="text-sm font-semibold text-foreground">{selectedOrg.status}</span>
                </div>
                <Button
                  variant={selectedOrg.status === "Active" ? "outline" : "default"}
                  size="sm"
                  className="h-7 text-xs gap-1 font-medium"
                  onClick={() => handleToggleStatus(selectedOrg)}
                >
                  <Power className="h-3 w-3" />
                  {selectedOrg.status === "Active" ? "Suspend Tenant" : "Activate Tenant"}
                </Button>
              </div>

              {/* Contact Information */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold tracking-normal text-muted-foreground">
                  Primary Contact & Headquarters
                </h4>
                <div className="rounded-lg border border-border p-3.5 space-y-2 bg-card text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Representative:</span>
                    <span className="font-medium text-foreground">{selectedOrg.contactPerson}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Email:</span>
                    <span className="font-mono text-foreground">{selectedOrg.email}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Phone:</span>
                    <span className="font-mono text-foreground">{selectedOrg.phone}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Address:</span>
                    <span className="text-foreground text-right">{selectedOrg.address}, {selectedOrg.city}, {selectedOrg.state}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Timezone:</span>
                    <span className="font-mono text-foreground">{selectedOrg.timezone}</span>
                  </div>
                </div>
              </div>

              {/* Subscription & Entitlements */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold tracking-normal text-muted-foreground">
                  Subscription & Plan
                </h4>
                <div className="rounded-lg border border-border p-3.5 space-y-2 bg-card text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Plan Tier:</span>
                    <Badge variant="outline" size="sm" className="font-mono font-semibold">
                      {selectedOrg.subscriptionPlan}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subscription State:</span>
                    <span className="font-medium text-foreground">{selectedOrg.subscriptionStatus}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Next Renewal:</span>
                    <span className="font-mono text-foreground">{selectedOrg.subscriptionRenewalDate}</span>
                  </div>
                </div>
              </div>

              {/* Business Footprint */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold tracking-normal text-muted-foreground">
                  Tenant Scale
                </h4>
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="rounded-lg border border-border p-3 bg-card font-mono">
                    <span className="text-xs uppercase text-muted-foreground block">Connected Stations</span>
                    <span className="text-xl font-semibold text-foreground">{selectedOrg.stationCount}</span>
                  </div>
                  <div className="rounded-lg border border-border p-3 bg-card font-mono">
                    <span className="text-xs uppercase text-muted-foreground block">Platform Users</span>
                    <span className="text-xl font-semibold text-foreground">{selectedOrg.userCount}</span>
                  </div>
                </div>
              </div>

              {/* Quick Navigation to Scoped Resources */}
              <div className="space-y-2 pt-2 border-t border-border">
                <h4 className="text-xs font-semibold tracking-normal text-muted-foreground">
                  Manage Tenant Resources
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  <Button asChild variant="outline" size="sm" className="h-8 text-xs justify-start gap-1.5">
                    <Link href={`/control/stations?organizationId=${selectedOrg.id}`}>
                      <Fuel className="h-3.5 w-3.5 text-primary" />
                      View Stations ({selectedOrg.stationCount})
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm" className="h-8 text-xs justify-start gap-1.5">
                    <Link href={`/control/users?organizationId=${selectedOrg.id}`}>
                      <Users className="h-3.5 w-3.5 text-primary" />
                      View Users ({selectedOrg.userCount})
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm" className="h-8 text-xs justify-start gap-1.5">
                    <Link href={`/control/subscriptions?organizationId=${selectedOrg.id}`}>
                      <Layers className="h-3.5 w-3.5 text-primary" />
                      Manage Subscription
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm" className="h-8 text-xs justify-start gap-1.5">
                    <Link href={`/control/feature-configuration?organizationId=${selectedOrg.id}`}>
                      <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                      Feature Overrides
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
