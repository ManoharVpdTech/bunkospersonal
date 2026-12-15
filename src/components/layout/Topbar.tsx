"use client";

import * as React from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { StationSelector } from "@/components/navigation/StationSelector";
import { NotificationBell } from "@/components/navigation/NotificationBell";
import { UserMenu } from "@/components/navigation/UserMenu";
import { useShell } from "@/components/layout/ShellContext";
import { cn } from "@/lib/utils";

interface TopbarProps {
  className?: string;
}

export function Topbar({ className }: TopbarProps) {
  const { setMobileMenuOpen } = useShell();

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-border bg-card px-3 sm:px-6 xl:px-8 select-none gap-2",
        className
      )}
    >
      {/* Left section: Mobile trigger & Breadcrumbs */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
        <Button
          variant="outline"
          size="icon-sm"
          className="lg:hidden shrink-0 size-11"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open Navigation Menu"
        >
          <Menu className="h-4 w-4" />
        </Button>

        <div className="hidden sm:block min-w-0 overflow-hidden">
          <Breadcrumbs showHome={false} />
        </div>
      </div>

      {/* Right section: Station Selector, Notifications, User Menu */}
      <div className="flex items-center gap-1 sm:gap-3 min-w-0">
        {/* Station Selector is relevant for Web Plane and scoped Control views */}
        <div className="hidden sm:block">
          <StationSelector />
        </div>

        {/* Compact Station icon on extra small screens (<640px) */}
        <div className="sm:hidden min-w-0">
          <StationSelector showLocation={false} />
        </div>

        <NotificationBell />

        <UserMenu />
      </div>
    </header>
  );
}
