"use client";

import { ArrowDownRight, ArrowUpRight, Clock } from "lucide-react";
import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { formatClock } from "@/lib/format";
import type { Decision, SignalsData } from "@/lib/market";

type Point = SignalsData["timeline"][number];

const STYLE: Record<Decision, { label: string; color: string; text: string; soft: string }> = {
  BUY_CE: { label: "BUY CE", color: "var(--success)", text: "text-success", soft: "bg-success/12" },
  BUY_PE: { label: "BUY PE", color: "var(--danger)", text: "text-danger", soft: "bg-danger/12" },
  NO_TRADE: { label: "NO TRADE", color: "var(--muted)", text: "text-muted", soft: "bg-surface-2" },
};

type Period = { decision: Decision; start: number; end: number; peak: number };

/** Consecutive readings with the same buy signal, merged into one period. */
function signalPeriods(timeline: Point[]): Period[] {
  const periods: Period[] = [];
  timeline.forEach((p, i) => {
    if (p.decision === "NO_TRADE") return;
    const score = p.decision === "BUY_CE" ? p.bullScore : p.bearScore;
    const last = periods.at(-1);
    if (last && last.end === i - 1 && last.decision === p.decision) {
      last.end = i;
      last.peak = Math.max(last.peak, score);
    } else periods.push({ decision: p.decision, start: i, end: i, peak: score });
  });
  return periods;
}

