"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Fuel,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useShell } from "@/components/layout/ShellContext";
import { getNavigationForRole, isRouteActive, NavItem } from "@/config/navigation";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface SidebarProps {
  className?: string;
  onNavigate?: () => void;
}

export function Sidebar({ className, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const { role, plane, sidebarCollapsed: collapsed, toggleSidebar } = useShell();

  const navGroups = React.useMemo(() => {
    return getNavigationForRole(role, plane);
  }, [role, plane]);

  const sidebarCollapsed = collapsed && !onNavigate;

  const activeItem = navGroups.flatMap(group => group.items).find(item =>
    isRouteActive(pathname, item.href, item.exact)
  );

  return (
    <TooltipProvider delayDuration={0}>
      <aside
        className={cn(
          "relative flex flex-col h-full border-r border-border bg-card z-20 select-none",
          sidebarCollapsed ? "w-16" : "w-[248px]",
          className
        )}
      >
        {/* Brand Header */}
        <div className="flex h-16 shrink-0 items-center justify-between px-3 lg:px-4">
          <Link
            href="/"
            onClick={onNavigate}
            className="flex items-center gap-2 overflow-hidden focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded-md p-1"
          >
            <Fuel className="size-7 text-primary" strokeWidth={1.6} />
            <span className={sidebarCollapsed ? "sr-only" : "text-xl font-semibold"}>BunkOS</span>
          </Link>

          {!sidebarCollapsed && !onNavigate && (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={toggleSidebar}
              className="h-7 w-7 text-muted-foreground hover:text-foreground hidden lg:flex"
              aria-label="Collapse Sidebar"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Dynamic Navigation Groups */}
        <nav aria-label="Main navigation" className="flex-1 overflow-y-auto pt-1 px-3 space-y-6 pb-6">
          {navGroups.map((group) => (
            <div key={group.id} className="space-y-1">
              {!sidebarCollapsed && group.label !== "Overview" && (
                <div className="px-3 text-[13px] font-medium text-muted-foreground mb-2">
                  {group.label}
                </div>
              )}

              {group.items.map((item: NavItem) => {
                const Icon = item.icon;
                // Sales and payment checks share a destination. Mark its first link only.
                const isActive = item === activeItem;

                if (sidebarCollapsed) {
                  return (
                    <Tooltip key={item.id}>
                      <TooltipTrigger asChild>
                        <Link
                          href={item.href}
                          aria-current={isActive ? "page" : undefined}
                          onClick={onNavigate}
                          className={cn(
                            "flex h-9 w-9 items-center justify-center rounded-md mx-auto transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            isActive
                              ? "bg-accent text-accent-foreground"
                              : "text-secondary-foreground hover:bg-muted hover:text-foreground"
                          )}
                          aria-label={item.label}
                        >
                          <Icon className="h-4 w-4" />
                        </Link>
                      </TooltipTrigger>
                      <TooltipContent side="right" className="font-medium text-xs">
                        <p>{item.label}</p>
                        {item.badge && (
                          <span className="text-xs opacity-80"> ({item.badge})</span>
                        )}
                      </TooltipContent>
                    </Tooltip>
                  );
                }

                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    onClick={onNavigate}
                    className={cn(
                      "flex items-center gap-3 rounded-md px-3 py-2 min-h-11 lg:min-h-9 text-sm transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring select-none",
                      isActive
                        ? "bg-accent text-accent-foreground font-semibold"
                        : "text-secondary-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-[18px] stroke-[1.5] shrink-0 transition-colors",
                        isActive
                          ? "text-accent-foreground"
                          : "text-muted-foreground group-hover:text-foreground"
                      )}
                    />
                    <span className="flex-1">{item.label}</span>

                    {item.badge && (
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.2 text-xs font-semibold uppercase",
                          item.badgeVariant === "success" && "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
                          item.badgeVariant === "warning" && "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
                          item.badgeVariant === "destructive" && "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300",
                          (!item.badgeVariant || item.badgeVariant === "default") && "bg-primary/20 text-primary"
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Collapsed expand toggle button */}
        {sidebarCollapsed && (
          <div className="border-t border-border p-2 flex justify-center">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={toggleSidebar}
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
              aria-label="Expand Sidebar"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </aside>
    </TooltipProvider>
  );
}
