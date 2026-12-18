"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthContext";
import { ROLE_LANDING_ROUTES, ROUTES } from "@/lib/constants/routes";
import { Skeleton } from "@/components/ui/skeleton";

export default function RootPage() {
  const router = useRouter();
  const { status, isAuthenticated, role } = useAuth();

  React.useEffect(() => {
    // Wait until initial session check completes
    if (status === "authenticating") return;

    if (!isAuthenticated || !role) {
      router.replace(ROUTES.LOGIN);
      return;
    }

    const targetRoute = ROLE_LANDING_ROUTES[role] || ROUTES.LOGIN;
    router.replace(targetRoute);
  }, [status, isAuthenticated, role, router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4 select-none">
      <div className="flex flex-col items-center gap-4 max-w-sm w-full text-center">
        <Skeleton className="size-12 rounded-xl" />
        <div className="space-y-2 w-full">
          <Skeleton className="h-4 w-1/2 mx-auto" />
          <Skeleton className="h-3 w-3/4 mx-auto" />
        </div>
      </div>
    </div>
  );
}
