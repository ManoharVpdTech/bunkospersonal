"use client";

import * as React from "react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { ShellProvider, useShell } from "./ShellContext";
import { usePathname } from "next/navigation";
import { AuthProvider, useAuth } from "@/lib/auth/AuthContext";
import { canRoleAccessRoute, getRequiredPlaneForRoute } from "@/lib/auth/guards";
import { UserRole, AppPlane } from "@/types/common";
import { cn } from "@/lib/utils";

interface AppShellInnerProps {
  children: React.ReactNode;
  className?: string;
  maxWidth?: "default" | "full" | "constrained";
}

function AppShellInner({
  children,
  className,
  maxWidth = "default",
}: AppShellInnerProps) {
  const { mobileMenuOpen, setMobileMenuOpen } = useShell();
  const { isLoading, isAuthenticated, role } = useAuth();
  const pathname = usePathname();
  // Keep the page guard mounted for redirects, but never show fallback dealer navigation.
  const showNavigation = getRequiredPlaneForRoute(pathname) === null ||
    (!isLoading && isAuthenticated && role && canRoleAccessRoute(role, pathname));

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground antialiased selection:bg-primary/20 selection:text-primary">
      {showNavigation && (
        <>
          {/* Desktop Persistent Sidebar */}
          <div className="hidden lg:flex shrink-0">
            <Sidebar className="sticky top-0 h-screen" />
          </div>

          {/* Mobile Drawer Navigation */}
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetContent side="left" className="p-0 w-72 bg-card border-r border-border">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <Sidebar
                className="w-full border-0 h-full"
                onNavigate={() => setMobileMenuOpen(false)}
              />
            </SheetContent>
          </Sheet>
        </>
      )}

      {/* Main Content Layout */}
      <div className="flex flex-1 flex-col min-w-0 overflow-x-clip">
        {showNavigation && <Topbar />}
        <main
          className={cn(
            "flex-1 p-4 sm:p-6 xl:px-8 xl:py-7 w-full mx-auto",
            maxWidth === "default" && "max-w-[1440px]",
            maxWidth === "constrained" && "max-w-5xl",
            maxWidth === "full" && "max-w-none",
            className
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}

export interface AppShellProps extends AppShellInnerProps {
  initialRole?: UserRole;
  initialPlane?: AppPlane;
}

export function AppShell({
  children,
  initialRole = "DEALER_OWNER",
  ...props
}: AppShellProps) {
  return (
    <AuthProvider initialRole={initialRole}>
      <ShellProvider>
        <AppShellInner {...props}>{children}</AppShellInner>
      </ShellProvider>
    </AuthProvider>
  );
}
