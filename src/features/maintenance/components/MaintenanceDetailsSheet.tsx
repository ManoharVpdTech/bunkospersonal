import * as React from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { MaintenanceRecord } from "@/types/maintenance";
import { FuelStation } from "@/types/station";
import { ManagedUser } from "@/types/user";
import { MaintenanceStatusBadge } from "./MaintenanceStatusBadge";
import { MaintenancePriorityBadge } from "./MaintenancePriorityBadge";
import { Building2, Settings2, UserIcon, Calendar, CheckSquare } from "lucide-react";

interface MaintenanceDetailsSheetProps {
  document: MaintenanceRecord | null;
  stations: FuelStation[];
  users: ManagedUser[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MaintenanceDetailsSheet({
  document,
  stations,
  users,
  open,
  onOpenChange,
}: MaintenanceDetailsSheetProps) {
  const stationName = React.useMemo(() => {
    if (!document) return "";
    return stations.find(s => s.id === document.stationId)?.name || document.stationId;
  }, [document, stations]);

  const getUserName = (id?: string) => {
    if (!id) return "—";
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
              <SheetTitle className="text-xl leading-tight">{document.title}</SheetTitle>
              <SheetDescription className="mt-2 text-sm">
                ID: {document.id}
              </SheetDescription>
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <MaintenanceStatusBadge status={document.status} />
            <MaintenancePriorityBadge priority={document.priority} />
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
                <Settings2 className="h-3 w-3 mr-1" /> Asset
              </span>
              <p className="font-medium">{document.assetType} {document.assetName ? `(${document.assetName})` : ""}</p>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-muted-foreground tracking-normal">Description</h4>
            <p className="text-sm bg-muted/30 border border-border rounded-lg p-3 whitespace-pre-wrap">
              {document.description}
            </p>
          </div>

          <div className="border-t border-border pt-4">
            <h4 className="text-sm font-semibold mb-4 flex items-center">
              <CheckSquare className="h-4 w-4 mr-2" /> Lifecycle & Timeline
            </h4>
            
            <div className="relative pl-4 border-l-2 border-border space-y-6 text-sm">
              
              <div className="relative">
                <div className="absolute -left-[21px] top-1.5 h-3 w-3 rounded-full bg-slate-300 dark:bg-slate-700" />
                <p className="font-semibold text-foreground">Reported</p>
                <div className="text-muted-foreground space-y-0.5 mt-1">
                  <p className="flex items-center"><UserIcon className="h-3 w-3 mr-1" /> {getUserName(document.reportedBy)}</p>
                  <p className="flex items-center"><Calendar className="h-3 w-3 mr-1" /> {formatDate(document.reportedAt)}</p>
                </div>
              </div>

              {document.assignedAt && (
                <div className="relative">
                  <div className="absolute -left-[21px] top-1.5 h-3 w-3 rounded-full bg-amber-400" />
                  <p className="font-semibold text-foreground">Assigned</p>
                  <div className="text-muted-foreground space-y-0.5 mt-1">
                    <p className="flex items-center"><UserIcon className="h-3 w-3 mr-1" /> {getUserName(document.assignedTo)}</p>
                    <p className="flex items-center"><Calendar className="h-3 w-3 mr-1" /> {formatDate(document.assignedAt)}</p>
                  </div>
                </div>
              )}

              {document.startedAt && (
                <div className="relative">
                  <div className="absolute -left-[21px] top-1.5 h-3 w-3 rounded-full bg-blue-500" />
                  <p className="font-semibold text-foreground">In Progress (Started)</p>
                  <div className="text-muted-foreground space-y-0.5 mt-1">
                    <p className="flex items-center"><Calendar className="h-3 w-3 mr-1" /> {formatDate(document.startedAt)}</p>
                  </div>
                </div>
              )}

              {document.completedAt && (
                <div className="relative">
                  <div className="absolute -left-[21px] top-1.5 h-3 w-3 rounded-full bg-indigo-500" />
                  <p className="font-semibold text-foreground">Completed</p>
                  <div className="text-muted-foreground space-y-0.5 mt-1">
                    <p className="flex items-center"><Calendar className="h-3 w-3 mr-1" /> {formatDate(document.completedAt)}</p>
                  </div>
                  {document.completionNotes && (
                    <div className="mt-2 bg-muted/50 p-2 rounded text-xs">
                      <span className="font-semibold">Notes:</span> {document.completionNotes}
                    </div>
                  )}
                </div>
              )}

              {document.verifiedAt && (
                <div className="relative">
                  <div className="absolute -left-[21px] top-1.5 h-3 w-3 rounded-full bg-emerald-500" />
                  <p className="font-semibold text-foreground">Verified</p>
                  <div className="text-muted-foreground space-y-0.5 mt-1">
                    <p className="flex items-center"><UserIcon className="h-3 w-3 mr-1" /> {getUserName(document.verifiedBy)}</p>
                    <p className="flex items-center"><Calendar className="h-3 w-3 mr-1" /> {formatDate(document.verifiedAt)}</p>
                  </div>
                  {document.verificationNotes && (
                    <div className="mt-2 bg-muted/50 p-2 rounded text-xs">
                      <span className="font-semibold">Notes:</span> {document.verificationNotes}
                    </div>
                  )}
                </div>
              )}

              {document.closedAt && (
                <div className="relative">
                  <div className="absolute -left-[21px] top-1.5 h-3 w-3 rounded-full bg-slate-800 dark:bg-slate-400" />
                  <p className="font-semibold text-foreground">Closed</p>
                  <div className="text-muted-foreground space-y-0.5 mt-1">
                    <p className="flex items-center"><Calendar className="h-3 w-3 mr-1" /> {formatDate(document.closedAt)}</p>
                  </div>
                </div>
              )}

            </div>
          </div>
          
        </div>
      </SheetContent>
    </Sheet>
  );
}
