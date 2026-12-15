"use client";

import * as React from "react";
import {
  Fuel,
  Gauge,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Search,
  Plus,
  Filter,
  Download,
  Eye,
  Sparkles,
  SlidersHorizontal,
  FileSpreadsheet,
  ShieldCheck,
  Building2,
  Users,
  Layers,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useShell } from "@/components/layout/ShellContext";
import { PageHeader } from "@/components/layout/PageHeader";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { StatusBadge } from "@/components/status/StatusBadge";
import { StatusDot } from "@/components/status/StatusDot";
import { MetricCard } from "@/components/common/MetricCard";
import { EmptyState } from "@/components/common/EmptyState";
import { BunkOSStatus } from "@/types/common";
import { ROLES } from "@/lib/constants/roles";
import { formatCurrency, formatVolume, formatMeterReading } from "@/lib/utils";

const allStatuses: BunkOSStatus[] = [
  "Active",
  "Inactive",
  "Pending",
  "Approved",
  "Rejected",
  "Completed",
  "Failed",
  "Warning",
  "Expired",
  "Overdue",
  "In Progress",
];

interface NozzleReadingRow {
  id: string;
  dispenser: string;
  nozzle: string;
  fuelType: "MS (Petrol)" | "HSD (Diesel)" | "XP95" | "CNG";
  openingReading: number;
  closingReading: number;
  salesVolume: number;
  ratePerLitre: number;
  totalAmount: number;
  operator: string;
  status: BunkOSStatus;
}

const sampleNozzleData: NozzleReadingRow[] = [
  {
    id: "NZ-01",
    dispenser: "Dispenser 01 (Bay A)",
    nozzle: "N1 - Motor Spirit",
    fuelType: "MS (Petrol)",
    openingReading: 48920.45,
    closingReading: 49450.8,
    salesVolume: 530.35,
    ratePerLitre: 106.85,
    totalAmount: 56667.9,
    operator: "Ramesh Kannan",
    status: "Completed",
  },
  {
    id: "NZ-02",
    dispenser: "Dispenser 01 (Bay A)",
    nozzle: "N2 - High Speed Diesel",
    fuelType: "HSD (Diesel)",
    openingReading: 124500.1,
    closingReading: 125820.5,
    salesVolume: 1320.4,
    ratePerLitre: 94.6,
    totalAmount: 124909.84,
    operator: "Ramesh Kannan",
    status: "Completed",
  },
  {
    id: "NZ-03",
    dispenser: "Dispenser 02 (Bay B)",
    nozzle: "N3 - Premium XP95",
    fuelType: "XP95",
    openingReading: 18450.0,
    closingReading: 18620.25,
    salesVolume: 170.25,
    ratePerLitre: 114.2,
    totalAmount: 19442.55,
    operator: "Suresh Patil",
    status: "In Progress",
  },
  {
    id: "NZ-04",
    dispenser: "Dispenser 02 (Bay B)",
    nozzle: "N4 - High Speed Diesel",
    fuelType: "HSD (Diesel)",
    openingReading: 89340.6,
    closingReading: 89340.6,
    salesVolume: 0.0,
    ratePerLitre: 94.6,
    totalAmount: 0.0,
    operator: "Unassigned",
    status: "Pending",
  },
  {
    id: "NZ-05",
    dispenser: "Dispenser 03 (Bay C)",
    nozzle: "N5 - Motor Spirit",
    fuelType: "MS (Petrol)",
    openingReading: 63120.0,
    closingReading: 63890.5,
    salesVolume: 770.5,
    ratePerLitre: 106.85,
    totalAmount: 82327.93,
    operator: "Anand Verma",
    status: "Warning",
  },
];

