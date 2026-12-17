"use client";

import { Skeleton } from "@/components/ui/skeleton";
import * as React from "react";
import { QRCodeSVG } from "qrcode.react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { MessageSquareWarning, Star } from "lucide-react";

export default function QRLandingPage() {
  const { stationId } = useParams<{ stationId: string }>();
  const [origin, setOrigin] = React.useState("");

  React.useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const baseUrl = `${origin}/qr/${stationId}`;

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 gap-8">
      <div className="text-center">
        <h1 className="text-2xl font-semibold text-foreground">Station Feedback</h1>
        <p className="text-muted-foreground mt-1 text-sm">Scan to share your experience</p>
      </div>

      {!origin ? <Skeleton className="size-[234px] rounded-2xl" /> : (
        <div className="bg-white p-4 rounded-xl shadow-md border border-border">
          <QRCodeSVG value={baseUrl} size={200} />
        </div>
      )}

      <div className="flex flex-col gap-3 w-full max-w-xs">
        <Link
          href={`/qr/${stationId}/complaint`}
          className="flex items-center gap-3 bg-destructive/10 hover:bg-destructive/20 text-destructive border border-destructive/30 rounded-xl px-5 py-4 font-medium transition-colors"
        >
          <MessageSquareWarning className="w-5 h-5 shrink-0" />
          Raise a Complaint
        </Link>
        <Link
          href={`/qr/${stationId}/feedback`}
          className="flex items-center gap-3 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30 rounded-xl px-5 py-4 font-medium transition-colors"
        >
          <Star className="w-5 h-5 shrink-0" />
          Submit Feedback
        </Link>
      </div>

      <p className="text-xs text-muted-foreground">Station ID: {stationId}</p>
    </div>
  );
}
