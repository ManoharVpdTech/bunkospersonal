"use client";

import { InlineSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import { QRCodeSVG } from "qrcode.react";
import { getSubmissions, markReviewed, CustomerSubmission } from "@/lib/customerSubmissions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Star, MessageSquareWarning, RefreshCw, QrCode } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { useShell } from "@/components/layout/ShellContext";

export function CustomerFeedbackView() {
  const { currentStation, isStationLoading } = useShell();
  const stationId = currentStation?.id;
  const [submissions, setSubmissions] = React.useState<CustomerSubmission[]>([]);
  const [filter, setFilter] = React.useState<"all" | "complaint" | "feedback">("all");
  const [showQR, setShowQR] = React.useState(false);
  const [origin, setOrigin] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(true);
  const waiting = isStationLoading || (isLoading && !submissions.length);

  React.useEffect(() => {
    let active = true;
    setIsLoading(true);
    if (!stationId) {
      setSubmissions([]);
      setIsLoading(false);
      return () => {
        active = false;
      };
    }
    getSubmissions(stationId)
      .then((data) => {
        if (!active) return;
        setOrigin(window.location.origin);
        setSubmissions(data);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [stationId]);

  async function refresh() {
    if (!stationId) {
      setSubmissions([]);
      return;
    }
    setIsLoading(true);
    try {
      const data = await getSubmissions(stationId);
      setSubmissions(data);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleMarkReviewed(id: string) {
    await markReviewed(id);
    refresh();
  }

  const filtered = submissions.filter((s) => filter === "all" || s.type === filter);
  const newCount = submissions.filter((s) => s.status === "new").length;
  const qrUrl = stationId ? `${origin}/qr/${encodeURIComponent(stationId)}` : "";

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-semibold">Customer Feedback & Complaints</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {waiting ? <InlineSkeleton className="w-32" /> : newCount > 0 ? `${newCount} new submission${newCount > 1 ? "s" : ""}` : "All caught up"}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowQR((v) => !v)}>
            <QrCode className="w-4 h-4" />
            {showQR ? "Hide QR" : "Show QR"}
          </Button>
          <Button variant="outline" size="sm" onClick={refresh}>
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
        </div>
      </div>

      {showQR && origin && (
        <div className="flex flex-col items-center gap-3 border border-border rounded-xl p-6 bg-muted/30">
          <p className="text-sm font-medium">Share this QR with customers</p>
          <div className="bg-white p-3 rounded-lg shadow">
            <QRCodeSVG value={qrUrl} size={160} />
          </div>
          <p className="text-xs text-muted-foreground break-all">{qrUrl}</p>
        </div>
      )}

      <div className="flex gap-2">
        {(["all", "complaint", "feedback"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "px-3 py-1.5 rounded-md text-sm font-medium capitalize transition-colors",
              filter === f ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"
            )}
          >
            {f}
          </button>
        ))}
      </div>

      {waiting ? (
        <div className="flex flex-col gap-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="border rounded-xl p-4 bg-card space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-48" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground text-sm">No submissions yet.</div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((s) => (
            <SubmissionCard key={s.id} submission={s} onMarkReviewed={handleMarkReviewed} />
          ))}
        </div>
      )}
    </div>
  );
}

function SubmissionCard({
  submission: s,
  onMarkReviewed,
}: {
  submission: CustomerSubmission;
  onMarkReviewed: (id: string) => void;
}) {
  return (
    <div className={cn("border rounded-xl p-4 bg-card space-y-2", s.status === "new" && "border-primary/40")}>
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          {s.type === "complaint" ? (
            <MessageSquareWarning className="w-4 h-4 text-destructive shrink-0" />
          ) : (
            <Star className="w-4 h-4 text-yellow-500 shrink-0" />
          )}
          <span className="font-medium text-sm capitalize">{s.type}</span>
          {s.status === "new" && (
            <Badge variant="default" className="text-xs">New</Badge>
          )}
        </div>
        <span className="text-xs text-muted-foreground">
          {format(new Date(s.submittedAt), "dd MMM yyyy, hh:mm a")}
        </span>
      </div>

      <div className="text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{s.name}</span> · {s.phone}
      </div>

      {s.rating != null && s.rating > 0 && (
        <div className="flex gap-0.5">
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              className={cn("w-3.5 h-3.5", s.rating! >= star ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground")}
            />
          ))}
        </div>
      )}

      <p className="text-sm">{s.message}</p>

      {s.status === "new" && (
        <Button size="sm" variant="outline" onClick={() => onMarkReviewed(s.id)}>
          Mark as Reviewed
        </Button>
      )}
    </div>
  );
}
