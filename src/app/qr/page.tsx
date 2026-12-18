"use client";

import { Skeleton } from "@/components/ui/skeleton";
import * as React from "react";
import { QRCodeSVG } from "qrcode.react";

export default function QRDisplayPage() {
  const [url, setUrl] = React.useState("");

  React.useEffect(() => {
    setUrl(`${window.location.origin}/qr/scan`);
  }, []);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-6 p-6">
      <div className="text-center">
        <h1 className="text-2xl font-semibold">Customer Feedback</h1>
        <p className="text-muted-foreground text-sm mt-1">Scan to share your experience</p>
      </div>

      {!url ? <Skeleton className="size-[262px] rounded-2xl" /> : (
        <div className="bg-white p-5 rounded-2xl shadow-lg border border-border">
          <QRCodeSVG value={url} size={220} />
        </div>
      )}

      <p className="text-xs text-muted-foreground">{url}</p>
    </div>
  );
}
