import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Loader2, ShieldCheck, CornerUpLeft } from "lucide-react";
import { MaintenanceRecord } from "@/types/maintenance";

interface MaintenanceVerificationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onVerify: (notes?: string) => Promise<void>;
  onReturn: (notes: string) => Promise<void>;
  record: MaintenanceRecord | null;
}

export function MaintenanceVerificationDialog({
  open,
  onOpenChange,
  onVerify,
  onReturn,
  record,
}: MaintenanceVerificationDialogProps) {
  const [notes, setNotes] = React.useState("");
  const [isMutating, setIsMutating] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setNotes("");
      setFormError(null);
    }
  }, [open]);

  const handleVerify = async () => {
    setFormError(null);
    setIsMutating(true);
    try {
      await onVerify(notes.trim() || undefined);
      onOpenChange(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to verify work.");
    } finally {
      setIsMutating(false);
    }
  };

  const handleReturn = async () => {
    setFormError(null);
    if (!notes.trim()) return setFormError("Notes are required when returning work.");

    setIsMutating(true);
    try {
      await onReturn(notes.trim());
      onOpenChange(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to return work.");
    } finally {
      setIsMutating(false);
    }
  };

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[450px]">
        <DialogHeader>
          <DialogTitle>Verify Completed Work</DialogTitle>
          <DialogDescription>
            Review the resolution provided by the technician.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 mt-2">
          {formError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          <div className="bg-muted/50 p-4 rounded-lg border border-border text-sm space-y-3">
            <div>
              <span className="font-semibold">{record.title}</span>
              <p className="text-muted-foreground mt-1 line-clamp-2">{record.description}</p>
            </div>
            
            <div className="border-t border-border pt-3">
              <span className="text-xs font-semibold text-muted-foreground tracking-normal">Completion Notes</span>
              <p className="mt-1 text-foreground whitespace-pre-wrap">{record.completionNotes || "No notes provided."}</p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="verif-notes">Verification Notes (Optional for approval, required for return)</Label>
            <Textarea 
              id="verif-notes" 
              value={notes} 
              onChange={(e) => setNotes(e.target.value)} 
              placeholder="Add your remarks..."
              className="min-h-[80px]"
            />
          </div>

          <DialogFooter className="mt-6 flex flex-col sm:flex-row gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isMutating}>
              Cancel
            </Button>
            <div className="flex-1" />
            <Button 
              type="button" 
              variant="outline" 
              className="text-rose-600 border-rose-200 hover:bg-rose-50"
              onClick={handleReturn} 
              disabled={isMutating}
            >
              <CornerUpLeft className="h-4 w-4 mr-2" />
              Return to In Progress
            </Button>
            <Button 
              type="button" 
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={handleVerify} 
              disabled={isMutating}
            >
              {isMutating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              <ShieldCheck className="h-4 w-4 mr-2" />
              Approve & Verify
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
