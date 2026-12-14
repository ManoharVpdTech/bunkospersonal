"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export interface ManagerTabItem {
  value: string;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
  content: React.ReactNode;
}

interface ManagerTabbedWorkspaceProps {
  title: string;
  description?: string;
  basePath: string;
  defaultTab: string;
  tabs: ManagerTabItem[];
  headerActions?: React.ReactNode;
  className?: string;
}

function ManagerTabbedWorkspaceInner({
  title,
  description,
  basePath,
  defaultTab,
  tabs,
  headerActions,
  className,
}: ManagerTabbedWorkspaceProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");

  const validValues = React.useMemo(() => new Set(tabs.map((t) => t.value)), [tabs]);
  const activeTab = tabParam && validValues.has(tabParam) ? tabParam : defaultTab;

  const handleTabChange = (nextTab: string) => {
    if (!validValues.has(nextTab)) return;
    const url = nextTab === defaultTab ? basePath : `${basePath}?tab=${encodeURIComponent(nextTab)}`;
    router.replace(url, { scroll: false });
  };

  return (
    <div className={cn("space-y-5", className)}>
      <div className="flex flex-col gap-3 border-b border-border/80 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {title}
          </h1>
          {description && (
            <p className="text-xs text-muted-foreground sm:text-sm">{description}</p>
          )}
        </div>
        {headerActions && <div className="flex items-center gap-2 shrink-0">{headerActions}</div>}
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <div className="overflow-x-auto pb-1">
          <TabsList className="inline-flex h-10 w-max min-w-full sm:min-w-0 justify-start bg-muted/80 p-1">
            {tabs.map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="gap-1.5 px-3 py-1.5 text-xs sm:text-sm"
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span className="ml-1 rounded-full bg-primary/15 px-1.5 py-0.2 text-xs font-semibold text-primary">
                    {tab.badge}
                  </span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {tabs.map((tab) => (
          <TabsContent key={tab.value} value={tab.value} className="mt-0 outline-none">
            {activeTab === tab.value ? tab.content : null}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

/**
 * URL-synchronized tabbed workspace for consolidated Station Manager modules.
 */
export function ManagerTabbedWorkspace(props: ManagerTabbedWorkspaceProps) {
  return (
    <React.Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-14 rounded-lg bg-muted/50 animate-pulse" />
          <div className="h-10 w-80 rounded-lg bg-muted/50 animate-pulse" />
          <div className="h-64 rounded-lg bg-muted/40 animate-pulse" />
        </div>
      }
    >
      <ManagerTabbedWorkspaceInner {...props} />
    </React.Suspense>
  );
}
