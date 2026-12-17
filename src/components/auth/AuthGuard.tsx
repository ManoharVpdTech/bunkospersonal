"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthContext";
import { canRoleAccessRoute, isPublicRoute } from "@/lib/auth/guards";
import { UserRole, AppPlane } from "@/types/common";
import { ROUTES } from "@/lib/constants/routes";
import { Skeleton } from "@/components/ui/skeleton";

interface AuthGuardProps {
  children: React.ReactNode;
  requiredRole?: UserRole;
  requiredPlane?: AppPlane;
  fallback?: React.ReactNode;
}

export function AuthGuard({
  children,
  requiredRole,
  requiredPlane,
  fallback,
}: AuthGuardProps) {
  const { role, plane, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  React.useEffect(() => {
    if (isLoading) return;

    // 1. Unauthenticated check
    if (!isAuthenticated && !isPublicRoute(pathname)) {
      const redirectUrl = `${ROUTES.LOGIN}?redirect=${encodeURIComponent(pathname)}`;
      router.replace(redirectUrl);
      return;
    }

    // 2. Specific role or plane authorization check
    if (isAuthenticated && role) {
      if (requiredRole && role !== requiredRole) {
        router.replace(ROUTES.UNAUTHORIZED);
        return;
      }

      if (requiredPlane && plane !== requiredPlane) {
        router.replace(ROUTES.UNAUTHORIZED);
        return;
      }

      if (!canRoleAccessRoute(role, pathname)) {
        router.replace(ROUTES.UNAUTHORIZED);
        return;
      }
    }
  }, [isAuthenticated, isLoading, role, plane, requiredRole, requiredPlane, pathname, router]);

  // Loading state placeholder
  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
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

  const redirectFallback = (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="flex flex-col items-center gap-4 max-w-sm w-full text-center">
        <Skeleton className="size-12 rounded-xl" />
        <div className="space-y-2 w-full">
          <Skeleton className="h-4 w-1/2 mx-auto" />
          <Skeleton className="h-3 w-3/4 mx-auto" />
        </div>
      </div>
    </div>
  );

  // If unauthenticated on protected route, show fallback while redirecting
  if (!isAuthenticated && !isPublicRoute(pathname)) {
    return fallback ? <>{fallback}</> : redirectFallback;
  }

  // If role unauthorized, show fallback while redirecting
  if (isAuthenticated && role && !canRoleAccessRoute(role, pathname)) {
    return fallback ? <>{fallback}</> : redirectFallback;
  }

  return <>{children}</>;
}
