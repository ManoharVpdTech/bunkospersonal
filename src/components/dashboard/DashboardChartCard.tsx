"use client";

import * as React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DashboardChartPoint } from "@/types/dashboard";
import { cn } from "@/lib/utils";

interface DashboardChartCardProps {
  title: string;
  description?: string;
  data: DashboardChartPoint[];
  type?: "area" | "bar";
  valuePrefix?: string;
  valueSuffix?: string;
  height?: number;
  className?: string;
  headerAction?: React.ReactNode;
}

export function DashboardChartCard({
  title,
  description,
  data,
  type = "area",
  valuePrefix = "",
  valueSuffix = "",
  height = 180,
  className,
  headerAction,
}: DashboardChartCardProps) {
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <Card className={cn("overflow-hidden", className)}>
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-semibold">{title}</CardTitle>
          {description && <CardDescription className="text-xs">{description}</CardDescription>}
        </CardHeader>
        <CardContent className="p-6 text-center text-xs text-muted-foreground">
          No chart data available for this time range.
        </CardContent>
      </Card>
    );
  }

  const maxValue = Math.max(...data.map((d) => d.value), 1);
  const minValue = Math.min(...data.map((d) => d.value), 0);
  const range = maxValue - minValue || 1;

  // SVG Area path generation
  const svgWidth = 600;
  const svgHeight = height;
  const paddingX = 20;
  const paddingY = 20;
  const usableWidth = svgWidth - paddingX * 2;
  const usableHeight = svgHeight - paddingY * 2;

  const points = data.map((d, index) => {
    const x = paddingX + (index / (data.length - 1 || 1)) * usableWidth;
    const y = paddingY + usableHeight - ((d.value - minValue) / range) * usableHeight;
    return { x, y, data: d };
  });

  const pathD = points.reduce((acc, p, idx) => {
    return idx === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`;
  }, "");

  const areaD = points.length > 0
    ? `${pathD} L ${points[points.length - 1].x} ${paddingY + usableHeight} L ${points[0].x} ${paddingY + usableHeight} Z`
    : "";

  return (
    <Card className={cn("overflow-hidden border-border bg-card", className)}>
      <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="text-sm font-semibold text-foreground">{title}</CardTitle>
          {description && <CardDescription className="text-xs text-muted-foreground">{description}</CardDescription>}
        </div>
        {headerAction}
      </CardHeader>

      <CardContent className="p-4 pt-1">
        {/* Active hover stats banner */}
        <div className="h-6 flex items-center justify-between text-xs mb-1 font-mono">
          {hoveredIdx !== null && data[hoveredIdx] ? (
            <>
              <span className="text-muted-foreground font-sans">
                {data[hoveredIdx].label}:
              </span>
              <span className="font-semibold text-foreground">
                {valuePrefix}
                {data[hoveredIdx].formattedValue || data[hoveredIdx].value.toLocaleString("en-IN")}
                {valueSuffix}
              </span>
            </>
          ) : (
            <span className="text-xs text-muted-foreground/60 font-sans">
              Hover over points to inspect telemetry
            </span>
          )}
        </div>

        {type === "area" ? (
          <div className="relative w-full overflow-hidden select-none" style={{ height: `${svgHeight}px` }}>
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="w-full h-full overflow-visible"
              preserveAspectRatio="none"
              aria-label={`${title} chart`}
            >
              <defs>
                <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-primary, #0f3d62)" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="var(--color-primary, #0f3d62)" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Gridlines */}
              <line
                x1={paddingX}
                y1={paddingY}
                x2={svgWidth - paddingX}
                y2={paddingY}
                stroke="currentColor"
                className="text-border/40"
                strokeDasharray="4 4"
              />
              <line
                x1={paddingX}
                y1={paddingY + usableHeight / 2}
                x2={svgWidth - paddingX}
                y2={paddingY + usableHeight / 2}
                stroke="currentColor"
                className="text-border/40"
                strokeDasharray="4 4"
              />
              <line
                x1={paddingX}
                y1={paddingY + usableHeight}
                x2={svgWidth - paddingX}
                y2={paddingY + usableHeight}
                stroke="currentColor"
                className="text-border/60"
              />

              {/* Area fill */}
              <path d={areaD} fill="url(#areaGradient)" />

              {/* Stroke line */}
              <path
                d={pathD}
                fill="none"
                stroke="var(--color-primary, #0f3d62)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Interactive Point circles */}
              {points.map((p, idx) => (
                <circle
                  key={idx}
                  cx={p.x}
                  cy={p.y}
                  r={hoveredIdx === idx ? 5.5 : 3.5}
                  className={cn(
                    "transition-colors duration-150 cursor-pointer",
                    hoveredIdx === idx
                      ? "fill-primary stroke-background stroke-2"
                      : "fill-background stroke-primary stroke-2"
                  )}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              ))}
            </svg>
          </div>
        ) : (
          /* Bar Chart Mode */
          <div className="flex items-end gap-2 pt-4 pb-1 w-full" style={{ height: `${svgHeight}px` }}>
            {data.map((d, idx) => {
              const heightPct = Math.max(((d.value - minValue) / range) * 100, 8);
              const isHovered = hoveredIdx === idx;
              return (
                <div
                  key={idx}
                  className="flex-1 flex flex-col items-center gap-1 group cursor-pointer h-full justify-end"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  <div
                    className={cn(
                      "w-full rounded-t-xs transition-colors duration-150",
                      isHovered ? "bg-primary" : "bg-primary/70 hover:bg-primary"
                    )}
                    style={{ height: `${heightPct}%` }}
                  />
                  <span className="text-xs text-muted-foreground truncate font-mono">
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* X-axis labels */}
        {type === "area" && (
          <div className="flex justify-between text-xs text-muted-foreground font-mono mt-2 px-1 border-t border-border/40 pt-1">
            {data.map((d, idx) => (
              <span key={idx}>{d.label}</span>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
