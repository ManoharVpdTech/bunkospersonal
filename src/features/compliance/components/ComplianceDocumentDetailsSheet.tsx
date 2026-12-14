import * as React from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ComplianceDocument } from "@/types/compliance";
import { FuelStation } from "@/types/station";
import { ComplianceStatusBadge } from "./ComplianceStatusBadge";
import { ComplianceVersionHistory } from "./ComplianceVersionHistory";
import { Edit, Archive, Download, FileText, Calendar, Building2, User, Hash } from "lucide-react";

interface ComplianceDocumentDetailsSheetProps {
  document: ComplianceDocument | null;
  stations: FuelStation[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (doc: ComplianceDocument) => void;
  onArchive: (id: string) => void;
  getVersions: (id: string) => Promise<ComplianceDocument[]>;
  defaultTab?: string;
}

export function ComplianceDocumentDetailsSheet({
  document,
  stations,
  open,
  onOpenChange,
  onEdit,
  onArchive,
  getVersions,
  defaultTab = "details",
}: ComplianceDocumentDetailsSheetProps) {
  const stationName = React.useMemo(() => {
    if (!document) return "";
    return stations.find(s => s.id === document.stationId)?.name || document.stationId;
  }, [document, stations]);

  const formatDate = (iso?: string) => {
    if (!iso) return "Not specified";
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "long",
    }).format(new Date(iso));
  };

  if (!document) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader className="mb-6">
          <div className="flex items-start justify-between pr-8">
            <div>
              <SheetTitle className="text-xl">{document.title}</SheetTitle>
              <SheetDescription className="mt-1 flex flex-col gap-1">
                <span>{document.documentType} • Version {document.version}</span>
                <span className="font-mono text-xs">{document.documentNumber || "No reference number"}</span>
              </SheetDescription>
            </div>
            <ComplianceStatusBadge status={document.status} className="mt-1" />
          </div>
        </SheetHeader>

        <div className="flex flex-wrap gap-2 mb-6">
          <Button variant="outline" size="sm" onClick={() => onEdit(document)}>
            <Edit className="h-4 w-4 mr-2" /> Edit / Renew
          </Button>
          {document.attachmentName && (
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" /> Download
            </Button>
          )}
          <Button 
            variant="outline" 
            size="sm" 
            className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
            disabled={document.status === "ARCHIVED"}
            onClick={() => {
              if (confirm("Are you sure you want to archive this document?")) {
                onArchive(document.id);
                onOpenChange(false);
              }
            }}
          >
            <Archive className="h-4 w-4 mr-2" /> Archive
          </Button>
        </div>

        <Tabs defaultValue={defaultTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="details">Details & Metadata</TabsTrigger>
            <TabsTrigger value="history">Version History</TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="mt-4 space-y-6">
            
            {/* Core Info */}
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="space-y-1">
                <span className="text-muted-foreground flex items-center">
                  <Building2 className="h-3 w-3 mr-1" /> Station
                </span>
                <p className="font-medium">{stationName}</p>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground flex items-center">
                  <User className="h-3 w-3 mr-1" /> Issuing Authority
                </span>
                <p className="font-medium">{document.issuingAuthority || "—"}</p>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground flex items-center">
                  <Hash className="h-3 w-3 mr-1" /> Document Number
                </span>
                <p className="font-medium font-mono">{document.documentNumber || "—"}</p>
              </div>
            </div>

            {/* Dates */}
            <div className="bg-muted/30 p-4 rounded-lg grid grid-cols-2 gap-4 text-sm border border-border">
              <div className="space-y-1">
                <span className="text-muted-foreground flex items-center">
                  <Calendar className="h-3 w-3 mr-1" /> Issue Date
                </span>
                <p className="font-medium">{formatDate(document.issueDate)}</p>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground flex items-center">
                  <Calendar className="h-3 w-3 mr-1" /> Expiry Date
                </span>
                <p className="font-medium">{formatDate(document.expiryDate)}</p>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground flex items-center">
                  <Calendar className="h-3 w-3 mr-1" /> Renewal Date
                </span>
                <p className="font-medium">{formatDate(document.renewalDate)}</p>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-muted-foreground tracking-normal">Description</h4>
              <p className="text-sm bg-card border border-border rounded-lg p-3 whitespace-pre-wrap">
                {document.description || "No description provided."}
              </p>
            </div>

            {/* Attachment */}
            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-muted-foreground tracking-normal">Attachment</h4>
              {document.attachmentName ? (
                <div className="flex items-center p-3 border border-border rounded-lg bg-card">
                  <div className="bg-blue-100 dark:bg-blue-900/50 p-2 rounded mr-3 text-blue-600 dark:text-blue-400">
                    <FileText className="h-6 w-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{document.attachmentName}</p>
                    <p className="text-xs text-muted-foreground">Uploaded {formatDate(document.uploadedAt)}</p>
                  </div>
                  <Button variant="ghost" size="icon" className="shrink-0">
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground italic">No attachment uploaded.</p>
              )}
            </div>

          </TabsContent>

          <TabsContent value="history" className="mt-4">
            <ComplianceVersionHistory 
              documentId={document.id} 
              getVersions={getVersions} 
            />
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
