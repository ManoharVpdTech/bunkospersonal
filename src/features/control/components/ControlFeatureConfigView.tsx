"use client";

import * as React from "react";
import {
  Sliders,
  CheckCircle2,
  XCircle,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { useFeatureConfiguration } from "../hooks/useControl";
import { PageHeader } from "@/components/layout/PageHeader";
import { MetricCard } from "@/components/common/MetricCard";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function ControlFeatureConfigView() {
  const {
    features,
    organizations,
    isLoading,
    updateGlobalStatus,
    toggleOrgFeature,
  } = useFeatureConfiguration();

  const [selectedOrgId, setSelectedOrgId] = React.useState<string>(organizations[0]?.id || "org-01");

  const currentOrg = organizations.find((o) => o.id === selectedOrgId) || organizations[0];

  const enabledGlobalCount = features.filter((f) => f.globalStatus === "ENABLED").length;
  const betaGlobalCount = features.filter((f) => f.globalStatus === "BETA").length;

  return (
    <div className="space-y-6 select-none pb-8">
      {/* 1. Header */}
      <PageHeader
        title="Feature Entitlements & Flags"
        description="Check which features are enabled for each plan and organization"
      />

      {isLoading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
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
          {/* 2. Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <MetricCard
              title="Total Features"
              value={features.length}
              secondaryValue="BunkOS Domain Capabilities"
              icon={<Sliders className="h-4 w-4 text-primary" />}
            />
            <MetricCard
              title="Globally Enabled"
              value={enabledGlobalCount}
              secondaryValue="Available in Production"
              badge={{ text: "Active", variant: "success" }}
              icon={<CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
            />
            <MetricCard
              title="Beta / Early Access"
              value={betaGlobalCount}
              secondaryValue="Selective Deployment"
              badge={{ text: "Beta", variant: "warning" }}
              icon={<Sparkles className="h-4 w-4 text-amber-600 dark:text-amber-400" />}
            />
          </div>

          {/* 3. Global Platform Feature Flags Table */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold tracking-normal text-muted-foreground">
                  Global Platform Capabilities
                </h2>
                <p className="text-xs text-muted-foreground">
                  Controls whether a feature module is globally operational on BunkOS.
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[280px]">Feature Module</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Base Plan</TableHead>
                  <TableHead className="text-center">Global Availability</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {features.map((feat) => (
                  <TableRow key={feat.id} className="hover:bg-muted/40">
                    <TableCell className="font-medium text-xs">
                      <div>
                        <p className="font-semibold text-foreground">{feat.name}</p>
                        <p className="text-xs text-muted-foreground font-mono">{feat.key}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" size="sm" className="text-xs">
                        {feat.category}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-sm truncate">
                      {feat.description}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {feat.tierRequirement}
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          variant={feat.globalStatus === "ENABLED" ? "default" : "outline"}
                          size="sm"
                          className="h-6 px-2 text-xs font-mono"
                          onClick={() => updateGlobalStatus(feat.key, "ENABLED")}
                        >
                          ENABLED
                        </Button>
                        <Button
                          variant={feat.globalStatus === "BETA" ? "secondary" : "outline"}
                          size="sm"
                          className="h-6 px-2 text-xs font-mono"
                          onClick={() => updateGlobalStatus(feat.key, "BETA")}
                        >
                          BETA
                        </Button>
                        <Button
                          variant={feat.globalStatus === "DISABLED" ? "destructive" : "outline"}
                          size="sm"
                          className="h-6 px-2 text-xs font-mono"
                          onClick={() => updateGlobalStatus(feat.key, "DISABLED")}
                        >
                          DISABLED
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
      </div>

      {/* 4. Organization-Level Feature Overrides Matrix */}
      <Card className="border-border bg-card">
        <CardHeader className="p-4 pb-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" />
                <CardTitle className="text-sm font-semibold text-foreground">
                  Tenant Feature Overrides
                </CardTitle>
              </div>
              <CardDescription className="text-xs text-muted-foreground">
                Grant or revoke specific feature capabilities for individual customer organizations.
              </CardDescription>
            </div>

            {/* Organization Selector */}
            <div className="w-[240px]">
              <Select
                value={currentOrg?.id || ""}
                onValueChange={(val) => setSelectedOrgId(val)}
              >
                <SelectTrigger className="h-8 text-xs bg-background">
                  <SelectValue placeholder="Select Organization" />
                </SelectTrigger>
                <SelectContent>
                  {organizations.map((org) => (
                    <SelectItem key={org.id} value={org.id}>
                      {org.name} ({org.subscriptionPlan})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 pt-1">
          {currentOrg && (
            <div className="space-y-3">
              <div className="rounded-lg border border-border p-3 bg-muted/30 flex items-center justify-between text-xs">
                <div>
                  <span className="text-muted-foreground">Managing Tenant:</span>
                  <span className="font-semibold text-foreground ml-1.5">{currentOrg.name}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Contracted Tier:</span>
                  <Badge variant="outline" size="sm" className="font-mono ml-1.5">
                    {currentOrg.subscriptionPlan}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {features.map((feat) => {
                  const isEnabled = currentOrg.enabledFeatures.includes(feat.key);
                  return (
                    <div
                      key={feat.key}
                      className="rounded-lg border border-border p-3 bg-card flex items-center justify-between hover:border-primary/40 transition-colors"
                    >
                      <div className="space-y-0.5 max-w-[200px]">
                        <h4 className="text-xs font-semibold text-foreground leading-tight truncate">
                          {feat.name}
                        </h4>
                        <p className="text-xs text-muted-foreground font-mono">{feat.category}</p>
                      </div>

                      <Button
                        variant={isEnabled ? "default" : "outline"}
                        size="sm"
                        className="h-7 px-2 text-xs gap-1 font-mono shrink-0"
                        onClick={() => toggleOrgFeature(currentOrg.id, feat.key, !isEnabled)}
                      >
                        {isEnabled ? (
                          <>
                            <CheckCircle2 className="h-3 w-3 text-white" />
                            Active
                          </>
                        ) : (
                          <>
                            <XCircle className="h-3 w-3 text-muted-foreground" />
                            Disabled
                          </>
                        )}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
        </>
      )}
    </div>
  );
}
