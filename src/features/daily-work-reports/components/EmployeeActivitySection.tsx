"use client";

import * as React from "react";
import { Users, Search } from "lucide-react";
import {
  AttendanceStatus,
  DutyStatus,
  EmployeeActivityItem,
  ShiftCompletionStatus,
  ShiftNameType,
} from "@/types/daily-work-reports";
import { formatVolume } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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

interface EmployeeActivitySectionProps {
  employees: EmployeeActivityItem[];
  bunkName: string;
  scopeLabel: string;
}

function attendanceVariant(
  status: AttendanceStatus
): "success" | "info" | "warning" | "destructive" | "neutral" {
  switch (status) {
    case "Present":
      return "success";
    case "On Duty":
      return "info";
    case "Late":
    case "Half Day":
      return "warning";
    case "Leave":
      return "destructive";
    default:
      return "neutral";
  }
}

function dutyVariant(
  status: DutyStatus
): "success" | "info" | "warning" | "neutral" {
  switch (status) {
    case "Completed Duty":
      return "success";
    case "Active on Forecourt":
      return "info";
    case "Handover Pending":
      return "warning";
    default:
      return "neutral";
  }
}

function completionVariant(
  status: ShiftCompletionStatus
): "success" | "info" | "warning" | "neutral" {
  switch (status) {
    case "Verified":
    case "Completed":
      return "success";
    case "In Progress":
      return "info";
    case "Pending Handover":
      return "warning";
    default:
      return "neutral";
  }
}

export function EmployeeActivitySection({
  employees,
  bunkName,
  scopeLabel,
}: EmployeeActivitySectionProps) {
  const [search, setSearch] = React.useState("");
  const [shiftFilter, setShiftFilter] = React.useState<"ALL" | ShiftNameType>(
    "ALL"
  );

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((emp) => {
      const matchesShift =
        shiftFilter === "ALL" || emp.assignedShift === shiftFilter;
      const matchesQuery =
        !q ||
        emp.employeeName.toLowerCase().includes(q) ||
        emp.employeeId.toLowerCase().includes(q) ||
        emp.role.toLowerCase().includes(q);
      return matchesShift && matchesQuery;
    });
  }, [employees, search, shiftFilter]);

  return (
    <Card className="border-border bg-card">
      <CardHeader className="pb-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              Employee Activity Report
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Forecourt attendance, duty status, and shift completion for{" "}
              <span className="font-medium text-foreground">{bunkName}</span> ({scopeLabel}).
            </CardDescription>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-2.5" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search employee or ID..."
                className="h-8 pl-8 text-xs w-full sm:w-[200px] bg-background"
              />
            </div>

            <Select
              value={shiftFilter}
              onValueChange={(v) => setShiftFilter(v as "ALL" | ShiftNameType)}
            >
              <SelectTrigger className="h-8 w-full sm:w-[160px] text-xs bg-background">
                <SelectValue placeholder="All Shifts" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Shifts</SelectItem>
                <SelectItem value="Morning Shift">Morning Shift</SelectItem>
                <SelectItem value="Afternoon Shift">Afternoon Shift</SelectItem>
                <SelectItem value="Night Shift">Night Shift</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {/* Desktop Table */}
        <div className="hidden md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee ID</TableHead>
                <TableHead>Employee Name</TableHead>
                <TableHead>Assigned Shift</TableHead>
                <TableHead>Nozzles</TableHead>
                <TableHead>Attendance Status</TableHead>
                <TableHead>Duty Status</TableHead>
                <TableHead>Shift Completion</TableHead>
                <TableHead className="text-right">Dispensed Vol.</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="text-center text-xs text-muted-foreground py-8"
                  >
                    No employees match the current filter.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((emp) => (
                  <TableRow key={emp.employeeId}>
                    <TableCell className="font-mono text-xs font-semibold">
                      {emp.employeeId}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-xs text-foreground">
                        {emp.employeeName}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {emp.role}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs font-medium">
                      {emp.assignedShift}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {emp.nozzlesHandled}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={attendanceVariant(emp.attendanceStatus)}
                        size="sm"
                      >
                        {emp.attendanceStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={dutyVariant(emp.dutyStatus)} size="sm">
                        {emp.dutyStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={completionVariant(emp.shiftCompletionStatus)}
                        size="sm"
                      >
                        {emp.shiftCompletionStatus}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold">
                      {formatVolume(emp.fuelDispensedLitres)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Mobile Cards */}
        <div className="grid grid-cols-1 gap-3 md:hidden">
          {filtered.map((emp) => (
            <div
              key={emp.employeeId}
              className="rounded-lg border border-border p-3 space-y-2 bg-background"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold text-xs">{emp.employeeName}</div>
                  <div className="text-xs font-mono text-muted-foreground">
                    {emp.employeeId} • {emp.assignedShift}
                  </div>
                </div>
                <span className="font-mono text-xs font-semibold text-primary">
                  {formatVolume(emp.fuelDispensedLitres)}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant={attendanceVariant(emp.attendanceStatus)} size="sm">
                  {emp.attendanceStatus}
                </Badge>
                <Badge variant={dutyVariant(emp.dutyStatus)} size="sm">
                  {emp.dutyStatus}
                </Badge>
                <Badge
                  variant={completionVariant(emp.shiftCompletionStatus)}
                  size="sm"
                >
                  {emp.shiftCompletionStatus}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
