import * as React from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { AuditLog } from "@/types/audit";
import { FuelStation } from "@/types/station";
import { ManagedUser } from "@/types/user";
import { Building2, UserIcon, Calendar, Info, Layers, Tag } from "lucide-react";
import { MaintenancePriorityBadge as SeverityBadge } from "@/features/maintenance/components/MaintenancePriorityBadge";
import { Badge } from "@/components/ui/badge";

interface AuditLogDetailsSheetProps {
  document: AuditLog | null;
  stations: FuelStation[];
  users: ManagedUser[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AuditLogDetailsSheet({
  document,
  stations,
  users,
  open,
  onOpenChange,
}: AuditLogDetailsSheetProps) {
  const stationName = React.useMemo(() => {
    if (!document || !document.stationId) return "Global / System";
    return stations.find(s => s.id === document.stationId)?.name || document.stationId;
  }, [document, stations]);

  const getUserName = (id?: string) => {
    if (!id) return "System";
    const user = users.find(u => u.id === id);
    return user ? user.name : id;
  };

  const formatDate = (iso?: string) => {
    if (!iso) return "—";
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "medium",
    }).format(new Date(iso));
  };

  if (!document) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader className="mb-6">
          <div className="flex items-start justify-between pr-8">
            <div>
              <SheetTitle className="text-xl leading-tight">Audit Event</SheetTitle>
              <SheetDescription className="mt-2 text-sm break-all">
                ID: {document.id}
              </SheetDescription>
            </div>
          </div>
          <div className="flex gap-2 mt-4 items-center">
            <span className="text-xs font-semibold px-2 py-1 bg-muted rounded-full uppercase">
              {document.action}
            </span>
            <SeverityBadge priority={document.severity as any} />
          </div>
        </SheetHeader>

        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="space-y-1">
              <span className="text-muted-foreground flex items-center">
                <Building2 className="h-3 w-3 mr-1" /> Station
              </span>
              <p className="font-medium">{stationName}</p>
            </div>
            <div className="space-y-1">
              <span className="text-muted-foreground flex items-center">
                <Layers className="h-3 w-3 mr-1" /> Entity
              </span>
              <p className="font-medium">
                <Badge variant="secondary" className="mr-1">{document.entityType}</Badge>
              </p>
              <p className="text-xs text-muted-foreground break-all">{document.entityId}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="space-y-1">
              <span className="text-muted-foreground flex items-center">
                <UserIcon className="h-3 w-3 mr-1" /> Performed By
              </span>
              <p className="font-medium">{getUserName(document.performedBy)}</p>
            </div>
            <div className="space-y-1">
              <span className="text-muted-foreground flex items-center">
                <Calendar className="h-3 w-3 mr-1" /> Timestamp
              </span>
              <p className="font-medium">{formatDate(document.performedAt)}</p>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-muted-foreground tracking-normal flex items-center">
              <Info className="h-4 w-4 mr-1" /> Description
            </h4>
            <p className="text-sm bg-muted/30 border border-border rounded-lg p-3 whitespace-pre-wrap">
              {document.description}
            </p>
          </div>

          {document.metadata && Object.keys(document.metadata).length > 0 && (
            <div className="space-y-2 border-t border-border pt-4">
              <h4 className="text-xs font-semibold text-muted-foreground tracking-normal flex items-center mb-3">
                <Tag className="h-4 w-4 mr-1" /> Metadata Details
              </h4>
              <div className="bg-muted/30 border border-border rounded-lg p-3 overflow-x-auto text-sm space-y-2">
                {Object.entries(document.metadata).map(([key, value]) => (
                  <div key={key} className="flex flex-col border-b border-border/50 pb-2 last:border-0 last:pb-0">
                    <span className="font-medium text-muted-foreground">{key}:</span>
                    <span className="font-mono text-xs mt-1">{typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
