"use client";

import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { formatClock } from "@/lib/format";

export const CHART_COLORS = {
  ce: "var(--danger)",
  pe: "var(--success)",
  primary: "var(--primary)",
  sky: "#38bdf8",
  amber: "#f59e0b",
  muted: "var(--muted)",
};

/** Width of the chart's container. The SVG is absolutely positioned so it never widens its own container. */
function useElementWidth<T extends HTMLElement>(fallback = 600) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(fallback);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = (w: number) => setWidth(Math.max(200, Math.round(w)));
    measure(el.getBoundingClientRect().width);
    const observer = new ResizeObserver(([entry]) => {
      if (entry) measure(entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Axis range snapped to round steps (1, 2, 2.5, 5 × 10ⁿ) so tick labels read cleanly. */
function niceScale(values: number[], includeZero = false, count = 4) {
  let min = Math.min(...values, ...(includeZero ? [0] : []));
  let max = Math.max(...values, ...(includeZero ? [0] : []));
  if (!Number.isFinite(min) || !Number.isFinite(max)) return { min: 0, max: 1, ticks: [0, 1] };
  if (min === max) {
    min -= Math.abs(min) * 0.01 || 1;
    max += Math.abs(max) * 0.01 || 1;
  }
  const raw = (max - min) / count;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / magnitude;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * magnitude;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v / step) * step);
  return { min: lo, max: hi, ticks };
}

function Tooltip({ x, width, title, rows }: { x: number; width: number; title: string; rows: { label: string; color: string; value: string }[] }) {
  const flip = x > width / 2;
  return (
    <div
      className="pointer-events-none absolute top-1 z-10 min-w-36 rounded-lg border border-border bg-surface/95 px-3 py-2 text-xs shadow-lg backdrop-blur"
      style={flip ? { right: width - x + 10 } : { left: x + 10 }}
    >
      <p className="mb-1 font-medium text-muted">{title}</p>
      {rows.map((row) => (
        <p key={row.label} className="flex items-center justify-between gap-3 tabular-nums">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: row.color }} aria-hidden />
            {row.label}
          </span>
          <span className="font-medium">{row.value}</span>
        </p>
      ))}
    </div>
  );
}

export type LineSeries = {
  label: string;
  color: string;
  values: number[];
  axis?: "left" | "right";
  dashed?: boolean;
  format?: (value: number) => string;
};

/** Time-series line chart with optional second axis and hover tooltip. */
export function LineChart({
  times,
  series,
  height = 240,
  formatLeft = (v) => v.toFixed(0),
  formatRight = (v) => v.toFixed(0),
  fixedTicks,
  label,
  animated = false,
}: {
  /** Draw the lines in from the left, with a soft fill and an end marker. */
  animated?: boolean;
  /** Fixed left-axis ticks, ascending. */
  fixedTicks?: number[];
  times: string[];
  series: LineSeries[];
  height?: number;
  formatLeft?: (value: number) => string;
  formatRight?: (value: number) => string;
  label: string;
}) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const gradientId = useId();
  const hasRight = series.some((s) => s.axis === "right");
  const compact = width < 480;
  const pad = { left: compact ? 44 : 56, right: hasRight ? (compact ? 44 : 56) : 12, top: 10, bottom: 24 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const n = times.length;

  const left = fixedTicks?.length
    ? { min: fixedTicks[0] ?? 0, max: fixedTicks.at(-1) ?? 1, ticks: fixedTicks }
    : niceScale(series.filter((s) => s.axis !== "right").flatMap((s) => s.values));
  const right = niceScale(series.filter((s) => s.axis === "right").flatMap((s) => s.values));
  const x = (i: number) => pad.left + (n <= 1 ? innerW / 2 : (i / (n - 1)) * innerW);
  const y = (v: number, axis: "left" | "right" = "left") => {
    const d = axis === "right" ? right : left;
    return pad.top + innerH - ((v - d.min) / (d.max - d.min)) * innerH;
  };

  const xTickCount = Math.max(2, Math.min(6, Math.floor(innerW / 90)));
  const tickCount = Math.min(xTickCount, n);
  const xTicks = n <= 1 ? [0] : Array.from({ length: tickCount }, (_, i) => Math.round((i * (n - 1)) / (tickCount - 1)));

  const onMove = (event: PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const i = Math.round(((px - pad.left) / innerW) * (n - 1));
    setHover(Math.min(n - 1, Math.max(0, i)));
  };

  return (
    <div ref={ref} className="relative w-full min-w-0 select-none" style={{ height }}>
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={label}
        className="absolute inset-0 block touch-pan-y"
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={(event) => event.pointerType === "mouse" && setHover(null)}
      >
        {left.ticks.map((t) => (
          <g key={`l${t}`}>
            <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeDasharray="3 4" />
            <text x={pad.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-muted text-[10px] tabular-nums">
              {formatLeft(t)}
            </text>
          </g>
        ))}
        {hasRight &&
          right.ticks.map((t) => (
            <text
              key={`r${t}`}
              x={width - pad.right + 8}
              y={y(t, "right")}
              dy="0.32em"
              className="fill-muted text-[10px] tabular-nums"
            >
              {formatRight(t)}
            </text>
          ))}
        {xTicks.map((i) => (
          <text key={`x${i}`} x={x(i)} y={height - 6} textAnchor="middle" className="fill-muted text-[10px] tabular-nums">
            {times[i] ? formatClock(times[i]) : ""}
          </text>
        ))}
        <g className={animated ? "reveal-x" : undefined}>
          {series.map((s, si) => {
            const d = s.values.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v, s.axis).toFixed(1)}`).join("");
            const last = s.values.length - 1;
            const end = s.values[last];
            const fillId = `${gradientId}-${si}`;
            return (
              <g key={s.label}>
                {animated && !s.dashed && last > 0 && series.length <= 2 && (
                  <>
                    <defs>
                      <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={s.color} stopOpacity={0.14} />
                        <stop offset="100%" stopColor={s.color} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <path d={`${d}L${x(last)},${pad.top + innerH}L${x(0)},${pad.top + innerH}Z`} fill={`url(#${fillId})`} />
                  </>
                )}
                <path
                  d={d}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={2}
                  strokeDasharray={s.dashed ? "5 4" : undefined}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {animated && end !== undefined && (
                  <circle cx={x(last)} cy={y(end, s.axis)} r={3.5} fill={s.color} stroke="var(--surface)" strokeWidth={1.5} />
                )}
              </g>
            );
          })}
        </g>
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={pad.top + innerH} stroke="var(--muted)" strokeOpacity={0.5} />
            {series.map((s) =>
              s.values[hover] === undefined ? null : (
                <circle key={s.label} cx={x(hover)} cy={y(s.values[hover], s.axis)} r={3.5} fill={s.color} stroke="var(--surface)" strokeWidth={1.5} />
              ),
            )}
          </g>
        )}
      </svg>
      {hover !== null && times[hover] && (
        <Tooltip
          x={x(hover)}
          width={width}
          title={formatClock(times[hover])}
          rows={series.map((s) => {
            const v = s.values[hover] ?? 0;
            return { label: s.label, color: s.color, value: (s.format ?? (s.axis === "right" ? formatRight : formatLeft))(v) };
          })}
        />
      )}
    </div>
  );
}