export function SignalTimeline({ data }: { data: SignalsData }) {
  const { timeline, scores } = data;
  const [focus, setFocus] = useState<number | null>(null);
  const periods = signalPeriods(timeline);
  const ce = periods.filter((p) => p.decision === "BUY_CE").length;
  const time = (i: number) => formatClock(timeline[i]?.time ?? "");

  return (
    <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 sm:px-6 sm:pt-6">
        <div className="flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
            <Clock className="size-[18px]" aria-hidden />
          </span>
          <div>
            <h2 className="text-base font-semibold leading-tight">Signal timeline</h2>
            <p className="mt-0.5 text-xs text-muted">
              {periods.length ? `${ce} BUY CE · ${periods.length - ce} BUY PE this session` : "No buy signals yet this session"}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="size-2 rounded-full bg-success" />
            Bullish
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="size-2 rounded-full bg-danger" />
            Bearish
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="w-3.5 border-t border-dashed border-muted" />
            Trigger {scores.buyAt}
          </span>
        </div>
      </div>

      <div className="px-3 pb-4 pt-5 sm:px-5">
        <ScoreChart timeline={timeline} periods={periods} max={scores.max} trigger={scores.buyAt} focus={focus} />
      </div>

      {periods.length > 0 && (
        <ol className="grid grid-cols-1 gap-2 border-t border-border p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
          {periods.map((p) => {
            const s = STYLE[p.decision];
            const Icon = p.decision === "BUY_CE" ? ArrowUpRight : ArrowDownRight;
            return (
              <li
                key={p.start}
                onPointerEnter={() => setFocus(p.start)}
                onPointerLeave={() => setFocus(null)}
                className="flex items-center gap-2.5 rounded-lg bg-surface-2/50 px-3 py-2.5 transition-colors hover:bg-surface-2"
              >
                <span className={`grid size-7 shrink-0 place-items-center rounded-md ${s.soft} ${s.text}`}>
                  <Icon className="size-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`text-xs font-semibold ${s.text}`}>{s.label}</p>
                  <p className="text-xs tabular-nums text-muted">
                    {time(p.start)}
                    {p.end > p.start && ` – ${time(p.end)}`}
                  </p>
                </div>
                <p className="text-sm font-semibold tabular-nums" title="Highest score in this period">
                  {p.peak}
                  <span className="text-xs font-normal text-muted">/{scores.max}</span>
                </p>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

/** Smooth path that never overshoots the data points. */
function smoothPath(pts: [number, number][]) {
  return pts
    .map(([x, y], i) => {
      const prev = pts[i - 1];
      if (!prev) return `M${x},${y}`;
      const mid = (prev[0] + x) / 2;
      return `C${mid},${prev[1]} ${mid},${y} ${x},${y}`;
    })
    .join("");
}

function ScoreChart({
  timeline,
  periods,
  max,
  trigger,
  focus,
}: {
  timeline: Point[];
  periods: Period[];
  max: number;
  trigger: number;
  focus: number | null;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [hover, setHover] = useState<number | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = (w: number) => w > 0 && setWidth(Math.max(220, Math.round(w)));
    measure(el.getBoundingClientRect().width);
    const observer = new ResizeObserver(([entry]) => entry && measure(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const height = 240;
  const pad = { left: 30, right: 12, top: 10, bottom: 40 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const base = pad.top + innerH;
  const n = timeline.length;
  const step = n > 1 ? innerW / (n - 1) : innerW;
  const x = (i: number) => pad.left + (n > 1 ? i * step : innerW / 2);
  const y = (v: number) => base - (v / max) * innerH;

  const lines = [
    { key: "bull", color: "var(--success)", pts: timeline.map((p, i): [number, number] => [x(i), y(p.bullScore)]) },
    { key: "bear", color: "var(--danger)", pts: timeline.map((p, i): [number, number] => [x(i), y(p.bearScore)]) },
  ];
  const tickCount = Math.min(n, Math.max(2, Math.min(7, Math.floor(innerW / 90))));
  const xTicks = tickCount > 1 ? Array.from({ length: tickCount }, (_, i) => Math.round((i * (n - 1)) / (tickCount - 1))) : [0];

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    setHover(Math.min(n - 1, Math.max(0, Math.round((px - pad.left) / step))));
  };
  const point = hover === null ? undefined : timeline[hover];

  return (
    <div ref={ref} className="relative w-full min-w-0 select-none" style={{ height }}>
      <svg
        width={width}
        height={height}
        role="img"
        aria-label="Bullish and bearish scores through the session"
        className="absolute inset-0 block touch-pan-y"
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}
      >
        {[0, 5, 10].map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={pad.left + innerW} y1={y(t)} y2={y(t)} stroke="var(--border)" />
            <text x={pad.left - 10} y={y(t)} dy="0.32em" textAnchor="end" className="fill-muted text-[11px] tabular-nums">
              {t}
            </text>
          </g>
        ))}
        <line x1={pad.left} x2={pad.left + innerW} y1={y(trigger)} y2={y(trigger)} stroke="var(--muted)" strokeOpacity={0.7} strokeDasharray="4 5" />

        <rect x={pad.left} y={base + 8} width={innerW} height={5} rx={2.5} fill="var(--border)" />
        {periods.map((p) => {
          const left = Math.max(pad.left, x(p.start) - step / 2);
          const w = Math.max(4, Math.min(pad.left + innerW, x(p.end) + step / 2) - left);
          return (
            <g key={p.start} fill={STYLE[p.decision].color}>
              <rect x={left} y={pad.top} width={w} height={innerH} fillOpacity={focus === p.start ? 0.22 : 0.08} />
              <rect x={left} y={base + 8} width={w} height={5} rx={2.5} />
            </g>
          );
        })}

        {xTicks.map((i, k) => {
          const t = timeline[i];
          return t ? (
            <text
              key={i}
              x={x(i)}
              y={height - 6}
              textAnchor={tickCount > 1 && k === 0 ? "start" : tickCount > 1 && k === tickCount - 1 ? "end" : "middle"}
              className="fill-muted text-[11px] tabular-nums"
            >
              {formatClock(t.time)}
            </text>
          ) : null;
        })}

        {lines.map((l) => (
          <g key={l.key}>
            <path d={smoothPath(l.pts)} fill="none" stroke={l.color} strokeWidth={2} strokeLinecap="round" />
            {n === 1 && l.pts[0] && <circle cx={l.pts[0][0]} cy={l.pts[0][1]} r={4} fill={l.color} />}
          </g>
        ))}

        {point && hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={base} stroke="var(--muted)" strokeOpacity={0.5} />
            <circle cx={x(hover)} cy={y(point.bullScore)} r={4} fill="var(--success)" stroke="var(--surface)" strokeWidth={2} />
            <circle cx={x(hover)} cy={y(point.bearScore)} r={4} fill="var(--danger)" stroke="var(--surface)" strokeWidth={2} />
          </g>
        )}
      </svg>

      {point && hover !== null && (
        <div
          className="pointer-events-none absolute top-2 z-10 w-36 space-y-1 rounded-lg border border-border bg-surface/95 px-3 py-2 text-xs tabular-nums shadow-lg backdrop-blur"
          style={x(hover) > width / 2 ? { right: Math.min(width - 144, width - x(hover) + 10) } : { left: Math.min(width - 144, x(hover) + 10) }}
        >
          <p className="flex justify-between">
            <span className="text-muted">{formatClock(point.time)}</span>
            <span className={`font-semibold ${STYLE[point.decision].text}`}>{STYLE[point.decision].label}</span>
          </p>
          <p className="flex justify-between">
            <span className="text-success">Bullish</span>
            <span className="font-medium">{point.bullScore}</span>
          </p>
          <p className="flex justify-between">
            <span className="text-danger">Bearish</span>
            <span className="font-medium">{point.bearScore}</span>
          </p>
        </div>
      )}
    </div>
  );
}
