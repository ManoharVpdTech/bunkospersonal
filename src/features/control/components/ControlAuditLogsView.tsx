"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { TableSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import {
  ShieldCheck,
  Search,
  Lock,
  Eye,
} from "lucide-react";
import { useControlAuditLogs, useOrganizations } from "../hooks/useControl";
import { PlatformAuditLog } from "@/types/control";
import { PageHeader } from "@/components/layout/PageHeader";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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

export function ControlAuditLogsView() {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedOrgId, setSelectedOrgId] = React.useState<string>("ALL");
  const [resultFilter, setResultFilter] = React.useState<string>("ALL");

  const { organizations, isLoading: organizationsLoading } = useOrganizations();
  const { logs, isLoading } = useControlAuditLogs({
    search: searchQuery,
    organizationId: selectedOrgId,
    result: resultFilter !== "ALL" ? (resultFilter as "SUCCESS" | "FAILED" | "DENIED") : undefined,
  });

  const [selectedLog, setSelectedLog] = React.useState<PlatformAuditLog | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = React.useState(false);

  const handleOpenDetails = (log: PlatformAuditLog) => {
    setSelectedLog(log);
    setIsDetailsOpen(true);
  };

  return (
    <div className="space-y-6 select-none pb-8">
      {/* 1. Header with Read-Only Badge */}
      <PageHeader
        title="Security & Platform Audit Logs"
        description="Immutable administrative activity logs, tenant provisioning records, and security governance audit trail."
        actions={
          <Badge variant="outline" size="sm" className="gap-1.5 px-3 py-1 font-mono text-xs border-border bg-card">
            <Lock className="h-3 w-3 text-emerald-600" />
            <span>Read-Only Audit Ledger</span>
          </Badge>
        }
      />

      {/* 2. Toolbar & Filters */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search actor, action, tenant, details..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-9 text-xs bg-background"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {organizationsLoading && !organizations.length ? (
              <Skeleton className="h-9 w-[180px]" />
            ) : (
              <Select value={selectedOrgId} onValueChange={setSelectedOrgId}>
                <SelectTrigger className="h-9 text-xs w-[170px] bg-background">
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

            <Select value={resultFilter} onValueChange={setResultFilter}>
              <SelectTrigger className="h-9 text-xs w-[130px] bg-background">
                <SelectValue placeholder="Result" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Results</SelectItem>
                <SelectItem value="SUCCESS">Success</SelectItem>
                <SelectItem value="FAILED">Failed</SelectItem>
                <SelectItem value="DENIED">Denied</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* 3. Audit Logs Table */}
      {isLoading && logs.length === 0 ? (
        <TableSkeleton />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No audit events found"
          description="No security audit events match your search or filter parameters."
          actionLabel="Reset Filters"
          onAction={() => {
            setSearchQuery("");
            setSelectedOrgId("ALL");
            setResultFilter("ALL");
          }}
        />
      ) : (
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[160px]">Timestamp</TableHead>
                <TableHead>Actor / Role</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Target Tenant</TableHead>
                <TableHead>Resource</TableHead>
                <TableHead className="text-center">Result</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => (
                <TableRow
                  key={log.id}
                  className="cursor-pointer hover:bg-muted/40 transition-colors"
                  onClick={() => handleOpenDetails(log)}
                >
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    <div>
                      <p className="font-semibold text-foreground">
                        {new Date(log.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(log.timestamp).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs">
                    <p className="font-medium text-foreground">{log.actor}</p>
                    <p className="text-xs text-muted-foreground font-mono">{log.actorRole}</p>
                  </TableCell>
                  <TableCell className="font-mono text-xs font-semibold text-foreground">
                    <span className="bg-muted px-2 py-0.5 rounded border border-border">
                      {log.action}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {log.organizationName || "Platform System"}
                  </TableCell>
                  <TableCell className="text-xs font-mono text-muted-foreground">
                    {log.resource} ({log.resourceId})
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge
                      variant={log.result === "SUCCESS" ? "success" : "destructive"}
                      size="sm"
                      className="font-mono text-xs"
                    >
                      {log.result}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs gap-1"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenDetails(log);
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
      )}

      {/* 4. Audit Log Details Sheet */}
      <Sheet open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <SheetContent className="sm:max-w-md overflow-y-auto">
          {selectedLog && (
            <div className="space-y-6">
              <SheetHeader className="pb-3 border-b border-border">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs bg-muted px-2 py-0.5 rounded font-semibold">
                    {selectedLog.id}
                  </span>
                  <Badge variant={selectedLog.result === "SUCCESS" ? "success" : "destructive"} size="sm">
                    {selectedLog.result}
                  </Badge>
                </div>
                <SheetTitle className="text-base font-semibold text-foreground pt-1">
                  {selectedLog.action}
                </SheetTitle>
                <SheetDescription className="text-xs font-mono text-muted-foreground">
                  Logged at {new Date(selectedLog.timestamp).toISOString()}
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-2">
                <h4 className="text-xs font-semibold tracking-normal text-muted-foreground">
                  Security Event Context
                </h4>
                <div className="rounded-lg border border-border p-3.5 space-y-2 bg-card text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Actor:</span>
                    <span className="font-semibold text-foreground">{selectedLog.actor}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Role / Plane:</span>
                    <span className="font-mono text-foreground">{selectedLog.actorRole}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Email:</span>
                    <span className="font-mono text-foreground">{selectedLog.actorEmail}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">IP Address:</span>
                    <span className="font-mono text-foreground">{selectedLog.ipAddress}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Target Organization:</span>
                    <span className="font-semibold text-foreground">
                      {selectedLog.organizationName || "Global Platform"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Resource Affected:</span>
                    <span className="font-mono text-foreground">{selectedLog.resource} ({selectedLog.resourceId})</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-semibold tracking-normal text-muted-foreground">
                  Audit Details & Payload
                </h4>
                <div className="rounded-lg border border-border p-3.5 bg-muted/20 text-xs leading-relaxed text-foreground font-mono">
                  {selectedLog.details}
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
