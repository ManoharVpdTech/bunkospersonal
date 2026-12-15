"use client";

import * as React from "react";
import Link from "next/link";
import { Fuel, Mail, ArrowLeft, CheckCircle2, AlertCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { authService } from "@/lib/auth/auth-service";
import { ROUTES } from "@/lib/constants/routes";

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid station operator email address.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await authService.requestPasswordReset({ email });
      setSuccessMessage(res.message);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to process recovery request.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted/20 p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-[420px] space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Fuel className="h-6 w-6" />
          </div>
          <div className="space-y-0.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Bunk<span className="text-primary font-semibold">OS</span>
            </h1>
            <p className="text-xs font-medium text-muted-foreground tracking-normal">
              Password Recovery
            </p>
          </div>
        </div>

        <Card className="border-border shadow-md">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-lg font-semibold text-foreground">
              Account Recovery
            </CardTitle>
            <CardDescription className="text-xs">
              Enter your registered email address to receive password reset instructions.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive" className="py-2.5">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle className="text-xs">Error</AlertTitle>
                <AlertDescription className="text-xs">{error}</AlertDescription>
              </Alert>
            )}

            {successMessage ? (
              <div className="space-y-4">
                <Alert variant="success" className="py-3">
                  <CheckCircle2 className="h-4 w-4" />
                  <AlertTitle className="text-xs font-semibold">Recovery Link Dispatched</AlertTitle>
                  <AlertDescription className="text-xs leading-relaxed">
                    {successMessage}
                  </AlertDescription>
                </Alert>

                <p className="text-xs text-muted-foreground text-center">
                  Did not receive an email? Check spam folder or contact your Station Dealer.
                </p>

                <div className="pt-2">
                  <Link href={ROUTES.LOGIN} className="w-full">
                    <Button variant="outline" className="w-full gap-2 text-xs">
                      <ArrowLeft className="h-4 w-4" />
                      Back to Sign In
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="recovery-email" required>
                    Registered Email Address
                  </Label>
                  <Input
                    id="recovery-email"
                    type="email"
                    placeholder="e.g. manager@highwayfuels.com"
                    leftIcon={<Mail className="h-4 w-4" />}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isSubmitting}
                    required
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full font-semibold text-xs h-9.5 gap-2"
                  loading={isSubmitting}
                  disabled={isSubmitting}
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Send Recovery Instructions</span>
                </Button>

                <div className="pt-2 text-center">
                  <Link
                    href={ROUTES.LOGIN}
                    className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors font-medium"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Return to Station Sign In</span>
                  </Link>
                </div>
              </form>
            )}
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          BunkOS Security • Encrypted Recovery Link Validation
        </p>
      </div>
    </div>
  );
}
