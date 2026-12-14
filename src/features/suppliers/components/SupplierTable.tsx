"use client";

import * as React from "react";
import {
  MoreHorizontal,
  Eye,
  Pencil,
  PowerOff,
  CheckCircle2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Truck,
  MapPin,
  Phone,
  Mail,
  User,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status/StatusBadge";
import {
  FuelSupplier,
  SupplierSortField,
  SupplierSortDirection,
} from "@/types/supplier";

interface SupplierTableProps {
  suppliers: FuelSupplier[];
  sortField: SupplierSortField;
  sortDirection: SupplierSortDirection;
  onSort: (field: SupplierSortField) => void;
  onViewSupplier: (supplier: FuelSupplier) => void;
  onEditSupplier: (supplier: FuelSupplier) => void;
  onToggleStatus: (supplier: FuelSupplier) => void;
}

export function SupplierTable({
  suppliers,
  sortField,
  sortDirection,
  onSort,
  onViewSupplier,
  onEditSupplier,
  onToggleStatus,
}: SupplierTableProps) {
  const renderSortIcon = (field: SupplierSortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground/60" />;
    }
    return sortDirection === "asc" ? (
      <ArrowUp className="h-3.5 w-3.5 text-primary" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-primary" />
    );
  };

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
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
    <div className="w-full">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {/* Supplier Name & Code */}
            <TableHead className="min-w-[280px]">
              <button
                type="button"
                onClick={() => onSort("name")}
                className="flex items-center gap-1.5 font-semibold text-foreground hover:text-primary transition-colors text-xs"
                aria-label="Sort by supplier name"
              >
                <span>Supplier / Terminal</span>
                {renderSortIcon("name")}
              </button>
            </TableHead>

            {/* Contact Person */}
            <TableHead className="w-[200px]">
              <button
                type="button"
                onClick={() => onSort("contactPerson")}
                className="flex items-center gap-1.5 font-semibold text-foreground hover:text-primary transition-colors text-xs"
                aria-label="Sort by contact person"
              >
                <span>Contact Person</span>
                {renderSortIcon("contactPerson")}
              </button>
            </TableHead>

            {/* Location */}
            <TableHead className="w-[200px]">
              <button
                type="button"
                onClick={() => onSort("city")}
                className="flex items-center gap-1.5 font-semibold text-foreground hover:text-primary transition-colors text-xs"
                aria-label="Sort by city/location"
              >
                <span>Location</span>
                {renderSortIcon("city")}
              </button>
            </TableHead>

            {/* Phone & Contact */}
            <TableHead className="w-[180px]">Phone & Email</TableHead>

            {/* Status */}
            <TableHead className="w-[120px]">
              <button
                type="button"
                onClick={() => onSort("status")}
                className="flex items-center gap-1.5 font-semibold text-foreground hover:text-primary transition-colors text-xs"
                aria-label="Sort by status"
              >
                <span>Status</span>
                {renderSortIcon("status")}
              </button>
            </TableHead>

            {/* Last Updated */}
            <TableHead className="w-[170px]">
              <button
                type="button"
                onClick={() => onSort("updatedAt")}
                className="flex items-center gap-1.5 font-semibold text-foreground hover:text-primary transition-colors text-xs"
                aria-label="Sort by last updated date"
              >
                <span>Last Updated</span>
                {renderSortIcon("updatedAt")}
              </button>
            </TableHead>

            {/* Actions */}
            <TableHead className="w-[90px] text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {suppliers.map((supplier) => (
            <TableRow
              key={supplier.id}
              className="group hover:bg-muted/40 transition-colors cursor-pointer"
              onClick={() => onViewSupplier(supplier)}
            >
              {/* Supplier Identity */}
              <TableCell className="py-3.5">
                <div className="flex items-start gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary mt-0.5">
                    <Truck className="h-4 w-4" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="font-semibold text-foreground text-sm">
                      {supplier.name}
                    </div>
                    <div>
                      <span className="font-mono text-xs font-semibold px-1.5 py-0.2 rounded bg-muted text-muted-foreground border border-border/70">
                        {supplier.code}
                      </span>
                    </div>
                  </div>
                </div>
              </TableCell>

              {/* Contact Person */}
              <TableCell className="py-3.5">
                <div className="flex items-center gap-1.5 text-xs text-foreground font-medium">
                  <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span>{supplier.contactPerson}</span>
                </div>
              </TableCell>

              {/* Location */}
              <TableCell className="py-3.5">
                <div className="space-y-0.5 text-xs">
                  <div className="flex items-center gap-1 text-foreground font-medium truncate max-w-[200px]">
                    <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span>{supplier.city}, {supplier.state}</span>
                  </div>
                  <div className="text-muted-foreground text-xs truncate max-w-[200px] pl-4">
                    {supplier.address}
                  </div>
                </div>
              </TableCell>

              {/* Phone & Email */}
              <TableCell className="py-3.5">
                <div className="space-y-0.5 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1 text-foreground font-medium tabular-nums">
                    <Phone className="h-3 w-3 text-muted-foreground shrink-0" />
                    <span>{supplier.phone}</span>
                  </div>
                  {supplier.email && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground truncate max-w-[160px]">
                      <Mail className="h-3 w-3 text-muted-foreground shrink-0" />
                      <span className="truncate">{supplier.email}</span>
                    </div>
                  )}
                </div>
              </TableCell>

              {/* Status */}
              <TableCell className="py-3.5">
                <StatusBadge status={supplier.status} size="sm" />
              </TableCell>

              {/* Updated */}
              <TableCell className="py-3.5 text-xs text-muted-foreground font-mono tabular-nums">
                {formatDate(supplier.updatedAt)}
              </TableCell>

              {/* Actions Dropdown */}
              <TableCell
                className="py-3.5 text-right"
                onClick={(e) => e.stopPropagation()}
              >
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                      aria-label={`Actions for ${supplier.name}`}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    <DropdownMenuItem
                      onClick={() => onViewSupplier(supplier)}
                      className="gap-2 cursor-pointer"
                    >
                      <Eye className="h-4 w-4 text-muted-foreground" />
                      <span>View Details</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onEditSupplier(supplier)}
                      className="gap-2 cursor-pointer"
                    >
                      <Pencil className="h-4 w-4 text-muted-foreground" />
                      <span>Edit Supplier</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => onToggleStatus(supplier)}
                      className={`gap-2 cursor-pointer ${
                        supplier.status === "Active"
                          ? "text-rose-600 dark:text-rose-400 focus:text-rose-600"
                          : "text-emerald-600 dark:text-emerald-400 focus:text-emerald-600"
                      }`}
                    >
                      {supplier.status === "Active" ? (
                        <>
                          <PowerOff className="h-4 w-4" />
                          <span>Deactivate</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Activate</span>
                        </>
                      )}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
