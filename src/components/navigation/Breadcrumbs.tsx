"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Home } from "lucide-react";
import { BreadcrumbItem } from "@/types/common";
import { BUNKOS_NAVIGATION_ITEMS } from "@/config/navigation";
import { cn } from "@/lib/utils";

interface BreadcrumbsProps {
  items?: BreadcrumbItem[];
  showHome?: boolean;
  className?: string;
}

export function Breadcrumbs({ items, showHome = true, className }: BreadcrumbsProps) {
  const pathname = usePathname();

  const resolvedItems = React.useMemo<BreadcrumbItem[]>(() => {
    if (items && items.length > 0) return items;

    if (!pathname || pathname === "/") {
      return [{ label: "Overview", active: true }];
    }

    const segments = pathname.split("/").filter(Boolean);
    const generated: BreadcrumbItem[] = [];
    let cumulativeHref = "";

    segments.forEach((segment, idx) => {
      cumulativeHref += `/${segment}`;
      const isLast = idx === segments.length - 1;

      // Try finding friendly label from navigation registry
      const matchedNav = BUNKOS_NAVIGATION_ITEMS.find((item) => item.href === cumulativeHref);

      let label = segment === "dealer" ? "Owner" : matchedNav?.label;
      if (!label) {
        label = segment
          .replace(/-/g, " ")
          .replace(/\b\w/g, (char) => char.toUpperCase());
      }

      generated.push({
        label,
        href: isLast ? undefined : cumulativeHref,
        active: isLast,
      });
    });

    return generated;
  }, [items, pathname]);

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(
        "flex items-center space-x-3 text-sm text-muted-foreground min-w-0 overflow-hidden",
        className
      )}
    >
      {showHome && (
        <>
          <Link
            href="/"
            className="flex items-center text-muted-foreground hover:text-foreground transition-colors p-0.5 shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded-xs"
            aria-label="Home"
          >
            <Home className="h-3.5 w-3.5" />
          </Link>
          <ChevronRight
            className="h-3 w-3 text-muted-foreground/60 shrink-0"
            aria-hidden="true"
          />
        </>
      )}

      {resolvedItems.map((item, index) => {
        const isLast = index === resolvedItems.length - 1;

        return (
          <React.Fragment key={index}>
            {isLast || !item.href ? (
              <span
                className={cn(
                  "truncate font-medium max-w-[140px] sm:max-w-[200px]",
                  isLast ? "text-foreground font-semibold" : "text-muted-foreground"
                )}
                aria-current={isLast ? "page" : undefined}
                title={item.label}
              >
                {item.label}
              </span>
            ) : (
              <Link
                href={item.href}
                className="hover:text-foreground transition-colors truncate max-w-[100px] sm:max-w-[160px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded-xs"
                title={item.label}
              >
                {item.label}
              </Link>
            )}
            {!isLast && (
              <ChevronRight
                className="h-3 w-3 text-muted-foreground/60 shrink-0"
                aria-hidden="true"
              />
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
