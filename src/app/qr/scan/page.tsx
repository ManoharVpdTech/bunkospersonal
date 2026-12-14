"use client";

import Link from "next/link";
import { MessageSquareWarning, Star } from "lucide-react";

export default function QRScanLandingPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 gap-8">
      <div className="text-center">
        <h1 className="text-2xl font-semibold">How can we help?</h1>
        <p className="text-muted-foreground text-sm mt-1">Choose an option below</p>
      </div>

      <div className="flex flex-col gap-4 w-full max-w-xs">
        <Link
          href="/qr/scan/complaint"
          className="flex items-center gap-4 bg-destructive/10 hover:bg-destructive/20 text-destructive border border-destructive/30 rounded-2xl px-6 py-5 font-medium transition-colors"
        >
          <MessageSquareWarning className="w-6 h-6 shrink-0" />
          <div>
            <div className="font-semibold">Raise a Complaint</div>
            <div className="text-xs font-normal opacity-70 mt-0.5">Report an issue at this station</div>
          </div>
        </Link>

        <Link
          href="/qr/scan/feedback"
          className="flex items-center gap-4 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30 rounded-2xl px-6 py-5 font-medium transition-colors"
        >
          <Star className="w-6 h-6 shrink-0" />
          <div>
            <div className="font-semibold">Submit Feedback</div>
            <div className="text-xs font-normal opacity-70 mt-0.5">Share your experience with us</div>
          </div>
        </Link>
      </div>
    </div>
  );
}
