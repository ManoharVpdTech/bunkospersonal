"use client";

import * as React from "react";
import Link from "next/link";
import { ShieldAlert, ArrowLeft, Fuel, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AuthProvider, useAuth } from "@/lib/auth/AuthContext";
import { ROLES } from "@/lib/constants/roles";
import { getSafeLandingRoute } from "@/lib/auth/guards";
import { ROUTES } from "@/lib/constants/routes";

function UnauthorizedContent() {
  const { user, role, logout } = useAuth();
  const roleMeta = role ? ROLES[role] : null;
  const safeRoute = role ? getSafeLandingRoute(role) : ROUTES.LOGIN;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted/30 p-4 sm:p-6 select-none">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Fuel className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Bunk<span className="text-primary font-semibold">OS</span>
          </h1>
        </div>

        <Card className="border-border shadow-md">
          <CardHeader className="text-center pb-4">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <CardTitle className="text-lg font-semibold text-foreground">
              Operational Zone Restricted
            </CardTitle>
            <CardDescription className="text-xs leading-relaxed">
              Your active session does not possess authorized clearance for this specific station workflow or administration module.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {user && (
              <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Current Operator:</span>
                  <span className="font-semibold text-foreground">{user.fullName}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Active Role:</span>
                  <Badge variant="outline" size="sm" className="font-medium">
                    {roleMeta?.label || role}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Operational Plane:</span>
                  <span className="font-mono text-muted-foreground uppercase text-xs">
                    {user.plane} PLANE
                  </span>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2 pt-2">
              <Link href={safeRoute} className="w-full">
                <Button className="w-full gap-2 text-xs font-semibold">
                  <ArrowLeft className="h-4 w-4" />
                  Return to Authorized Workspace
                </Button>
              </Link>

              <Button
                variant="outline"
                onClick={() => logout()}
                className="w-full gap-2 text-xs text-muted-foreground hover:text-foreground"
              >
                <LogOut className="h-4 w-4" />
                Sign in with different credentials
              </Button>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          Need higher access permissions? Contact your Station Dealer or System Administrator.
        </p>
      </div>
    </div>
  );
}

export default function UnauthorizedPage() {
  return (
    <AuthProvider>
      <UnauthorizedContent />
    </AuthProvider>
  );
}
