"use client";

import * as React from "react";
import {
  Users,
  Search,
  CheckCircle2,
  Clock,
  RotateCw,
  Eye,
  AlertCircle,
  Phone,
  Mail,
  MapPin,
  Calendar,
  ShieldAlert,
  ChevronRight,
  UserCheck,
  Plus,
  Edit2,
  UserX,
  Loader2,
  Check,
} from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/status/StatusBadge";
import { ShiftStatusBadge } from "@/features/shifts/components/ShiftStatusBadge";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useAuth } from "@/lib/auth/AuthContext";
import { useShell } from "@/components/layout/ShellContext";
import { useStationAttendants, AttendantWithShiftStatus } from "../hooks/useStationAttendants";
import { ROUTES } from "@/lib/constants/routes";
import { format } from "date-fns";

export function ManagerPumpAttendantsView() {
  const { user } = useAuth();
  const { currentStation } = useShell();

  const stationId = currentStation?.id || user?.stationId || "stn-01";
  const stationName = currentStation?.name || user?.stationName || "Assigned Station";

  const {
    filteredAttendants,
    summary,
    isLoading,
    error,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    shiftFilter,
    setShiftFilter,
    createAttendant,
    updateAttendant,
    toggleAttendantStatus,
    refetch,
  } = useStationAttendants(stationId);

  const [selectedAttendant, setSelectedAttendant] = React.useState<AttendantWithShiftStatus | null>(null);
  const [detailsOpen, setDetailsOpen] = React.useState(false);

  // Add attendant modal state
  const [createModalOpen, setCreateModalOpen] = React.useState(false);
  const [createForm, setCreateForm] = React.useState({ name: "", email: "", phone: "" });
  const [isCreating, setIsCreating] = React.useState(false);
  const [createError, setCreateError] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  // Edit attendant modal state
  const [editModalOpen, setEditModalOpen] = React.useState(false);
  const [editForm, setEditForm] = React.useState({ id: "", name: "", email: "", phone: "", status: "Active" as "Active" | "Inactive" });
  const [isEditing, setIsEditing] = React.useState(false);
  const [editError, setEditError] = React.useState<string | null>(null);

  const handleInspect = (item: AttendantWithShiftStatus) => {
    setSelectedAttendant(item);
    setDetailsOpen(true);
  };

  const handleOpenEdit = (item: AttendantWithShiftStatus) => {
    setEditForm({
      id: item.user.id,
      name: item.user.name,
      email: item.user.email,
      phone: item.user.phone,
      status: item.user.status,
    });
    setEditError(null);
    setEditModalOpen(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    if (!createForm.name.trim()) {
      setCreateError("Full name is required.");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!createForm.email.trim() || !emailRegex.test(createForm.email.trim())) {
      setCreateError("A valid email address is required.");
      return;
    }
    if (!createForm.phone.trim() || createForm.phone.trim().length < 7) {
      setCreateError("A valid phone number is required (min 7 digits).");
      return;
    }

    try {
      setIsCreating(true);
      await createAttendant({
        name: createForm.name,
        email: createForm.email,
        phone: createForm.phone,
      });
      setCreateModalOpen(false);
      setCreateForm({ name: "", email: "", phone: "" });
      setSuccessMessage(`Pump Attendant "${createForm.name}" created and assigned to ${stationName}.`);
      setTimeout(() => setSuccessMessage(null), 5000);
    } catch (err: unknown) {
      setCreateError(err instanceof Error ? err.message : "Failed to create pump attendant.");
    } finally {
      setIsCreating(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditError(null);

    if (!editForm.name.trim()) {
      setEditError("Full name is required.");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!editForm.email.trim() || !emailRegex.test(editForm.email.trim())) {
      setEditError("A valid email address is required.");
      return;
    }
    if (!editForm.phone.trim() || editForm.phone.trim().length < 7) {
      setEditError("A valid phone number is required.");
      return;
    }

    try {
      setIsEditing(true);
      await updateAttendant(editForm.id, {
        name: editForm.name,
        email: editForm.email,
        phone: editForm.phone,
        status: editForm.status,
      });
      setEditModalOpen(false);
      setSuccessMessage(`Attendant profile for "${editForm.name}" updated successfully.`);
      setTimeout(() => setSuccessMessage(null), 5000);
    } catch (err: unknown) {
      setEditError(err instanceof Error ? err.message : "Failed to update pump attendant.");
    } finally {
      setIsEditing(false);
    }
  };

  const handleToggleStatus = async (item: AttendantWithShiftStatus) => {
    try {
      await toggleAttendantStatus(item.user.id, item.user.status);
      const actionName = item.user.status === "Active" ? "deactivated" : "activated";
      setSuccessMessage(`Attendant "${item.user.name}" has been ${actionName}.`);
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to change attendant status.");
    }
  };

  return (
    <div className="space-y-6 pb-20 select-none">
      <PageHeader
        title="Staff Management"
        description={`Station attendant profiles, active shift assignments, and verification readiness for ${stationName}.`}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isLoading}
              className="text-xs h-8"
            >
              <RotateCw className={`mr-1.5 h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
              Refresh Roster
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={() => {
                setCreateError(null);
                setCreateModalOpen(true);
              }}
              className="text-xs h-8 gap-1.5 bg-primary"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Pump Attendant</span>
            </Button>
          </div>
        }
      />

      <div className="px-4 sm:px-6 max-w-7xl mx-auto space-y-6">
        {successMessage && (
          <Alert className="border-emerald-500/40 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-300">
            <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <AlertTitle className="text-xs font-semibold">Success</AlertTitle>
            <AlertDescription className="text-xs">{successMessage}</AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Roster Error</AlertTitle>
            <AlertDescription className="text-xs">{error}</AlertDescription>
          </Alert>
        )}

        {/* 1. Summary Cards */}
        {isLoading && !summary ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-lg" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border-border bg-card">
              <CardHeader className="p-4 pb-1">
                <CardTitle className="text-xs text-muted-foreground uppercase font-semibold">
                  Total Attendants
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="text-2xl font-semibold font-mono text-foreground">
                  {summary?.totalAttendants ?? 0}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">Assigned to this station</p>
              </CardContent>
            </Card>

            <Card className="border-border bg-card">
              <CardHeader className="p-4 pb-1">
                <CardTitle className="text-xs text-emerald-700 dark:text-emerald-400 uppercase font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Active Operators
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="text-2xl font-semibold font-mono text-emerald-600 dark:text-emerald-400">
                  {summary?.activeAttendants ?? 0}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">Available for deployment</p>
              </CardContent>
            </Card>

            <Card className="border-border bg-card">
              <CardHeader className="p-4 pb-1">
                <CardTitle className="text-xs text-primary uppercase font-semibold flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  Currently On Shift
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="text-2xl font-semibold font-mono text-primary">
                  {summary?.currentlyOnShift ?? 0}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">Active dispensing shift</p>
              </CardContent>
            </Card>

            <Card className="border-border bg-card">
              <CardHeader className="p-4 pb-1">
                <CardTitle className="text-xs text-amber-700 dark:text-amber-400 uppercase font-semibold flex items-center gap-1.5">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Pending Verification
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="text-2xl font-semibold font-mono text-amber-600 dark:text-amber-400">
                  {summary?.pendingVerification ?? 0}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">Require manager check</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* 2. Filter Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card p-3 rounded-lg border border-border">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, phone, or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs"
            />
          </div>

          <div className="flex items-center gap-2">
            <Select
              value={statusFilter}
              onValueChange={(val) => setStatusFilter(val as "Active" | "Inactive" | "ALL")}
            >
              <SelectTrigger className="w-[130px] h-9 text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={shiftFilter}
              onValueChange={(val) => setShiftFilter(val as "ALL" | "ON_SHIFT" | "OFF_SHIFT")}
            >
              <SelectTrigger className="w-[140px] h-9 text-xs">
                <SelectValue placeholder="Shift" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Shifts</SelectItem>
                <SelectItem value="ON_SHIFT">On Shift Now</SelectItem>
                <SelectItem value="OFF_SHIFT">Off Duty</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* 3. Table / Mobile Cards */}
        {isLoading && !filteredAttendants.length ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        ) : filteredAttendants.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No pump attendants found"
            description="No attendants match your current search query or filter criteria."
            actionLabel="Reset Filters"
            onAction={() => {
              setSearchQuery("");
              setStatusFilter("ALL");
              setShiftFilter("ALL");
            }}
          />
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block rounded-lg border border-border bg-card overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Attendant Name</TableHead>
                    <TableHead>Contact Phone</TableHead>
                    <TableHead>Current Shift</TableHead>
                    <TableHead>Verification Status</TableHead>
                    <TableHead>Account Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAttendants.map((item) => (
                    <TableRow
                      key={item.user.id}
                      className="cursor-pointer hover:bg-muted/40 transition-colors"
                      onClick={() => handleInspect(item)}
                    >
                      <TableCell className="font-medium text-xs text-foreground">
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold text-xs">
                            {item.user.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-semibold text-foreground">{item.user.name}</p>
                            <p className="text-xs text-muted-foreground font-mono">{item.user.id}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs font-mono text-muted-foreground">
                        {item.user.phone}
                      </TableCell>
                      <TableCell>
                        {item.currentShift ? (
                          <div className="flex items-center gap-1.5">
                            <ShiftStatusBadge status={item.currentShift.status} size="sm" />
                            <span className="text-xs font-mono text-muted-foreground">
                              {item.currentShift.shiftCode}
                            </span>
                          </div>
                        ) : (
                          <Badge variant="outline" size="sm" className="text-xs text-muted-foreground">
                            Off Duty
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {item.hasPendingVerification ? (
                          <Badge variant="warning" size="sm" className="text-xs gap-1">
                            <ShieldAlert className="h-3 w-3" />
                            {item.pendingVerificationCount} Pending
                          </Badge>
                        ) : (
                          <Badge variant="success" size="sm" className="text-xs gap-1">
                            <CheckCircle2 className="h-3 w-3" />
                            Up to date
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={item.user.status} size="sm" />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
                            title="Edit attendant details"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenEdit(item);
                            }}
                          >
                            <Edit2 className="h-3 w-3" />
                            <span className="hidden xl:inline">Edit</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className={`h-7 px-2 text-xs gap-1 ${
                              item.user.status === "Active"
                                ? "text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                                : "text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                            }`}
                            title={item.user.status === "Active" ? "Deactivate attendant" : "Activate attendant"}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleStatus(item);
                            }}
                          >
                            {item.user.status === "Active" ? (
                              <>
                                <UserX className="h-3 w-3" />
                                <span className="hidden xl:inline">Deactivate</span>
                              </>
                            ) : (
                              <>
                                <UserCheck className="h-3 w-3" />
                                <span className="hidden xl:inline">Activate</span>
                              </>
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs gap-1 text-primary hover:bg-primary/10"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleInspect(item);
                            }}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>View</span>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Cards View */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {filteredAttendants.map((item) => (
                <Card
                  key={item.user.id}
                  className="border-border hover:border-primary/40 transition-colors cursor-pointer"
                  onClick={() => handleInspect(item)}
                >
                  <CardHeader className="p-4 pb-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="h-7 w-7 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold text-xs">
                          {item.user.name.charAt(0)}
                        </div>
                        <div>
                          <h4 className="text-sm font-semibold text-foreground">{item.user.name}</h4>
                          <p className="text-xs text-muted-foreground font-mono">{item.user.phone}</p>
                        </div>
                      </div>
                      <StatusBadge status={item.user.status} size="sm" />
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 pt-1 space-y-2">
                    <div className="flex items-center justify-between text-xs pt-1 border-t border-border/50">
                      <span className="text-muted-foreground">Shift:</span>
                      {item.currentShift ? (
                        <div className="flex items-center gap-1">
                          <ShiftStatusBadge status={item.currentShift.status} size="sm" />
                          <span className="font-mono text-xs text-muted-foreground">
                            {item.currentShift.shiftCode}
                          </span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">Off Duty</span>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Verification:</span>
                      {item.hasPendingVerification ? (
                        <Badge variant="warning" size="sm" className="text-xs">
                          {item.pendingVerificationCount} Pending
                        </Badge>
                      ) : (
                        <Badge variant="success" size="sm" className="text-xs">
                          Up to date
                        </Badge>
                      )}
                    </div>
                    {/* Mobile Card Action Toolbar */}
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/50">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-xs gap-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEdit(item);
                        }}
                      >
                        <Edit2 className="h-3 w-3" />
                        <span>Edit</span>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-xs gap-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleStatus(item);
                        }}
                      >
                        {item.user.status === "Active" ? "Deactivate" : "Activate"}
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="h-7 px-2 text-xs gap-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleInspect(item);
                        }}
                      >
                        <Eye className="h-3 w-3" />
                        <span>Details</span>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Attendant Details Sheet */}
      <Sheet open={detailsOpen} onOpenChange={setDetailsOpen}>
        <SheetContent className="sm:max-w-md overflow-y-auto">
          {selectedAttendant && (
            <div className="space-y-6">
              <SheetHeader className="text-left">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold text-sm">
                    {selectedAttendant.user.name.charAt(0)}
                  </div>
                  <div>
                    <SheetTitle className="text-lg font-semibold">{selectedAttendant.user.name}</SheetTitle>
                    <SheetDescription className="text-xs font-mono">
                      {selectedAttendant.user.id}
                    </SheetDescription>
                  </div>
                </div>
              </SheetHeader>

              {/* Profile Card */}
              <div className="space-y-3 rounded-lg border border-border p-3.5 bg-muted/20 text-xs">
                <div className="flex justify-between py-1 border-b border-border/50">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Phone className="h-3 w-3" /> Phone
                  </span>
                  <span className="font-mono font-medium text-foreground">{selectedAttendant.user.phone}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border/50">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Mail className="h-3 w-3" /> Email
                  </span>
                  <span className="font-medium text-foreground">{selectedAttendant.user.email}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border/50">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <MapPin className="h-3 w-3" /> Assigned Station
                  </span>
                  <span className="font-medium text-foreground">{stationName}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-muted-foreground">Account Status</span>
                  <StatusBadge status={selectedAttendant.user.status} size="sm" />
                </div>
              </div>

              {/* Current Shift Section */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold tracking-normal text-muted-foreground flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-primary" />
                  Active Shift
                </h4>

                {selectedAttendant.currentShift ? (
                  <Card className="border-border bg-card p-3 shadow-2xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs text-foreground">
                        {selectedAttendant.currentShift.name}
                      </span>
                      <ShiftStatusBadge status={selectedAttendant.currentShift.status} size="sm" />
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                      <div>
                        <span>Code: </span>
                        <span className="font-mono text-foreground">
                          {selectedAttendant.currentShift.shiftCode}
                        </span>
                      </div>
                      <div>
                        <span>Window: </span>
                        <span className="font-mono text-foreground">
                          {selectedAttendant.currentShift.startTime} - {selectedAttendant.currentShift.endTime}
                        </span>
                      </div>
                    </div>
                  </Card>
                ) : (
                  <p className="text-xs text-muted-foreground italic bg-muted/30 p-3 rounded-lg border border-border/60">
                    Attendant is currently not on duty.
                  </p>
                )}
              </div>

              {/* Recent Shift History */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold tracking-normal text-muted-foreground flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-primary" />
                  Recent Shifts ({selectedAttendant.recentShifts.length})
                </h4>

                <div className="space-y-1.5">
                  {selectedAttendant.recentShifts.map((s) => (
                    <div
                      key={s.id}
                      className="p-2.5 rounded-lg border border-border/80 bg-card flex items-center justify-between text-xs shadow-2xs"
                    >
                      <div>
                        <p className="font-semibold text-foreground">{s.name}</p>
                        <p className="text-xs text-muted-foreground font-mono">
                          {format(new Date(s.shiftDate), "dd MMM yyyy")} • {s.startTime}-{s.endTime}
                        </p>
                      </div>
                      <ShiftStatusBadge status={s.status} size="sm" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Actions */}
              <div className="pt-3 border-t border-border flex flex-col gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setDetailsOpen(false);
                    handleOpenEdit(selectedAttendant);
                  }}
                  className="w-full text-xs justify-between"
                >
                  <span className="flex items-center gap-1.5">
                    <Edit2 className="h-3.5 w-3.5" />
                    Edit Attendant Profile
                  </span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>

                <Button variant="outline" size="sm" asChild className="w-full text-xs justify-between">
                  <Link href={ROUTES.MANAGER.SHIFTS}>
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" />
                      View All Shift Operations
                    </span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>

                <Button variant="outline" size="sm" asChild className="w-full text-xs justify-between">
                  <Link href={ROUTES.MANAGER.VERIFICATION}>
                    <span className="flex items-center gap-1.5">
                      <UserCheck className="h-3.5 w-3.5" />
                      Open Verification Queue
                    </span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* 4. Add Pump Attendant Modal (Station-Scoped) */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              Add Pump Attendant
            </DialogTitle>
            <DialogDescription className="text-xs">
              Register a new operational attendant assigned strictly to <strong>{stationName}</strong>.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-4 pt-2">
            {createError && (
              <Alert variant="destructive" className="py-2">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-xs">{createError}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="attendant-name" className="text-xs font-semibold">
                Full Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="attendant-name"
                placeholder="e.g. Suresh Kumar"
                value={createForm.name}
                onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                className="h-9 text-xs"
                disabled={isCreating}
                autoFocus
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="attendant-email" className="text-xs font-semibold">
                Email Address <span className="text-destructive">*</span>
              </Label>
              <Input
                id="attendant-email"
                type="email"
                placeholder="e.g. suresh.kumar@highwayfuels.com"
                value={createForm.email}
                onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                className="h-9 text-xs"
                disabled={isCreating}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="attendant-phone" className="text-xs font-semibold">
                Mobile Number <span className="text-destructive">*</span>
              </Label>
              <Input
                id="attendant-phone"
                placeholder="e.g. +91 98480 54321"
                value={createForm.phone}
                onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                className="h-9 text-xs font-mono"
                disabled={isCreating}
              />
            </div>

            {/* Scoped Role (Locked) */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-muted-foreground">
                Role (Restricted to Attendant)
              </Label>
              <Input
                value="PUMP_OPERATOR (Pump Attendant)"
                disabled
                className="h-9 text-xs bg-muted/60 text-muted-foreground font-mono"
              />
              <p className="text-xs text-muted-foreground">
                Station Managers can only provision Pump Attendants.
              </p>
            </div>

            {/* Scoped Station (Locked) */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-muted-foreground">
                Assigned Station
              </Label>
              <Input
                value={`${stationName} (${stationId})`}
                disabled
                className="h-9 text-xs bg-muted/60 text-muted-foreground font-mono"
              />
              <p className="text-xs text-muted-foreground">
                Attendant is automatically scoped to your station.
              </p>
            </div>

            <DialogFooter className="pt-2 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCreateModalOpen(false)}
                disabled={isCreating}
                className="text-xs h-9"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isCreating}
                className="text-xs h-9 gap-1.5 bg-primary"
              >
                {isCreating ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Provisioning...</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" />
                    <span>Provision Attendant</span>
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 5. Edit Pump Attendant Modal */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold flex items-center gap-2">
              <Edit2 className="h-4 w-4 text-primary" />
              Edit Pump Attendant Profile
            </DialogTitle>
            <DialogDescription className="text-xs">
              Update contact information and operational account status.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleEditSubmit} className="space-y-4 pt-2">
            {editError && (
              <Alert variant="destructive" className="py-2">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-xs">{editError}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="edit-name" className="text-xs font-semibold">
                Full Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-name"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="h-9 text-xs"
                disabled={isEditing}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-email" className="text-xs font-semibold">
                Email Address <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-email"
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                className="h-9 text-xs"
                disabled={isEditing}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-phone" className="text-xs font-semibold">
                Mobile Number <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-phone"
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                className="h-9 text-xs font-mono"
                disabled={isEditing}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-status" className="text-xs font-semibold">
                Account Status
              </Label>
              <Select
                value={editForm.status}
                onValueChange={(val) => setEditForm({ ...editForm, status: val as "Active" | "Inactive" })}
                disabled={isEditing}
              >
                <SelectTrigger id="edit-status" className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active (Eligible for shifts)</SelectItem>
                  <SelectItem value="Inactive">Inactive (Suspended)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="pt-2 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditModalOpen(false)}
                disabled={isEditing}
                className="text-xs h-9"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isEditing}
                className="text-xs h-9 gap-1.5 bg-primary"
              >
                {isEditing ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save Changes</span>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
