import * as React from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { ReconciliationRecord } from "@/types/audit";
import { FuelStation } from "@/types/station";
import { ManagedUser } from "@/types/user";
import { Building2, UserIcon, Calendar, Layers, Activity } from "lucide-react";
import { MaintenancePriorityBadge as SeverityBadge } from "@/features/maintenance/components/MaintenancePriorityBadge";
import { Badge } from "@/components/ui/badge";

interface ReconciliationDetailsSheetProps {
  document: ReconciliationRecord | null;
  stations: FuelStation[];
  users: ManagedUser[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ReconciliationDetailsSheet({
  document,
  stations,
  users,
  open,
  onOpenChange,
}: ReconciliationDetailsSheetProps) {
  const stationName = React.useMemo(() => {
    if (!document || !document.stationId) return "Global";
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
      timeStyle: "short",
    }).format(new Date(iso));
  };

  if (!document) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader className="mb-6">
          <div className="flex items-start justify-between pr-8">
            <div>
              <SheetTitle className="text-xl leading-tight">{document.reconciliationType.replace(/_/g, " ")}</SheetTitle>
              <SheetDescription className="mt-2 text-sm break-all">
                ID: {document.id}
              </SheetDescription>
            </div>
          </div>
          <div className="flex gap-2 mt-4 items-center">
            <Badge variant={document.status === 'OPEN' ? 'destructive' : document.status === 'UNDER_REVIEW' ? 'outline' : 'secondary'} className={document.status === 'UNDER_REVIEW' ? 'bg-amber-50 text-amber-700 border-amber-200' : ''}>
              {document.status.replace("_", " ")}
            </Badge>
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
                <Layers className="h-3 w-3 mr-1" /> Reference
              </span>
              <p className="font-medium">{document.referenceType}</p>
              <p className="text-xs text-muted-foreground break-all">{document.referenceId}</p>
            </div>
          </div>

          <div className="bg-muted/30 border border-border rounded-lg p-4 space-y-3">
            <h4 className="text-xs font-semibold text-muted-foreground tracking-normal flex items-center">
              <Activity className="h-4 w-4 mr-1" /> Variance Details
            </h4>
            <div className="grid grid-cols-3 gap-2 mt-2">
              <div>
                <span className="text-xs text-muted-foreground block">Expected</span>
                <span className="font-mono">{document.expectedValue !== undefined ? document.expectedValue : "N/A"}</span>
              </div>
              <div>
                <span className="text-xs text-muted-foreground block">Actual</span>
                <span className="font-mono">{document.actualValue !== undefined ? document.actualValue : "N/A"}</span>
              </div>
              <div>
                <span className="text-xs text-muted-foreground block">Variance</span>
                <span className={`font-mono font-semibold ${document.variance && document.variance < 0 ? 'text-rose-600' : document.variance && document.variance > 0 ? 'text-blue-600' : 'text-slate-600'}`}>
                  {document.variance !== undefined ? `${document.variance > 0 ? '+' : ''}${document.variance} ${document.unit || ''}` : "N/A"}
                </span>
              </div>
            </div>
          </div>

          <div className="border-t border-border pt-4 space-y-4 text-sm">
            <div className="space-y-1">
              <span className="text-muted-foreground flex items-center">
                <UserIcon className="h-3 w-3 mr-1" /> Identified By
              </span>
              <p className="font-medium">{getUserName(document.identifiedBy)} on {formatDate(document.identifiedAt)}</p>
            </div>

            {document.reviewedBy && (
              <div className="space-y-1">
                <span className="text-muted-foreground flex items-center">
                  <UserIcon className="h-3 w-3 mr-1" /> Reviewed By
                </span>
                <p className="font-medium">{getUserName(document.reviewedBy)} on {formatDate(document.reviewedAt)}</p>
              </div>
            )}
            
            {document.resolutionNotes && (
              <div className="space-y-2 mt-4">
                <span className="text-xs font-semibold text-muted-foreground tracking-normal block">Resolution Notes</span>
                <p className="text-sm bg-background border border-border rounded-lg p-3 whitespace-pre-wrap">
                  {document.resolutionNotes}
                </p>
              </div>
            )}
          </div>
          
        </div>
      </SheetContent>
    </Sheet>
  );
}