function ShowcaseContent() {
  const { role, setRole, plane, currentStation } = useShell();
  const [btnLoading, setBtnLoading] = React.useState(false);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [switchVal, setSwitchVal] = React.useState(true);
  const [radioVal, setRadioVal] = React.useState("cash");
  const [selectedFuel, setSelectedFuel] = React.useState("ms");

  const breadcrumbs = [
    { label: "Application Shell", href: "/" },
    { label: `${ROLES[role]?.label || role} Overview`, active: true },
  ];

  return (
    <>
      <PageHeader
        title="BunkOS Application Shell & UI Foundation"
        description="Production responsive SaaS shell with role-driven navigation, station scoping, live notifications, and operational primitives."
        breadcrumbs={<Breadcrumbs items={breadcrumbs} />}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setBtnLoading(!btnLoading)}
            >
              <Sparkles className="h-3.5 w-3.5 mr-1" />
              Toggle Loading
            </Button>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Test Dialog
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Log Fuel Dip Measurement</DialogTitle>
                  <DialogDescription>
                    Enter calibrated dip rod and water finder readings for Underground Tank #1 (MS).
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-3">
                  <div className="grid gap-1.5">
                    <Label htmlFor="dip-level" required>
                      Dip Level (Centimetres)
                    </Label>
                    <Input
                      id="dip-level"
                      placeholder="e.g. 182.5"
                      defaultValue="184.2"
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="water-level">Water Dip (mm)</Label>
                    <Input
                      id="water-level"
                      placeholder="e.g. 0.0"
                      defaultValue="0.0"
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="dip-notes">Operator Notes</Label>
                    <Textarea
                      id="dip-notes"
                      placeholder="Add any dip test observations..."
                      rows={2}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline">Cancel</Button>
                  </DialogClose>
                  <Button onClick={() => setDialogOpen(false)}>Save Reading</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      <div className="space-y-6 mt-6">
        {/* ROLE SIMULATOR BANNER */}
        <Card className="border-primary/30 bg-primary/5 shadow-2xs">
          <CardContent className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold tracking-normal text-primary">
                  Interactive Role & Plane Simulator
                </span>
                <Badge variant="default" size="sm">
                  {plane} PLANE
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Switch roles to verify how the sidebar navigation groups, permissions, station scopes, and topbar reconfigure dynamically.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                variant={role === "DEALER_OWNER" ? "default" : "outline"}
                size="sm"
                onClick={() => setRole("DEALER_OWNER")}
                className="text-xs h-8"
              >
                <Building2 className="h-3.5 w-3.5 mr-1.5" />
                Dealer / Owner
              </Button>
              <Button
                variant={role === "STATION_MANAGER" ? "default" : "outline"}
                size="sm"
                onClick={() => setRole("STATION_MANAGER")}
                className="text-xs h-8"
              >
                <ShieldCheck className="h-3.5 w-3.5 mr-1.5" />
                Station Manager
              </Button>
              <Button
                variant={role === "PUMP_OPERATOR" ? "default" : "outline"}
                size="sm"
                onClick={() => setRole("PUMP_OPERATOR")}
                className="text-xs h-8"
              >
                <Users className="h-3.5 w-3.5 mr-1.5" />
                Pump Attendant
              </Button>
              <Button
                variant={role === "SUPER_ADMIN" ? "default" : "outline"}
                size="sm"
                onClick={() => setRole("SUPER_ADMIN")}
                className="text-xs h-8"
              >
                <Layers className="h-3.5 w-3.5 mr-1.5" />
                Control Plane
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 1. KEY OPERATIONAL METRICS */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold tracking-normal text-muted-foreground">
              {currentStation ? `${currentStation.name} Telemetry` : "Global Fleet Telemetry"}
            </h2>
            <span className="text-xs text-muted-foreground">
              Live Station Summary
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              title="Today's Fuel Volume"
              value={formatVolume(2811.5)}
              secondaryValue="Across 6 Nozzles"
              change={{ value: 8.4, trend: "up", label: "vs yesterday" }}
              icon={<Fuel className="h-4 w-4 text-primary" />}
              badge={{ text: "On Track", variant: "success" }}
            />

            <MetricCard
              title="Gross Fuel Revenue"
              value={formatCurrency(283348)}
              secondaryValue="Shift A+B"
              change={{ value: 12.1, trend: "up", label: "vs target" }}
              icon={<TrendingUp className="h-4 w-4 text-emerald-600" />}
              badge={{ text: "Normal", variant: "neutral" }}
            />

            <MetricCard
              title="Tank Dip Variance"
              value="-24.00 L"
              secondaryValue="Within ±0.5% limit"
              change={{ value: -0.12, trend: "down", label: "tolerable" }}
              icon={<Gauge className="h-4 w-4 text-amber-600" />}
              badge={{ text: "Reconciled", variant: "info" }}
            />

            <MetricCard
              title="Active Nozzles"
              value="15 / 16"
              secondaryValue="1 Under Calibration"
              icon={<CheckCircle2 className="h-4 w-4 text-primary" />}
              badge={{ text: "1 Warning", variant: "warning" }}
            />
          </div>
        </section>

        {/* 2. SEMANTIC STATUS SYSTEM */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold tracking-normal text-muted-foreground">
              Semantic Status System (11 PRD States)
            </h2>
            <span className="text-xs text-muted-foreground">
              Consistent color, icon, and text contrast
            </span>
          </div>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">BunkOS Status Badges & Indicators</CardTitle>
              <CardDescription>
                Standardized status states used across fuel inventory, shift handovers, credit khata, compliance documents, and tanker decantation.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap items-center gap-2.5">
                {allStatuses.map((st) => (
                  <StatusBadge key={st} status={st} size="default" />
                ))}
              </div>

              <Separator className="my-4" />

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-muted-foreground uppercase">
                    Status Dots:
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1.5 text-xs">
                      <StatusDot status="Active" pulse /> Active
                    </span>
                    <span className="flex items-center gap-1.5 text-xs">
                      <StatusDot status="Pending" /> Pending
                    </span>
                    <span className="flex items-center gap-1.5 text-xs">
                      <StatusDot status="Warning" pulse /> Warning
                    </span>
                    <span className="flex items-center gap-1.5 text-xs">
                      <StatusDot status="Failed" /> Failed
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-muted-foreground uppercase">
                    Badge Sizes:
                  </span>
                  <StatusBadge status="Active" size="sm" />
                  <StatusBadge status="Active" size="default" />
                  <StatusBadge status="Active" size="lg" />
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* 3. DENSE OPERATIONAL TABLE (Dispenser Readings) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold tracking-normal text-muted-foreground">
              Operational Data Table (Nozzle Meter Readings)
            </h2>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm">
                <Filter className="h-3.5 w-3.5 mr-1" />
                Filter Bay
              </Button>
              <Button variant="outline" size="sm">
                <Download className="h-3.5 w-3.5 mr-1" />
                Export CSV
              </Button>
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[120px]">Nozzle ID</TableHead>
                <TableHead>Dispenser / Bay</TableHead>
                <TableHead>Fuel Grade</TableHead>
                <TableHead className="text-right">Opening Meter</TableHead>
                <TableHead className="text-right">Closing Meter</TableHead>
                <TableHead className="text-right">Sales Volume</TableHead>
                <TableHead className="text-right">Total Amount</TableHead>
                <TableHead>Assigned Operator</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sampleNozzleData.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-mono font-semibold text-xs text-primary">
                    {row.id}
                  </TableCell>
                  <TableCell className="font-medium text-xs">
                    {row.dispenser}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" size="sm" className="font-mono">
                      {row.fuelType}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                    {formatMeterReading(row.openingReading)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums font-medium">
                    {formatMeterReading(row.closingReading)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums font-semibold text-foreground">
                    {formatVolume(row.salesVolume)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums font-semibold text-foreground">
                    {formatCurrency(row.totalAmount)}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {row.operator}
                  </TableCell>
                  <TableCell className="text-center">
                    <StatusBadge status={row.status} size="sm" />
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm">
                          <SlidersHorizontal className="h-3.5 w-3.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem className="cursor-pointer">
                          <Eye className="h-3.5 w-3.5 mr-2" />
                          <span>View Readings History</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem className="cursor-pointer">
                          <FileSpreadsheet className="h-3.5 w-3.5 mr-2" />
                          <span>Audit Log</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="cursor-pointer text-destructive">
                          <span>Flag Discrepancy</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>

        {/* 4. FOUNDATIONAL INTERACTIVE PRIMITIVES (TABS VIEW) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold tracking-normal text-muted-foreground">
              Foundational UI Primitives & Form Controls
            </h2>
            <span className="text-xs text-muted-foreground">
              Accessible, keyboard-ready, theme-aware
            </span>
          </div>

          <Tabs defaultValue="forms" className="w-full">
            <TabsList className="grid w-full grid-cols-4 max-w-md">
              <TabsTrigger value="forms">Forms & Inputs</TabsTrigger>
              <TabsTrigger value="buttons">Buttons & Badges</TabsTrigger>
              <TabsTrigger value="overlays">Dialogs & Sheets</TabsTrigger>
              <TabsTrigger value="feedback">Alerts & Skeletons</TabsTrigger>
            </TabsList>

            {/* TAB 1: FORMS & INPUTS */}
            <TabsContent value="forms" className="mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Standard Inputs & Selects</CardTitle>
                    <CardDescription>
                      Form fields with icons, required indicators, focus states, and validation styles.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-1.5">
                      <Label htmlFor="station-name" required>
                        Fuel Station Name
                      </Label>
                      <Input
                        id="station-name"
                        placeholder="e.g. Highway Super Fuels"
                        defaultValue="Highway Super Fuels"
                      />
                    </div>

                    <div className="grid gap-1.5">
                      <Label htmlFor="fuel-type">Fuel Product Grade</Label>
                      <Select value={selectedFuel} onValueChange={setSelectedFuel}>
                        <SelectTrigger id="fuel-type">
                          <SelectValue placeholder="Select product" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectLabel>Liquid Fuels</SelectLabel>
                            <SelectItem value="ms">Motor Spirit (Petrol 91)</SelectItem>
                            <SelectItem value="hsd">High Speed Diesel (HSD)</SelectItem>
                            <SelectItem value="xp95">XP95 Premium Petrol</SelectItem>
                          </SelectGroup>
                          <SelectGroup>
                            <SelectLabel>Gaseous Fuels</SelectLabel>
                            <SelectItem value="cng">Compressed Natural Gas (CNG)</SelectItem>
                            <SelectItem value="autolpg">Auto LPG</SelectItem>
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid gap-1.5">
                      <Label htmlFor="search-nozzle">Search with Leading Icon</Label>
                      <Input
                        id="search-nozzle"
                        leftIcon={<Search className="h-4 w-4" />}
                        placeholder="Search meter serial # or nozzle ID..."
                      />
                    </div>

                    <div className="grid gap-1.5">
                      <Label htmlFor="error-input">Input with Error State</Label>
                      <Input
                        id="error-input"
                        error
                        defaultValue="Invalid Meter Reading (Must exceed opening reading)"
                      />
                      <span className="text-xs text-destructive">
                        Closing meter reading cannot be lower than opening reading.
                      </span>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Toggles, Radios & Checkboxes</CardTitle>
                    <CardDescription>
                      Operational selectors for payment modes, shift settings, and print vouchers.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <div className="flex items-center justify-between rounded-lg border border-border p-3">
                      <div className="space-y-0.5">
                        <Label htmlFor="auto-recon" className="text-xs cursor-pointer">
                          Automatic Shift Reconciliation
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          Auto-lock nozzle meters upon shift handover submission.
                        </p>
                      </div>
                      <Switch
                        id="auto-recon"
                        checked={switchVal}
                        onCheckedChange={setSwitchVal}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Settlement Payment Method</Label>
                      <RadioGroup value={radioVal} onValueChange={setRadioVal} className="grid grid-cols-2 gap-2">
                        <div className="flex items-center space-x-2 rounded-md border border-border p-2.5">
                          <RadioGroupItem value="cash" id="r-cash" />
                          <Label htmlFor="r-cash" className="cursor-pointer text-xs">
                            Cash In Hand
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2 rounded-md border border-border p-2.5">
                          <RadioGroupItem value="upi" id="r-upi" />
                          <Label htmlFor="r-upi" className="cursor-pointer text-xs">
                            UPI / QR Code
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2 rounded-md border border-border p-2.5">
                          <RadioGroupItem value="pos" id="r-pos" />
                          <Label htmlFor="r-pos" className="cursor-pointer text-xs">
                            Card POS Terminal
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2 rounded-md border border-border p-2.5">
                          <RadioGroupItem value="credit" id="r-credit" />
                          <Label htmlFor="r-credit" className="cursor-pointer text-xs">
                            Fleet Credit (Khata)
                          </Label>
                        </div>
                      </RadioGroup>
                    </div>

                    <div className="space-y-2.5 pt-1">
                      <div className="flex items-center space-x-2">
                        <Checkbox id="chk-slip" defaultChecked />
                        <label htmlFor="chk-slip" className="text-xs font-medium cursor-pointer">
                          Generate digital receipt slip on shift closure
                        </label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox id="chk-sms" />
                        <label htmlFor="chk-sms" className="text-xs font-medium cursor-pointer">
                          Send WhatsApp daily summary to Station Dealer
                        </label>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* TAB 2: BUTTONS & BADGES */}
            <TabsContent value="buttons" className="mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Button Variants & Sizes</CardTitle>
                    <CardDescription>
                      Hierarchy of actions from primary commits to subtle links.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Button variant="default" loading={btnLoading}>
                        Primary Action
                      </Button>
                      <Button variant="secondary">Secondary</Button>
                      <Button variant="outline">Outline</Button>
                      <Button variant="destructive">Destructive</Button>
                      <Button variant="ghost">Ghost</Button>
                      <Button variant="link">Link Style</Button>
                    </div>

                    <Separator />

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground mr-2">Sizes:</span>
                      <Button size="xs">Extra Small (xs)</Button>
                      <Button size="sm">Small (sm)</Button>
                      <Button size="default">Default</Button>
                      <Button size="lg">Large (lg)</Button>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Badge Variants</CardTitle>
                    <CardDescription>
                      Compact tags for fuel grades, dispenser bays, and priority levels.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="default">Primary Badge</Badge>
                      <Badge variant="secondary">Secondary</Badge>
                      <Badge variant="outline">Outline</Badge>
                      <Badge variant="destructive">Critical Error</Badge>
                      <Badge variant="success">Normal Operation</Badge>
                      <Badge variant="warning">Low Stock</Badge>
                      <Badge variant="info">In Decantation</Badge>
                      <Badge variant="neutral">Draft Record</Badge>
                    </div>

                    <Separator />

                    <div className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground">Sizes:</span>
                      <Badge size="sm" variant="success">
                        Small Tag
                      </Badge>
                      <Badge size="default" variant="success">
                        Default Tag
                      </Badge>
                      <Badge size="lg" variant="success">
                        Large Tag
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* TAB 3: OVERLAYS & SHEETS */}
            <TabsContent value="overlays" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Overlays, Drawers & Popovers</CardTitle>
                  <CardDescription>
                    Contextual inspectors and modal workflows for dense petrol station operations.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap items-center gap-4">
                  {/* Dialog Trigger */}
                  <Button onClick={() => setDialogOpen(true)}>
                    Open Calibration Dialog
                  </Button>

                  {/* Sheet Slide-over Trigger */}
                  <Sheet>
                    <SheetTrigger asChild>
                      <Button variant="outline">
                        Open Tanker Delivery Sheet (Drawer)
                      </Button>
                    </SheetTrigger>
                    <SheetContent side="right">
                      <SheetHeader>
                        <SheetTitle>Tanker Decantation Checklist</SheetTitle>
                        <SheetDescription>
                          Verify physical seal numbers, density check at 15°C, and invoice challan before decantation.
                        </SheetDescription>
                      </SheetHeader>
                      <div className="space-y-4 py-4">
                        <div className="grid gap-1.5">
                          <Label>Challan / Invoice Number</Label>
                          <Input defaultValue="IOCL-CH-89410" />
                        </div>
                        <div className="grid gap-1.5">
                          <Label>Tanker Truck Number</Label>
                          <Input defaultValue="TS 09 UA 4421" />
                        </div>
                        <div className="grid gap-1.5">
                          <Label>Recorded Invoice Volume (Litres)</Label>
                          <Input defaultValue="12000" />
                        </div>
                        <div className="grid gap-1.5">
                          <Label>Observed Density @ 15°C (kg/m³)</Label>
                          <Input defaultValue="742.5" />
                        </div>
                        <div className="flex items-center space-x-2 pt-2">
                          <Checkbox id="chk-seal" defaultChecked />
                          <label htmlFor="chk-seal" className="text-xs font-medium cursor-pointer">
                            All TT security seals intact and match challan
                          </label>
                        </div>
                      </div>
                      <SheetFooter>
                        <Button className="w-full">Authorize Decantation</Button>
                      </SheetFooter>
                    </SheetContent>
                  </Sheet>

                  {/* Popover */}
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="secondary">Quick Tank Popover</Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-64">
                      <div className="space-y-2">
                        <h4 className="font-semibold text-xs text-foreground tracking-normal">
                          Tank #1 (MS Petrol)
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          Capacity: 20,000 L<br />
                          Current Stock: 14,250 L (71.25%)<br />
                          Water: 0 mm (Clear)
                        </p>
                        <div className="pt-2">
                          <StatusBadge status="Active" size="sm" />
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>

                  {/* Tooltip */}
                  <TooltipProvider delayDuration={0}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="outline" size="icon">
                          <Clock className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Shift Timer: 04h 12m elapsed</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </CardContent>
              </Card>
            </TabsContent>

            {/* TAB 4: ALERTS & FEEDBACK */}
            <TabsContent value="feedback" className="mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <Alert variant="default">
                    <AlertTitle>Normal Shift Schedule</AlertTitle>
                    <AlertDescription>
                      Shift B handover scheduled for 14:00. Please ensure all cash and POS receipts are entered.
                    </AlertDescription>
                  </Alert>

                  <Alert variant="success">
                    <CheckCircle2 className="h-4 w-4" />
                    <AlertTitle>Reconciliation Approved</AlertTitle>
                    <AlertDescription>
                      Yesterday&apos;s closing dip readings matched nozzle sales with 0.02% variance.
                    </AlertDescription>
                  </Alert>

                  <Alert variant="warning">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Low Inventory Warning</AlertTitle>
                    <AlertDescription>
                      HSD (Diesel) Tank #2 has reached re-order level (2,200 L remaining).
                    </AlertDescription>
                  </Alert>

                  <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Meter Discrepancy Flagged</AlertTitle>
                    <AlertDescription>
                      Nozzle #3 closing reading variance exceeds allowed tolerance (+45.2 L).
                    </AlertDescription>
                  </Alert>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Skeleton Loaders & Empty State</CardTitle>
                    <CardDescription>
                      Placeholders for async telemetry and zero-data states.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-8 w-full" />
                      <div className="flex gap-2">
                        <Skeleton className="h-6 w-20" />
                        <Skeleton className="h-6 w-24" />
                      </div>
                    </div>

                    <Separator />

                    <EmptyState
                      icon={Gauge}
                      title="No Unassigned Dispensers"
                      description="All 6 fuel dispensers and 16 nozzles are actively assigned to on-duty pump attendants."
                      actionLabel="Configure Bay"
                      onAction={() => alert("Configure dispenser clicked")}
                    />
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </section>
      </div>
    </>
  );
}

export default function DesignSystemShowcasePage() {
  return (
    <AppShell initialRole="DEALER_OWNER">
      <ShowcaseContent />
    </AppShell>
  );
}
