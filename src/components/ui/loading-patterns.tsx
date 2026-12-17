import { Skeleton } from "./skeleton";
import { cn } from "@/lib/utils";

const panel = "rounded-xl border border-border bg-card";
const widths = ["w-3/5", "w-4/5", "w-1/2", "w-2/3"];

export function InlineSkeleton({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("bunk-skeleton inline-block h-3 w-8 rounded-md align-middle", className)} />;
}

export function MetricSkeleton({ index = 0 }: { index?: number }) {
  return (
    <div aria-busy="true" className={cn(panel, "min-w-0 space-y-2 p-4")}>
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="size-7 shrink-0 rounded-lg" />
      </div>
      <Skeleton className={cn("h-6", widths[index % 4])} />
      <div className="flex items-center gap-2">
        <Skeleton className="h-3 w-9 rounded-full" />
        <Skeleton className="h-2.5 w-1/3" />
      </div>
    </div>
  );
}

export function MetricsSkeleton({ count = 4, grid = "sm:grid-cols-2 lg:grid-cols-4 gap-4" }) {
  return <div aria-busy="true" className={cn("grid", grid)}>
    {Array.from({ length: count }, (_, i) => <MetricSkeleton key={i} index={i} />)}
  </div>;
}

export function ListSkeleton({ rows = 4, form = false }) {
  return <div aria-busy="true" className={cn(panel, "divide-y overflow-hidden")}>
    {Array.from({ length: rows }, (_, i) => (
      <div key={i} className="flex items-center gap-3 p-4">
        <Skeleton className={cn("size-9 shrink-0", form ? "rounded-lg" : "rounded-full")} />
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className={cn("h-3 max-w-48", widths[i % 4])} />
          <Skeleton className="h-2.5 w-2/5 max-w-32" />
        </div>
        <Skeleton className={form ? "h-9 w-1/3" : "h-5 w-14 rounded-full"} />
      </div>
    ))}
  </div>;
}

export function TableSkeleton({ rows = 6, columns = 6, header = true }) {
  return <div aria-busy="true" className={cn(panel, "divide-y overflow-hidden")}>
    {Array.from({ length: rows + Number(header) }, (_, r) => {
      const heading = header && r === 0;
      return <div key={r} className={cn("flex items-center gap-4 px-4", heading ? "h-10 bg-muted/40" : "h-14")}>
        {Array.from({ length: columns }, (_, c) => (
          <div key={c} className={cn("min-w-0 flex-1", c === 0 && "flex-[2]", c > 1 && c < columns - 1 && (c > 3 ? "hidden lg:block" : "hidden sm:block"))}>
            <Skeleton className={cn(widths[(r + c) % 4], heading ? "h-2.5" : c === columns - 1 ? "h-5 rounded-full" : "h-3")} />
            {!heading && c === 0 && <Skeleton className="mt-2 h-2 w-2/5" />}
          </div>
        ))}
      </div>;
    })}
  </div>;
}

export function ChartSkeleton({ donut = false }) {
  return <div aria-busy="true" className={cn(panel, "space-y-5 p-5")}>
    <div className="flex items-center justify-between"><Skeleton className="h-4 w-2/5" /><Skeleton className="h-7 w-20" /></div>
    {donut ? (
      <div className="flex h-52 items-center justify-evenly gap-3">
        <Skeleton className="aspect-square w-1/2 max-w-40 rounded-full [mask-image:radial-gradient(circle,transparent_44%,black_45%)]" />
        <div className="w-1/3 space-y-5">{widths.map(w => <Skeleton key={w} className={cn(w, "h-3")} />)}</div>
      </div>
    ) : (
      <div className="flex h-52 items-end justify-around gap-2 border-b border-l px-3">
        {[46, 64, 52, 78, 60, 70, 48, 62, 55, 74, 52, 66].map((height, i) =>
          <Skeleton key={i} className="max-w-9 flex-1 rounded-b-none" style={{ height: height + "%" }} />)}
      </div>
    )}
    <div className="flex justify-around">{widths.map(w => <Skeleton key={w} className="h-2 w-[14%]" />)}</div>
  </div>;
}

export function TankSkeleton() {
  return <div aria-busy="true" className={cn(panel, "flex items-center gap-4 p-5")}>
    <Skeleton className="h-24 w-16 shrink-0 rounded-[45%_45%_40%_40%/14%_14%_12%_12%]" />
    <div className="min-w-0 flex-1 space-y-3">
      <div className="flex items-center justify-between"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-5 w-16 rounded-full" /></div>
      <Skeleton className="h-3 w-1/4" />
      <Skeleton className="h-2 w-full rounded-full" />
      <div className="flex justify-between"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-4 w-1/4" /></div>
    </div>
  </div>;
}

export function SectionSkeleton({ form = false, rows = 4 }) {
  return <div aria-busy="true" className="space-y-4">
    <Skeleton className="h-6 w-48" /><Skeleton className="h-3 w-72" />
    <ListSkeleton form={form} rows={rows} />
  </div>;
}
