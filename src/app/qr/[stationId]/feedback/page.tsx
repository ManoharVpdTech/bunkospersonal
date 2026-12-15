"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { addSubmission } from "@/lib/customerSubmissions";
import { Button } from "@/components/ui/button";
import { ArrowLeft, CheckCircle2, Star } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export default function FeedbackPage() {
  const { stationId } = useParams<{ stationId: string }>();
  const [submitted, setSubmitted] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [form, setForm] = React.useState({ name: "", phone: "", message: "", rating: 0 });

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    addSubmission({ type: "feedback", stationId, ...form });
    setLoading(false);
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        <CheckCircle2 className="w-14 h-14 text-green-500" />
        <h2 className="text-xl font-semibold">Thank You!</h2>
        <p className="text-muted-foreground text-sm">Your feedback helps us serve you better.</p>
        <Link href={`/qr/${stationId}`} className="text-primary text-sm underline underline-offset-4">
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col p-6 max-w-md mx-auto">
      <Link href={`/qr/${stationId}`} className="flex items-center gap-1 text-sm text-muted-foreground mb-6 hover:text-foreground">
        <ArrowLeft className="w-4 h-4" /> Back
      </Link>
      <h1 className="text-xl font-semibold mb-1">Submit Feedback</h1>
      <p className="text-muted-foreground text-sm mb-6">We'd love to hear about your experience.</p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Your Name</label>
          <input
            name="name"
            required
            value={form.name}
            onChange={handleChange}
            placeholder="e.g. Priya Sharma"
            className="border border-border rounded-md px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Phone Number</label>
          <input
            name="phone"
            required
            value={form.phone}
            onChange={handleChange}
            placeholder="e.g. 9876543210"
            className="border border-border rounded-md px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Rating</label>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setForm((f) => ({ ...f, rating: star }))}
                className="p-0.5"
              >
                <Star
                  className={cn(
                    "w-7 h-7 transition-colors",
                    form.rating >= star ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"
                  )}
                />
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Your Comments</label>
          <textarea
            name="message"
            required
            rows={4}
            value={form.message}
            onChange={handleChange}
            placeholder="Share your experience..."
            className="border border-border rounded-md px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
          />
        </div>
        <Button type="submit" loading={loading} className="mt-2">
          Submit Feedback
        </Button>
      </form>
    </div>
  );
}
