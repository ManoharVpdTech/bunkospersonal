"use client";

import * as React from "react";
import {
  CheckCircle2,
  AlertTriangle,
  Clock,
  CreditCard,
} from "lucide-react";
import { useControlSubscriptions } from "../hooks/useControl";
import { OrganizationSubscription } from "@/types/control";
import { PageHeader } from "@/components/layout/PageHeader";
import { MetricCard } from "@/components/common/MetricCard";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ControlStatusBadge } from "./ControlStatusBadge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";

export function ControlSubscriptionsView() {
  const { plans, subscriptions, isLoading, changeSubscription } = useControlSubscriptions();

  const [selectedSub, setSelectedSub] = React.useState<OrganizationSubscription | null>(null);
  const [selectedPlanId, setSelectedPlanId] = React.useState<string>("");
  const [isChangeOpen, setIsChangeOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const activeCount = subscriptions.filter((s) => s.status === "Active").length;
  const trialCount = subscriptions.filter((s) => s.status === "Trial").length;
  const pastDueCount = subscriptions.filter((s) => s.status === "Past Due" || s.status === "Suspended").length;
  const totalMrr = subscriptions.reduce((acc, curr) => acc + (curr.status === "Active" ? curr.amount : 0), 0);

  const handleOpenChangePlan = (sub: OrganizationSubscription) => {
    setSelectedSub(sub);
    setSelectedPlanId(sub.planId);
    setIsChangeOpen(true);
  };

  const handleConfirmPlanChange = async () => {
    if (!selectedSub || !selectedPlanId) return;
    setIsSubmitting(true);
    try {
      await changeSubscription(selectedSub.organizationId, selectedPlanId);
      setIsChangeOpen(false);
    } catch {
      // Handled
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 select-none pb-8">
      {/* 1. Header */}
      <PageHeader
        title="Subscriptions & SaaS Plans"
        description="Review plans, billing status and station limits"
      />

      {isLoading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-28 w-full rounded-lg" />
            ))}
          </div>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* 2. Top Metric KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              title="Active Subscriptions"
              value={activeCount}
              secondaryValue="Paying Customers"
              badge={{ text: "Active", variant: "success" }}
              icon={<CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
            />
            <MetricCard
              title="Active Trial Tenants"
              value={trialCount}
              secondaryValue="14-Day Free Evaluation"
              badge={{ text: "Evaluating", variant: "info" }}
              icon={<Clock className="h-4 w-4 text-primary" />}
            />
            <MetricCard
              title="Past Due / In Arrears"
              value={pastDueCount}
              secondaryValue={pastDueCount > 0 ? "Requires Followup" : "Zero Arrears"}
              badge={pastDueCount > 0 ? { text: "Action Needed", variant: "warning" } : undefined}
              icon={<AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400" />}
            />
            <MetricCard
              title="Monthly Recurring Run Rate"
              value={formatCurrency(totalMrr)}
              secondaryValue="Contracted SaaS Revenue"
              icon={<CreditCard className="h-4 w-4 text-primary" />}
            />
          </div>

          {/* 3. Available SaaS Plans Catalog */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold tracking-normal text-muted-foreground">
                Platform Plan Definitions
              </h2>
              <span className="text-xs text-muted-foreground font-mono">{plans.length} Tiers Configured</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {plans.map((plan) => (
                <Card key={plan.id} className="border-border bg-card flex flex-col justify-between">
                  <CardHeader className="p-4 pb-2">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" size="sm" className="font-mono font-semibold uppercase text-xs">
                        {plan.code}
                      </Badge>
                      <span className="font-mono text-xs font-semibold text-emerald-600">
                        {plan.subscriberCount} Subscribers
                      </span>
                    </div>
                    <CardTitle className="text-base font-semibold text-foreground pt-1">{plan.name}</CardTitle>
                    <CardDescription className="text-xs text-muted-foreground line-clamp-2">
                      {plan.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-4 pt-2 space-y-3">
                    <div className="flex items-baseline gap-1 border-y border-border/50 py-2">
                      <span className="text-2xl font-semibold font-mono text-foreground">
                        {formatCurrency(plan.pricePerMonth)}
                      </span>
                      <span className="text-xs text-muted-foreground font-mono">/ station mo</span>
                    </div>

                    <div className="space-y-1.5 text-xs text-muted-foreground">
                      <div className="flex justify-between">
                        <span>Station Quota:</span>
                        <span className="font-mono font-medium text-foreground">Up to {plan.maxStations} Stations</span>
                      </div>
                      <div className="flex justify-between">
                        <span>User Accounts:</span>
                        <span className="font-mono font-medium text-foreground">Up to {plan.maxUsers} Users</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Feature Modules:</span>
                        <span className="font-mono font-medium text-foreground">{plan.features.length} Enabled</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* 4. Organization Subscriptions Table */}
          <div className="space-y-3 pt-2">
            <h2 className="text-sm font-semibold tracking-normal text-muted-foreground">
              Tenant Subscriptions Ledger
            </h2>

            <div className="rounded-lg border border-border bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer Organization</TableHead>
                  <TableHead>Current Plan</TableHead>
                  <TableHead className="text-right">Contract Amount</TableHead>
                  <TableHead className="text-center">Station Quota</TableHead>
                  <TableHead className="text-center">User Quota</TableHead>
                  <TableHead>Renewal Date</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subscriptions.map((sub) => (
                  <TableRow key={sub.id} className="hover:bg-muted/40">
                    <TableCell className="font-medium text-xs">
                      <div>
                        <p className="font-semibold text-foreground">{sub.organizationName}</p>
                        <p className="text-xs text-muted-foreground font-mono">{sub.organizationId}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" size="sm" className="font-mono text-xs">
                        {sub.planName}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold text-foreground">
                      {formatCurrency(sub.amount)}
                    </TableCell>
                    <TableCell className="text-center font-mono text-xs text-muted-foreground">
                      {sub.currentStationsCount} / {sub.maxStations}
                    </TableCell>
                    <TableCell className="text-center font-mono text-xs text-muted-foreground">
                      {sub.currentUsersCount} / {sub.maxUsers}
                    </TableCell>
                    <TableCell className="text-xs font-mono text-muted-foreground">
                      {sub.renewalDate}
                    </TableCell>
                    <TableCell className="text-center">
                      <ControlStatusBadge status={sub.status} size="sm" />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-xs font-medium"
                        onClick={() => handleOpenChangePlan(sub)}
                      >
                        Change Tier
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
      </div>
        </>
      )}

      {/* 5. Change Subscription Confirmation Dialog */}
      <Dialog open={isChangeOpen} onOpenChange={setIsChangeOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">Modify Organization Subscription</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Update the contracted SaaS plan tier and quota entitlements.
            </DialogDescription>
          </DialogHeader>

          {selectedSub && (
            <div className="space-y-4 pt-2">
              <div className="rounded-lg border border-border p-3 bg-muted/30 text-xs space-y-1">
                <span className="text-muted-foreground block">Customer Entity:</span>
                <p className="font-semibold text-foreground text-sm">{selectedSub.organizationName}</p>
                <p className="font-mono text-xs text-muted-foreground">{selectedSub.organizationId}</p>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Select New SaaS Plan Tier *</label>
                <Select value={selectedPlanId} onValueChange={setSelectedPlanId}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {plans.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name} ({formatCurrency(p.pricePerMonth)} / mo)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="rounded-lg border border-amber-200 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 p-3 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                <p className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                  Confirmation Notice
                </p>
                <p className="text-xs leading-relaxed">
                  Modifying this subscription will immediately adjust the tenant&apos;s station quota and unlock applicable feature module entitlements.
                </p>
              </div>

              <DialogFooter className="pt-2 border-t border-border">
                <Button type="button" variant="outline" size="sm" onClick={() => setIsChangeOpen(false)}>
                  Cancel
                </Button>
                <Button size="sm" disabled={isSubmitting} onClick={handleConfirmPlanChange}>
                  {isSubmitting ? "Updating..." : "Confirm Plan Change"}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
