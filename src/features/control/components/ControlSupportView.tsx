"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { MetricsSkeleton, ListSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import {
  Headphones,
  Search,
  AlertTriangle,
  CheckCircle2,
  Eye,
} from "lucide-react";
import { useSupportIssues, useOrganizations } from "../hooks/useControl";
import { SupportIssue, SupportPriority, SupportStatus } from "@/types/control";
import { PageHeader } from "@/components/layout/PageHeader";
import { MetricCard } from "@/components/common/MetricCard";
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

export function ControlSupportView() {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedOrgId, setSelectedOrgId] = React.useState<string>("ALL");
  const [statusFilter, setStatusFilter] = React.useState<string>("ALL");
  const [priorityFilter, setPriorityFilter] = React.useState<string>("ALL");

  const { organizations, isLoading: organizationsLoading } = useOrganizations();
  const { issues, isLoading, updateIssue } = useSupportIssues({
    search: searchQuery,
    organizationId: selectedOrgId,
    status: statusFilter !== "ALL" ? (statusFilter as SupportStatus) : undefined,
    priority: priorityFilter !== "ALL" ? (priorityFilter as SupportPriority) : undefined,
  });

  const [selectedIssue, setSelectedIssue] = React.useState<SupportIssue | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = React.useState(false);
  const [newNoteText, setNewNoteText] = React.useState("");
  const [isUpdating, setIsUpdating] = React.useState(false);

  const openTicketsCount = issues.filter((i) => i.status === "OPEN" || i.status === "IN_PROGRESS").length;
  const criticalCount = issues.filter((i) => i.priority === "CRITICAL" && i.status !== "RESOLVED" && i.status !== "CLOSED").length;
  const resolvedCount = issues.filter((i) => i.status === "RESOLVED" || i.status === "CLOSED").length;

  const handleOpenDetails = (issue: SupportIssue) => {
    setSelectedIssue(issue);
    setIsDetailsOpen(true);
  };

  const handleStatusChange = async (newStatus: SupportStatus) => {
    if (!selectedIssue) return;
    setIsUpdating(true);
    try {
      const updated = await updateIssue(selectedIssue.id, newStatus, undefined, newNoteText);
      setSelectedIssue(updated);
      setNewNoteText("");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIssue || !newNoteText.trim()) return;
    setIsUpdating(true);
    try {
      const updated = await updateIssue(selectedIssue.id, selectedIssue.status, undefined, newNoteText);
      setSelectedIssue(updated);
      setNewNoteText("");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="space-y-6 select-none pb-8">
      {/* 1. Header */}
      <PageHeader
        title="Support & Customer Operations"
        description="Review support requests, equipment issues and response deadlines"
      />

      {/* 2. Metrics */}
      {isLoading && !issues.length ? (
        <MetricsSkeleton count={3} grid="grid-cols-1 sm:grid-cols-3 gap-4" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <MetricCard
            title="Open Ticket Queue"
            value={openTicketsCount}
            secondaryValue="Awaiting Resolution"
            badge={openTicketsCount > 0 ? { text: "Action Needed", variant: "warning" } : { text: "Queue Clear", variant: "success" }}
            icon={<Headphones className="h-4 w-4 text-primary" />}
          />
          <MetricCard
            title="Critical / High Priority"
            value={criticalCount}
            secondaryValue="Priority Escalations"
            badge={criticalCount > 0 ? { text: "Urgent", variant: "error" } : undefined}
            icon={<AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400" />}
          />
          <MetricCard
            title="Resolved This Month"
            value={resolvedCount}
            secondaryValue="Closed Successfully"
            badge={{ text: "On SLA", variant: "success" }}
            icon={<CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
          />
        </div>
      )}

      {/* 3. Toolbar & Filters */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search ticket ID, subject, tenant..."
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

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 text-xs w-[130px] bg-background">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="OPEN">Open</SelectItem>
                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                <SelectItem value="WAITING">Waiting</SelectItem>
                <SelectItem value="RESOLVED">Resolved</SelectItem>
                <SelectItem value="CLOSED">Closed</SelectItem>
              </SelectContent>
            </Select>

            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="h-9 text-xs w-[130px] bg-background">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Priorities</SelectItem>
                <SelectItem value="CRITICAL">Critical</SelectItem>
                <SelectItem value="HIGH">High</SelectItem>
                <SelectItem value="MEDIUM">Medium</SelectItem>
                <SelectItem value="LOW">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* 4. Support Tickets Table */}
      {isLoading && issues.length === 0 ? (
        <ListSkeleton />
      ) : issues.length === 0 ? (
        <EmptyState
          icon={Headphones}
          title="No support tickets found"
          description="No issues match your current search and filter criteria."
          actionLabel="Reset Filters"
          onAction={() => {
            setSearchQuery("");
            setSelectedOrgId("ALL");
            setStatusFilter("ALL");
            setPriorityFilter("ALL");
          }}
        />
      ) : (
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[110px]">Ticket ID</TableHead>
                <TableHead>Customer Tenant</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-center">Priority</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead>Assigned To</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {issues.map((ticket) => (
                <TableRow
                  key={ticket.id}
                  className="cursor-pointer hover:bg-muted/40 transition-colors"
                  onClick={() => handleOpenDetails(ticket)}
                >
                  <TableCell className="font-mono text-xs font-semibold text-foreground">
                    <span className="bg-muted px-2 py-0.5 rounded border border-border">
                      {ticket.id}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs font-medium text-foreground">
                    <div>
                      <p className="font-semibold text-foreground">{ticket.organizationName}</p>
                      <p className="text-xs text-muted-foreground font-mono">{ticket.reportedBy}</p>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-foreground font-medium max-w-xs truncate">
                    {ticket.subject}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" size="sm" className="font-mono text-xs">
                      {ticket.category}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge
                      variant={
                        ticket.priority === "CRITICAL"
                          ? "destructive"
                          : ticket.priority === "HIGH"
                          ? "warning"
                          : "secondary"
                      }
                      size="sm"
                      className="text-xs"
                    >
                      {ticket.priority}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge
                      variant={
                        ticket.status === "RESOLVED" || ticket.status === "CLOSED"
                          ? "success"
                          : ticket.status === "IN_PROGRESS"
                          ? "info"
                          : "neutral"
                      }
                      size="sm"
                      className="text-xs"
                    >
                      {ticket.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground font-mono truncate">
                    {ticket.assignedTo || "Unassigned"}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs gap-1"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenDetails(ticket);
                      }}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Manage
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* 5. Ticket Details Sheet */}
      <Sheet open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <SheetContent className="sm:max-w-lg overflow-y-auto">
          {selectedIssue && (
            <div className="space-y-6">
              <SheetHeader className="pb-3 border-b border-border">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs bg-muted px-2 py-0.5 rounded font-semibold">
                    {selectedIssue.id}
                  </span>
                  <Badge
                    variant={selectedIssue.priority === "CRITICAL" ? "destructive" : "warning"}
                    size="sm"
                  >
                    {selectedIssue.priority}
                  </Badge>
                </div>
                <SheetTitle className="text-base font-semibold text-foreground pt-1">
                  {selectedIssue.subject}
                </SheetTitle>
                <SheetDescription className="text-xs text-muted-foreground">
                  Reported by {selectedIssue.reportedBy} ({selectedIssue.organizationName})
                </SheetDescription>
              </SheetHeader>

              {/* Status Selector Bar */}
              <div className="rounded-lg border border-border p-3 bg-muted/30 space-y-2 text-xs">
                <span className="text-muted-foreground font-semibold uppercase block">Update Ticket Status:</span>
                <div className="flex flex-wrap gap-1.5">
                  {(["OPEN", "IN_PROGRESS", "WAITING", "RESOLVED", "CLOSED"] as SupportStatus[]).map(
                    (st) => (
                      <Button
                        key={st}
                        variant={selectedIssue.status === st ? "default" : "outline"}
                        size="sm"
                        className="h-7 px-2.5 text-xs font-mono"
                        disabled={isUpdating}
                        onClick={() => handleStatusChange(st)}
                      >
                        {st}
                      </Button>
                    )
                  )}
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold tracking-normal text-muted-foreground">
                  Problem Description
                </h4>
                <div className="rounded-lg border border-border p-3.5 bg-card text-xs leading-relaxed text-foreground">
                  {selectedIssue.description}
                </div>
              </div>

              {/* Internal Notes / Triage Log */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold tracking-normal text-muted-foreground">
                  Internal Triage Notes
                </h4>

                <form onSubmit={handleAddNote} className="space-y-2">
                  <Input
                    placeholder="Add an internal diagnostic or triage note..."
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    className="h-8 text-xs bg-background"
                  />
                  <Button type="submit" size="sm" className="h-7 text-xs font-medium" disabled={isUpdating || !newNoteText.trim()}>
                    Post Note
                  </Button>
                </form>

                <div className="space-y-2 pt-2">
                  {selectedIssue.internalNotes && selectedIssue.internalNotes.length > 0 ? (
                    selectedIssue.internalNotes.map((note) => (
                      <div key={note.id} className="rounded-lg border border-border p-2.5 bg-muted/20 text-xs space-y-1">
                        <div className="flex justify-between text-xs font-mono text-muted-foreground">
                          <span className="font-semibold text-foreground">{note.author}</span>
                          <span>{new Date(note.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                        </div>
                        <p className="text-xs text-foreground">{note.text}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-muted-foreground italic">No internal notes added yet.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
