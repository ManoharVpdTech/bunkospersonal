"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { addSubmission } from "@/lib/customerSubmissions";
import { Button } from "@/components/ui/button";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import Link from "next/link";

export default function ComplaintPage() {
  const { stationId } = useParams<{ stationId: string }>();
  const router = useRouter();
  const [submitted, setSubmitted] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [form, setForm] = React.useState({ name: "", phone: "", message: "" });

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    addSubmission({ type: "complaint", stationId, ...form });
    setLoading(false);
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        <CheckCircle2 className="w-14 h-14 text-green-500" />
        <h2 className="text-xl font-semibold">Complaint Submitted</h2>
        <p className="text-muted-foreground text-sm">Our team will look into this shortly.</p>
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
      <h1 className="text-xl font-semibold mb-1">Raise a Complaint</h1>
      <p className="text-muted-foreground text-sm mb-6">Tell us what went wrong and we'll address it.</p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Your Name</label>
          <input
            name="name"
            required
            value={form.name}
            onChange={handleChange}
            placeholder="e.g. Ravi Kumar"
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
          <label className="text-sm font-medium">Describe your complaint</label>
          <textarea
            name="message"
            required
            rows={4}
            value={form.message}
            onChange={handleChange}
            placeholder="What happened?"
            className="border border-border rounded-md px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
          />
        </div>
        <Button type="submit" loading={loading} className="mt-2">
          Submit Complaint
        </Button>
      </form>
    </div>
  );
}
