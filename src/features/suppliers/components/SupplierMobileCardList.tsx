"use client";

import * as React from "react";
import {
  Truck,
  MapPin,
  Phone,
  User,
  Eye,
  Pencil,
  PowerOff,
  CheckCircle2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status/StatusBadge";
import { FuelSupplier } from "@/types/supplier";

interface SupplierMobileCardListProps {
  suppliers: FuelSupplier[];
  onViewSupplier: (supplier: FuelSupplier) => void;
  onEditSupplier: (supplier: FuelSupplier) => void;
  onToggleStatus: (supplier: FuelSupplier) => void;
}

export function SupplierMobileCardList({
  suppliers,
  onViewSupplier,
  onEditSupplier,
  onToggleStatus,
}: SupplierMobileCardListProps) {
  return (
    <div className="space-y-3 sm:hidden">
      {suppliers.map((supplier) => (
        <Card
          key={supplier.id}
          className="border-border bg-card shadow-2xs hover:border-primary/40 transition-colors"
        >
          <CardContent className="p-4 space-y-3">
            {/* Header: Supplier Name & Status */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <Truck className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    {supplier.name}
                  </h3>
                  <div className="mt-0.5">
                    <span className="font-mono text-xs font-semibold px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border/70">
                      {supplier.code}
                    </span>
                  </div>
                </div>
              </div>
              <StatusBadge status={supplier.status} size="sm" />
            </div>

            {/* Contact & Location Details */}
            <div className="space-y-1.5 text-xs text-muted-foreground pt-1 border-t border-border/50">
              <div className="flex items-center gap-1.5 text-foreground font-medium">
                <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <span>{supplier.contactPerson}</span>
              </div>
              <div className="flex items-start gap-1.5 text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
                <span className="line-clamp-2">
                  {supplier.address}, {supplier.city}, {supplier.state} {supplier.postalCode}
                </span>
              </div>
              <div className="flex items-center gap-1 text-muted-foreground pt-0.5">
                <Phone className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <span className="font-mono tabular-nums">{supplier.phone}</span>
              </div>
            </div>

            {/* Mobile Actions Bar */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/50">
              <Button
                variant="outline"
                size="sm"
                className="flex-1 h-8 text-xs gap-1.5"
                onClick={() => onViewSupplier(supplier)}
                aria-label={`View details for ${supplier.name}`}
              >
                <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Details</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-1 h-8 text-xs gap-1.5"
                onClick={() => onEditSupplier(supplier)}
                aria-label={`Edit ${supplier.name}`}
              >
                <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Edit</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className={`h-8 px-2.5 text-xs ${
                  supplier.status === "Active"
                    ? "text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    : "text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                }`}
                onClick={() => onToggleStatus(supplier)}
                aria-label={
                  supplier.status === "Active"
                    ? `Deactivate ${supplier.name}`
                    : `Activate ${supplier.name}`
                }
              >
                {supplier.status === "Active" ? (
                  <PowerOff className="h-3.5 w-3.5" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
