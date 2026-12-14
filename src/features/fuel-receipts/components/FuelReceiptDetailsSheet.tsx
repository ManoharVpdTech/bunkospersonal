"use client";

import * as React from "react";
import { Truck, Fuel, Package, ShieldCheck, ClipboardList, User, Calendar } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { FuelReceipt } from "@/types/fuel-receipt";
import { FuelStation } from "@/types/station";
import { FuelTank } from "@/types/tank";
import { ManagedUser } from "@/types/user";
import { FuelReceiptStatusBadge } from "./FuelReceiptStatusBadge";

interface FuelReceiptDetailsSheetProps {
  receipt: FuelReceipt | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stationMap: Map<string, FuelStation>;
  tankMap: Map<string, FuelTank>;
  userMap: Map<string, ManagedUser>;
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }) +
    " at " +
    d.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
}

function DetailRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between py-2">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-right max-w-[55%]">{children}</span>
    </div>
  );
}

function SectionHeader({
  icon,
  title,
}: {
  icon: React.ReactNode;
  title: string;
}) {
  return (
    <div className="flex items-center gap-2 mb-2">
      {icon}
      <h4 className="text-sm font-semibold tracking-normal text-muted-foreground">
        {title}
      </h4>
    </div>
  );
}

export function FuelReceiptDetailsSheet({
  receipt,
  open,
  onOpenChange,
  stationMap,
  tankMap,
  userMap,
}: FuelReceiptDetailsSheetProps) {
  if (!receipt) return null;

  const station = stationMap.get(receipt.stationId);
  const tank = tankMap.get(receipt.receivingTankId);
  const receivedByUser = userMap.get(receipt.receivedBy);
  const verifiedByUser = receipt.verifiedBy ? userMap.get(receipt.verifiedBy) : undefined;
  const returnedByUser = receipt.returnedBy ? userMap.get(receipt.returnedBy) : undefined;

  const varianceColor =
    receipt.variance < 0
      ? "text-rose-600 dark:text-rose-400"
      : receipt.variance > 0
      ? "text-emerald-600 dark:text-emerald-400"
      : "text-muted-foreground";
  const varianceSign = receipt.variance > 0 ? "+" : "";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader className="pb-4">
          <div className="flex items-center justify-between">
            <SheetTitle className="font-mono text-lg">
              {receipt.deliveryNumber}
            </SheetTitle>
            <FuelReceiptStatusBadge status={receipt.status} />
          </div>
          <SheetDescription>
            Fuel Receipt Details — {receipt.supplierCode}
          </SheetDescription>
        </SheetHeader>

        {/* DELIVERY SECTION */}
        <div className="space-y-1">
          <SectionHeader
            icon={<Truck className="h-4 w-4 text-blue-500" />}
            title="Delivery"
          />
          <DetailRow label="Delivery Number">{receipt.deliveryNumber}</DetailRow>
          <DetailRow label="Delivery Date">{formatDateTime(receipt.deliveryDate)}</DetailRow>
          <DetailRow label="Supplier">{receipt.supplierName}</DetailRow>
          <DetailRow label="Supplier Code">{receipt.supplierCode}</DetailRow>
          <DetailRow label="Tanker Number">
            <span className="font-mono">{receipt.tankerNumber}</span>
          </DetailRow>
          {receipt.driverName && (
            <DetailRow label="Driver">{receipt.driverName}</DetailRow>
          )}
        </div>

        <Separator className="my-4" />

        {/* STATION SECTION */}
        <div className="space-y-1">
          <SectionHeader
            icon={<Fuel className="h-4 w-4 text-cyan-500" />}
            title="Station & Tank"
          />
          <DetailRow label="Station">{station?.name || receipt.stationId}</DetailRow>
          <DetailRow label="Receiving Tank">
            {tank ? `${tank.tankNumber} — ${tank.name}` : receipt.receivingTankId}
          </DetailRow>
          <DetailRow label="Fuel Type">
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                receipt.fuelType.badgeVariant === "petrol"
                  ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
                  : receipt.fuelType.badgeVariant === "diesel"
                  ? "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
                  : "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300"
              }`}
            >
              {receipt.fuelType.name}
            </span>
          </DetailRow>
        </div>

        <Separator className="my-4" />

        {/* QUANTITY SECTION */}
        <div className="space-y-1">
          <SectionHeader
            icon={<Package className="h-4 w-4 text-amber-500" />}
            title="Quantity"
          />
          <div className="grid grid-cols-3 gap-3 bg-muted/30 rounded-xl p-4 my-2">
            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-1">Expected</p>
              <p className="text-lg font-semibold tabular-nums">
                {receipt.expectedQuantity.toLocaleString("en-IN")}
              </p>
              <p className="text-xs text-muted-foreground">Litres</p>
            </div>
            <div className="text-center border-x border-border">
              <p className="text-xs text-muted-foreground mb-1">Received</p>
              <p className="text-lg font-semibold tabular-nums">
                {receipt.receivedQuantity.toLocaleString("en-IN")}
              </p>
              <p className="text-xs text-muted-foreground">Litres</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-1">Variance</p>
              <p className={`text-lg font-semibold tabular-nums ${varianceColor}`}>
                {varianceSign}{receipt.variance.toLocaleString("en-IN")}
              </p>
              <p className="text-xs text-muted-foreground">Litres</p>
            </div>
          </div>
        </div>

        <Separator className="my-4" />

        {/* VERIFICATION SECTION */}
        <div className="space-y-1">
          <SectionHeader
            icon={<ShieldCheck className="h-4 w-4 text-emerald-500" />}
            title="Verification"
          />
          <DetailRow label="Status">
            <FuelReceiptStatusBadge status={receipt.status} />
          </DetailRow>
          <DetailRow label="Received By">
            <span className="flex items-center gap-1">
              <User className="h-3.5 w-3.5" />
              {receivedByUser?.name
                ? receivedByUser.name
                : receipt.receivedBy}
            </span>
          </DetailRow>
          {receipt.verifiedBy && (
            <>
              <DetailRow label="Verified By">
                <span className="flex items-center gap-1">
                  <User className="h-3.5 w-3.5" />
                  {verifiedByUser?.name
                    ? verifiedByUser.name
                    : receipt.verifiedBy}
                </span>
              </DetailRow>
              <DetailRow label="Verified At">
                {receipt.verifiedAt ? formatDateTime(receipt.verifiedAt) : "—"}
              </DetailRow>
            </>
          )}
          {receipt.returnedBy && (
            <>
              <DetailRow label="Returned By">
                <span className="flex items-center gap-1">
                  <User className="h-3.5 w-3.5" />
                  {returnedByUser?.name
                    ? returnedByUser.name
                    : receipt.returnedBy}
                </span>
              </DetailRow>
              <DetailRow label="Returned At">
                {receipt.returnedAt ? formatDateTime(receipt.returnedAt) : "—"}
              </DetailRow>
              {receipt.returnReason && (
                <DetailRow label="Return Reason">
                  <span className="text-rose-600 dark:text-rose-400">
                    {receipt.returnReason}
                  </span>
                </DetailRow>
              )}
            </>
          )}
        </div>

        <Separator className="my-4" />

        {/* NOTES SECTION */}
        <div className="space-y-1">
          <SectionHeader
            icon={<ClipboardList className="h-4 w-4 text-violet-500" />}
            title="Notes"
          />
          {receipt.discrepancyReason && (
            <div className="bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-lg p-3 mb-2">
              <p className="text-xs font-medium text-rose-700 dark:text-rose-300 mb-1">
                Discrepancy Reason
              </p>
              <p className="text-sm text-rose-600 dark:text-rose-400">
                {receipt.discrepancyReason}
              </p>
            </div>
          )}
          {receipt.notes ? (
            <p className="text-sm text-muted-foreground">{receipt.notes}</p>
          ) : (
            <p className="text-sm text-muted-foreground italic">No notes recorded.</p>
          )}
        </div>

        {/* Inventory Reference */}
        <Separator className="my-4" />
        <div className="bg-muted/20 rounded-lg p-3 border border-dashed">
          <p className="text-xs text-muted-foreground">
            <Calendar className="inline h-3.5 w-3.5 mr-1" />
            Inventory Reference: <code className="text-xs">FUEL_RECEIPT / {receipt.id}</code>
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Created: {formatDateTime(receipt.createdAt)} • Updated: {formatDateTime(receipt.updatedAt)}
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
