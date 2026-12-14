import * as React from "react";
import { ComplianceDocument } from "@/types/compliance";
import { ComplianceStatusBadge } from "./ComplianceStatusBadge";
import { FileText, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

interface ComplianceVersionHistoryProps {
  documentId: string;
  getVersions: (id: string) => Promise<ComplianceDocument[]>;
}

export function ComplianceVersionHistory({ documentId, getVersions }: ComplianceVersionHistoryProps) {
  const [versions, setVersions] = React.useState<ComplianceDocument[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let mounted = true;
    
    async function load() {
      try {
        const data = await getVersions(documentId);
        if (mounted) {
          setVersions(data);
        }
      } catch {
        if (mounted) {
          setError("Failed to load version history.");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }
    
    load();
    
    return () => {
      mounted = false;
    };
  }, [documentId, getVersions]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  if (error) {
    return <div className="text-sm text-rose-500">{error}</div>;
  }

  if (versions.length === 0) {
    return <div className="text-sm text-muted-foreground text-center py-4">No version history found.</div>;
  }

  return (
    <div className="relative pl-4 border-l border-border space-y-6 my-2">
      {versions.map((v, i) => {
        const isLatest = i === 0;
        return (
          <div key={v.id} className="relative">
            <div className={`absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full ${isLatest ? 'bg-emerald-500 ring-4 ring-emerald-500/20' : 'bg-muted-foreground ring-4 ring-background'}`} />
            
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-semibold">Version {v.version}</span>
                  {isLatest && <span className="text-xs tracking-normal bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-400 px-1.5 py-0.5 rounded-sm font-semibold">Current</span>}
                </div>
                <div className="text-sm text-muted-foreground space-y-1">
                  <p>Uploaded: {new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(v.uploadedAt))}</p>
                  <p>By: {v.uploadedBy}</p>
                  {v.expiryDate && (
                    <p>Expires: {new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(v.expiryDate))}</p>
                  )}
                </div>
                <div className="mt-2">
                  <ComplianceStatusBadge status={v.status} />
                </div>
              </div>
              
              {v.attachmentName && (
                <Button variant="outline" size="sm" className="shrink-0 flex items-center">
                  <FileText className="h-4 w-4 mr-2 text-blue-500" />
                  <span className="truncate max-w-[150px]">{v.attachmentName}</span>
                  <Download className="h-3 w-3 ml-2 text-muted-foreground" />
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