export type BarSeries = { label: string; color: string; values: number[]; /** Per-bar override of `color`. */ colors?: string[] };

/** Grouped vertical bars per category; handles negative values around a zero line. */
export function BarChart({
  categories,
  series,
  height = 260,
  format = (v) => v.toFixed(0),
  highlight,
  label,
  animated = false,
}: {
  animated?: boolean;
  categories: string[];
  series: BarSeries[];
  height?: number;
  format?: (value: number) => string;
  highlight?: string;
  label: string;
}) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const pad = { left: width < 480 ? 42 : 52, right: 16, top: 10, bottom: 26 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const d = niceScale(series.flatMap((s) => s.values), true);
  const y = (v: number) => pad.top + innerH - ((v - d.min) / (d.max - d.min)) * innerH;
  const group = innerW / Math.max(1, categories.length);
  const barW = Math.max(2, (group * 0.72) / series.length);
  const labelEvery = Math.max(1, Math.ceil(44 / group));

  return (
    <div ref={ref} className="relative w-full min-w-0 select-none" style={{ height }}>
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={label}
        className="absolute inset-0 block"
        onPointerLeave={(event) => event.pointerType === "mouse" && setHover(null)}
      >
        {d.ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeDasharray="3 4" />
            <text x={pad.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-muted text-[10px] tabular-nums">
              {format(t)}
            </text>
          </g>
        ))}
        <line x1={pad.left} x2={width - pad.right} y1={y(0)} y2={y(0)} stroke="var(--muted)" strokeOpacity={0.6} />
        {categories.map((category, ci) => {
          const gx = pad.left + ci * group;
          const active = hover === ci;
          return (
            <g key={category} onPointerEnter={() => setHover(ci)}>
              <rect
                x={gx}
                y={pad.top}
                width={group}
                height={innerH}
                fill={category === highlight ? "var(--primary)" : "var(--muted)"}
                fillOpacity={active ? 0.12 : category === highlight ? 0.08 : 0}
              />
              {series.map((s, si) => {
                const v = s.values[ci] ?? 0;
                const top = Math.min(y(v), y(0));
                return (
                  <rect
                    key={s.label}
                    x={gx + group * 0.14 + si * barW}
                    y={top}
                    width={barW - 1}
                    height={Math.max(1, Math.abs(y(v) - y(0)))}
                    rx={animated ? Math.min(3, (barW - 1) / 2) : 1.5}
                    fill={s.colors?.[ci] ?? s.color}
                    fillOpacity={hover === null || active ? 0.9 : 0.55}
                    className={animated ? "grow-y transition-[fill-opacity] duration-200" : undefined}
                    data-negative={v < 0 ? "" : undefined}
                    style={animated ? ({ "--delay": `${150 + (ci / categories.length) * 450}ms` } as CSSProperties) : undefined}
                  />
                );
              })}
              {ci % labelEvery === 0 && (
                <text
                  x={gx + group / 2}
                  y={height - 8}
                  textAnchor="middle"
                  className={`text-[10px] tabular-nums ${category === highlight ? "fill-primary font-semibold" : "fill-muted"}`}
                >
                  {category}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {hover !== null && categories[hover] && (
        <Tooltip
          x={pad.left + hover * group + group / 2}
          width={width}
          title={categories[hover] === highlight ? `${categories[hover]} (ATM)` : categories[hover]}
          rows={series.map((s) => ({ label: s.label, color: s.colors?.[hover] ?? s.color, value: format(s.values[hover] ?? 0) }))}
        />
      )}
    </div>
  );
}

export function Sparkline({ values, color, height = 36 }: { values: number[]; color: string; height?: number }) {
  if (values.length < 2) return <div style={{ height }} />;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values.map((v, i) => `${((i / (values.length - 1)) * 100).toFixed(2)},${(36 - ((v - min) / span) * 32 - 2).toFixed(2)}`);
  return (
    <svg viewBox="0 0 100 36" preserveAspectRatio="none" className="block w-full" style={{ height }} aria-hidden>
      <polyline points={points.join(" ")} fill="none" stroke={color} strokeWidth={1.75} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}
