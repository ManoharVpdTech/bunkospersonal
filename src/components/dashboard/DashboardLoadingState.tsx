import { Skeleton } from "@/components/ui/skeleton";
import { ChartSkeleton, ListSkeleton, MetricsSkeleton, TankSkeleton } from "@/components/ui/loading-patterns";

const titles = {
  manager: "Station overview",
  dealer: "Sales overview",
  attendant: "My shift",
  control: "Platform overview",
  platform: "Platform Overview",
};

export function DashboardLoadingState({ variant }: { variant?: keyof typeof titles }) {
  return (
    <div aria-busy="true" aria-label="Loading dashboard" className="min-w-0 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 space-y-2">
          {variant ? <h1>{titles[variant]}</h1> : <Skeleton className="h-7 w-52" />}
          {variant === "dealer" ? <p className="text-muted-foreground">Compare station revenue and review collections</p> : <Skeleton className="h-3 w-64" />}
        </div>
        <div className="flex gap-3">
          {variant === "dealer" && <Skeleton className="h-10 w-44" />}
          <Skeleton className="h-9 w-24" />
        </div>
      </div>
      {variant === "attendant" ? (
        <>
          <div className="grid gap-4 sm:gap-6 xl:grid-cols-2">
            <ListSkeleton rows={3} form /><ListSkeleton rows={3} />
          </div>
          <MetricsSkeleton grid="gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4" />
          <ListSkeleton rows={2} />
        </>
      ) : variant === "manager" ? (
        <>
          <MetricsSkeleton count={6} grid="gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3" />
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2"><ListSkeleton rows={4} /><ListSkeleton rows={3} /></div>
            <div className="space-y-4"><TankSkeleton /><TankSkeleton /><ListSkeleton rows={2} /></div>
          </div>
        </>
      ) : variant === "dealer" ? (
        <>
          <div className="grid grid-cols-2 gap-y-5 rounded-[14px] border bg-card py-4 xl:grid-cols-4 xl:py-5">
            {[0,1,2,3].map(i => <div key={i} className="space-y-3 border-r px-5 last:border-0">
              <Skeleton className="h-3 w-2/3" /><Skeleton className="h-7 w-4/5" /><Skeleton className="h-3 w-1/2" />
            </div>)}
          </div>
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="lg:col-span-2"><ChartSkeleton /></div><ChartSkeleton donut />
          </div>
          <div className="grid gap-5 xl:grid-cols-2"><ListSkeleton /><ListSkeleton /></div>
        </>
      ) : variant ? (
        <>
          <MetricsSkeleton count={6} grid={variant === "platform" ? "gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6" : "gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6"} />
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2"><ChartSkeleton /><ListSkeleton /></div>
            <div className="space-y-6"><ChartSkeleton donut /><ListSkeleton rows={3} /></div>
          </div>
        </>
      ) : <ListSkeleton />}
    </div>
  );
}
