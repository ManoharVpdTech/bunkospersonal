"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ManagedUser } from "@/types/user";
import { AlertTriangle, CheckCircle2, Loader2, PowerOff, ShieldAlert } from "lucide-react";

interface UserStatusConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: ManagedUser | null;
  onConfirm: () => Promise<void>;
  isProcessing: boolean;
  isCurrentUser: (userId: string) => boolean;
}

export function UserStatusConfirmDialog({
  open,
  onOpenChange,
  user,
  onConfirm,
  isProcessing,
  isCurrentUser,
}: UserStatusConfirmDialogProps) {
  if (!user) return null;

  const isDeactivating = user.status === "Active";
  const isSelf = isCurrentUser(user.id);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader className="space-y-2">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                isDeactivating
                  ? "bg-rose-100 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400"
                  : "bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400"
              }`}
            >
              {isDeactivating ? (
                <PowerOff className="h-5 w-5" />
              ) : (
                <CheckCircle2 className="h-5 w-5" />
              )}
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-foreground">
                {isDeactivating ? "Deactivate User Account" : "Activate User Account"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {user.name} ({user.email})
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {isSelf && isDeactivating ? (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 space-y-1.5 my-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-destructive">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>Self-Deactivation Prohibited</span>
            </div>
            <p className="text-xs text-destructive/90">
              You are currently logged in as this Dealer / Owner account. You cannot deactivate your own account.
            </p>
          </div>
        ) : (
          <div className="space-y-3 py-2 text-xs text-muted-foreground">
            {isDeactivating ? (
              <>
                <p>
                  Are you sure you want to deactivate <strong className="text-foreground">{user.name}</strong>?
                </p>
                <div className="rounded-md border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-900/60 p-3 space-y-1 text-amber-900 dark:text-amber-300">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                    <span>Operational Continuity Notice</span>
                  </div>
                  <p className="text-xs text-amber-800 dark:text-amber-300">
                    Deactivating this user will revoke their operational login access immediately. All historical records, shift handovers, meter submissions, and audit logs linked to this user will remain preserved.
                  </p>
                </div>
              </>
            ) : (
              <p>
                Activating <strong className="text-foreground">{user.name}</strong> will restore their access to perform operational duties according to their assigned role and station scope.
              </p>
            )}
          </div>
        )}

        <DialogFooter className="pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isProcessing}
            className="text-xs"
          >
            Cancel
          </Button>

          {(!isSelf || !isDeactivating) && (
            <Button
              type="button"
              variant={isDeactivating ? "destructive" : "default"}
              size="sm"
              onClick={onConfirm}
              disabled={isProcessing}
              className="gap-1.5 text-xs font-medium"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : isDeactivating ? (
                <>
                  <PowerOff className="h-3.5 w-3.5" />
                  <span>Confirm Deactivation</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Confirm Activation</span>
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
