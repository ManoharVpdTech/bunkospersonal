"use client";

import * as React from "react";
import {
  Truck,
  MapPin,
  Clock,
  Pencil,
  PowerOff,
  CheckCircle2,
  Phone,
  Mail,
  User,
  Info,
  Building2,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status/StatusBadge";
import { FuelSupplier } from "@/types/supplier";

interface SupplierDetailsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplier: FuelSupplier | null;
  onEdit: (supplier: FuelSupplier) => void;
  onToggleStatus: (supplier: FuelSupplier) => void;
}

export function SupplierDetailsSheet({
  open,
  onOpenChange,
  supplier,
  onEdit,
  onToggleStatus,
}: SupplierDetailsSheetProps) {
  if (!supplier) return null;

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }).format(date);
    } catch {
      return dateStr;
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="sm:max-w-md w-full overflow-y-auto p-6 space-y-6">
        {/* Header */}
        <SheetHeader className="space-y-2 text-left">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Truck className="h-5 w-5" />
              </div>
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-muted text-foreground border border-border">
                {supplier.code}
              </span>
            </div>
            <StatusBadge status={supplier.status} size="sm" />
          </div>

          <div>
            <SheetTitle className="text-lg font-semibold text-foreground">
              {supplier.name}
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground flex items-center gap-1.5 mt-1">
              <span>Primary Supply Partner / OMC Terminal</span>
            </SheetDescription>
          </div>
        </SheetHeader>

        {/* Primary Details Grid */}
        <div className="space-y-4 text-xs">
          {/* Key Contact Person */}
          <div className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-2">
            <h4 className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
              <User className="h-3.5 w-3.5 text-primary" />
              <span>Contact Representative</span>
            </h4>
            <div className="space-y-1.5 pl-5">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Officer / Contact:</span>
                <span className="text-foreground font-semibold">{supplier.contactPerson}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Direct Phone:</span>
                <div className="flex items-center gap-1 text-foreground font-mono font-medium">
                  <Phone className="h-3 w-3 text-muted-foreground" />
                  <span>{supplier.phone}</span>
                </div>
              </div>
              {supplier.email && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Email:</span>
                  <div className="flex items-center gap-1 text-foreground font-medium truncate max-w-[200px]">
                    <Mail className="h-3 w-3 text-muted-foreground shrink-0" />
                    <span className="truncate">{supplier.email}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Terminal / Dispatch Location */}
          <div className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-2">
            <h4 className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
              <MapPin className="h-3.5 w-3.5 text-primary" />
              <span>Terminal & Supply Depot</span>
            </h4>
            <div className="space-y-1 text-muted-foreground pl-5">
              <p className="text-foreground font-medium">{supplier.address}</p>
              <p>
                {supplier.city}, {supplier.state} — {supplier.postalCode}
              </p>
              <p className="text-xs text-muted-foreground">Region: India (Domestic Supply)</p>
            </div>
          </div>

          {/* Organization Ownership & IDs */}
          <div className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-2">
            <h4 className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
              <Building2 className="h-3.5 w-3.5 text-primary" />
              <span>Organization Scoping</span>
            </h4>
            <div className="space-y-1.5 text-muted-foreground pl-5">
              <div className="flex items-center justify-between">
                <span>Dealer Organization ID:</span>
                <span className="font-mono text-foreground">{supplier.dealerId}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>System Supplier ID:</span>
                <span className="font-mono text-xs text-muted-foreground">
                  {supplier.id}
                </span>
              </div>
            </div>
          </div>

          {/* Timestamps */}
          <div className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-2">
            <h4 className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
              <Clock className="h-3.5 w-3.5 text-primary" />
              <span>Audit & Timeline</span>
            </h4>
            <div className="space-y-1.5 text-muted-foreground pl-5">
              <div className="flex items-center justify-between">
                <span>Registered On:</span>
                <span className="text-foreground">{formatDate(supplier.createdAt)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Last Updated:</span>
                <span className="text-foreground">{formatDate(supplier.updatedAt)}</span>
              </div>
            </div>
          </div>

          {/* Downstream Tanker Delivery Integration Note */}
          <div className="p-3 rounded-md bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-800 text-sky-900 dark:text-sky-200 space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-xs">
              <Info className="h-3.5 w-3.5 shrink-0" />
              <span>Downstream Tanker Delivery Module</span>
            </div>
            <p className="text-xs leading-relaxed text-sky-800/90 dark:text-sky-300">
              When fuel delivery tankers arrive at your stations, station managers will select
              from active suppliers to verify invoice challans, record physical density @ 15°C,
              and log decantations into designated storage tanks.
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="pt-4 border-t border-border flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onOpenChange(false);
              onEdit(supplier);
            }}
            className="flex-1 h-9 gap-1.5 text-xs"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit Supplier</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onOpenChange(false);
              onToggleStatus(supplier);
            }}
            className={`h-9 gap-1.5 text-xs ${
              supplier.status === "Active"
                ? "text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-rose-200 dark:border-rose-900"
                : "text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900"
            }`}
          >
            {supplier.status === "Active" ? (
              <>
                <PowerOff className="h-3.5 w-3.5" />
                <span>Deactivate</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Activate</span>
              </>
            )}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
