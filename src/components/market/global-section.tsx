"use client";

import {
  Activity,
  ChartSpline,
  CircleMinus,
  Clock,
  Cpu,
  DollarSign,
  Fuel,
  Globe,
  Landmark,
  ThumbsDown,
  ThumbsUp,
  TriangleAlert,
  Waves,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { formatClock, formatNumber, formatSigned, toneClass } from "@/lib/format";
import { getGlobal, type GlobalData, type GlobalIndicator } from "@/lib/market";
import { Brief, Footnote, Heading, MoveArrow, Panel } from "./analysis-kit";
import { CHART_COLORS, LineChart } from "./charts";
import { GlobalBanner } from "./global-banner";
import { SectionPage } from "./market-ui";
import { AnimatedNumber, delay, FlashValue } from "./motion";
import { useMarketData } from "./use-market-data";

type Effect = GlobalIndicator["effect"];

const LINE_COLORS = [CHART_COLORS.primary, CHART_COLORS.sky, CHART_COLORS.amber, "#ec4899", "#14b8a6"];
const colorAt = (i: number) => LINE_COLORS[i % LINE_COLORS.length]!;
const tint = (color: string, amount: number) => `color-mix(in srgb, ${color} ${amount}%, transparent)`;

const ICONS: Record<string, LucideIcon> = { DJI: Landmark, IXIC: Cpu, VIX: Activity, CRUDE: Fuel, DXY: DollarSign };

const SENTIMENT = {
  positive: { label: "Positive", className: "text-emerald-400", dir: 1 },
  negative: { label: "Negative", className: "text-rose-400", dir: -1 },
  mixed: { label: "Mixed", className: "text-white", dir: 0 },
};

const EFFECT: Record<Effect, { label: string; className: string; bar: string; color: string; icon: LucideIcon }> = {
  supportive: { label: "Supportive", className: "bg-success/12 text-success", bar: "bg-success", color: "var(--success)", icon: ThumbsUp },
  negative: { label: "Negative", className: "bg-danger/12 text-danger", bar: "bg-danger", color: "var(--danger)", icon: ThumbsDown },
  neutral: { label: "Neutral", className: "bg-surface-2 text-muted", bar: "bg-muted", color: "var(--muted)", icon: CircleMinus },
};
const EFFECTS: Effect[] = ["supportive", "neutral", "negative"];

const GUIDE: { icon: LucideIcon; tone: string; title: string; text: string }[] = [
  { icon: Landmark, tone: "bg-primary/12 text-primary", title: "US indices", text: "Rising Dow and Nasdaq futures usually support NIFTY." },
  { icon: Waves, tone: "bg-amber-500/12 text-amber-500 light:text-amber-600", title: "VIX, crude and dollar", text: "When these rise, they usually weigh on NIFTY." },
  { icon: CircleMinus, tone: "bg-sky-500/12 text-sky-500 light:text-sky-600", title: "Flat moves", text: "Moves under 0.1% since India's open count as neutral." },
];

const score = (v: number) => {
  const n = Math.round(v);
  return n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0";
};
const names = (list: GlobalIndicator[]) => new Intl.ListFormat("en", { type: "conjunction" }).format(list.map((i) => i.name));

function briefLines(data: GlobalData): string[] {
  const lines = [data.impact];
  const good = data.indicators.filter((i) => i.effect === "supportive");
  const bad = data.indicators.filter((i) => i.effect === "negative");
  if (good.length) lines.push(`Supporting NIFTY since India's open: ${names(good)}.`);
  if (bad.length) lines.push(`Weighing on NIFTY since India's open: ${names(bad)}.`);
  const biggest = [...data.indicators].sort((a, b) => Math.abs(b.indiaOpen.changePct) - Math.abs(a.indiaOpen.changePct))[0];
  if (biggest && biggest.indiaOpen.changePct !== 0) {
    const v = biggest.indiaOpen.changePct;
    lines.push(`The largest move since ${formatClock(data.indiaOpenTime)} came from ${biggest.name}, ${v > 0 ? "up" : "down"} ${Math.abs(v).toFixed(2)}%.`);
  }
  const recent = data.indicators.filter((i) => (i.trend === "up" ? 1 : i.trend === "down" ? -1 : 0) * i.bias > 0).length;
  if (data.indicators.length) lines.push(`Over the last 30 minutes, ${recent} of ${data.indicators.length} indicators moved in NIFTY's favour.`);
  return lines;
}

function IconBox({ icon: Icon, className = "bg-primary/12 text-primary", small = false }: { icon: LucideIcon; className?: string; small?: boolean }) {
  return (
    <span className={`grid shrink-0 place-items-center ${small ? "size-7 rounded-lg" : "size-10 rounded-xl"} ${className}`}>
      <Icon className={small ? "size-3.5" : "size-5"} aria-hidden />
    </span>
  );
}

export function GlobalSection() {
  const state = useMarketData(getGlobal);
  return (
    <SectionPage
      section="Global cues"
      title="Global market indicators"
      description="US indices, volatility, crude and the dollar, measured from India's market open, and what they mean for NIFTY."
      state={state}
    >
      {(data) => <GlobalBody data={data} />}
    </SectionPage>
  );
}

function ScoreMeter({ value, max }: { value: number; max: number }) {
  const steps = Array.from({ length: max * 2 + 1 }, (_, i) => i - max);
  return (
    <div role="img" aria-label={`Score ${score(value)} on a scale from −${max} to +${max}`}>
      <div className="flex gap-1">
        {steps.map((s, i) => {
          const on = s === value;
          const filled = (value > 0 && s > 0 && s <= value) || (value < 0 && s < 0 && s >= value);
          const color = s > 0 ? "bg-emerald-400" : s < 0 ? "bg-rose-400" : "bg-slate-300";
          return (
            <span
              key={s}
              style={delay(150 + i * 40)}
              className={`pop-in h-5 flex-1 rounded-md ${color} ${on ? "ring-2 ring-white ring-offset-2 ring-offset-[#0d0b24]" : filled ? "opacity-80" : "opacity-25"}`}
            />
          );
        })}
      </div>
      <div className="mt-2.5 flex justify-between text-[11px] text-white/60 tabular-nums">
        <span>−{max} Negative</span>
        <span>0</span>
        <span>+{max} Positive</span>
      </div>
    </div>
  );
}

function EffectRing({ data }: { data: GlobalData }) {
  const total = data.indicators.length || 1;
  const parts = EFFECTS.map((e) => ({ e, n: data.indicators.filter((i) => i.effect === e).length }));
  const gap = parts.filter((p) => p.n > 0).length > 1 ? 2 : 0;
  return (
    <div className="relative size-32 shrink-0">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="10" />
        {parts.map(({ e, n }, i) => {
          if (n === 0) return null;
          const start = (parts.slice(0, i).reduce((s, p) => s + p.n, 0) / total) * 100;
          const len = (n / total) * 100 - gap;
          return (
            <circle
              key={e}
              cx="50"
              cy="50"
              r="42"
              fill="none"
              stroke={EFFECT[e].color}
              strokeOpacity={e === "neutral" ? 0.5 : 0.9}
              strokeWidth="10"
              pathLength={100}
              strokeDasharray={`${len} ${100 - len}`}
              strokeDashoffset={-start}
              className="pop-in origin-center"
              style={delay(200 + i * 120)}
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span className="text-3xl font-bold leading-none">
          <AnimatedNumber value={data.score} format={score} />
        </span>
        <span className="mt-1 text-[11px] text-white/60">of ±{data.indicators.length}</span>
      </div>
    </div>
  );
}

function GlobalBody({ data }: { data: GlobalData }) {
  const sentiment = SENTIMENT[data.sentiment];
  const unavailable = data.unavailable ?? [];
  const providers = [...new Set(data.indicators.map((ind) => ind.provider).filter(Boolean))];
  const maxMove = Math.max(0.2, ...data.indicators.map((i) => Math.abs(i.indiaOpen.changePct)));
  const open = formatClock(data.indiaOpenTime);
  const items = data.indicators.map((ind, i) => ({ ind, color: colorAt(i) }));
  const groups = [
    { title: "US equities", icon: Landmark, list: items.filter((x) => x.ind.bias === 1) },
    { title: "Volatility, crude and dollar", icon: Waves, list: items.filter((x) => x.ind.bias === -1) },
  ].filter((g) => g.list.length > 0);

  return (
    <div className="space-y-6 pt-1">
      <GlobalBanner indicators={data.indicators}>
        <div className="flex h-full flex-col justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm font-medium text-white/80">
                <Globe className="size-4 text-violet-300" aria-hidden />
                Global sentiment
              </p>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-white/70 tabular-nums">
                <Clock className="size-3.5 text-violet-300" aria-hidden />
                {open} – {formatClock(data.asOfTime)} IST
              </span>
            </div>
            <div className="mt-5 flex items-center gap-6">
              {data.indicators.length > 0 && <EffectRing data={data} />}
              <div>
                <p className={`flex items-center gap-2 text-3xl font-bold tracking-tight sm:text-4xl ${sentiment.className}`}>
                  {sentiment.dir !== 0 && <MoveArrow value={sentiment.dir} className="size-7" />}
                  {sentiment.label}
                </p>
                <p className="mt-1.5 text-xs text-white/60">Score since India&apos;s open</p>
              </div>
            </div>
          </div>
          {data.indicators.length > 0 && <ScoreMeter value={data.score} max={data.indicators.length} />}
        </div>
      </GlobalBanner>

      <Panel wait={100} className="grid grid-cols-1 items-center gap-5 rounded-2xl! p-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-8">
        <Brief key={data.window} title="Global brief" lines={briefLines(data)} />
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {EFFECTS.map((e, i) => (
            <div key={e} style={delay(200 + i * 80)} className="rise-in flex flex-col gap-2 rounded-xl border border-border bg-surface-2/30 p-3 sm:flex-row sm:items-center sm:gap-3">
              <IconBox small icon={EFFECT[e].icon} className={EFFECT[e].className} />
              <div>
                <p className="text-lg font-semibold leading-none tabular-nums">{data.indicators.filter((x) => x.effect === e).length}</p>
                <p className="mt-1 text-xs text-muted">{EFFECT[e].label}</p>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      {unavailable.length > 0 && (
        <p className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-500 light:text-amber-700">
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          No data available right now for: {unavailable.join(", ")}.
        </p>
      )}

      {groups.map((g, gi) => (
        <section key={g.title} aria-label={g.title}>
          <div className="mb-3 flex items-center gap-2.5">
            <IconBox small icon={g.icon} />
            <h2 className="text-base font-semibold">{g.title}</h2>
            <span className="h-px flex-1 bg-border" aria-hidden />
          </div>
          <div className={`grid gap-4 ${g.list.length === 2 ? "md:grid-cols-2" : g.list.length > 2 ? "md:grid-cols-2 xl:grid-cols-3" : ""}`}>
            {g.list.map(({ ind, color }, i) => (
              <IndicatorCard key={ind.symbol} ind={ind} color={color} maxMove={maxMove} open={open} wait={200 + gi * 100 + i * 70} />
            ))}
          </div>
        </section>
      ))}

      {items.length > 0 && <MoveChart data={data} items={items} />}

      <div className="grid gap-4 md:grid-cols-3">
        {GUIDE.map((g, i) => (
          <div key={g.title} style={delay(400 + i * 60)} className="rise-in flex gap-3.5 rounded-2xl border border-border bg-surface p-4">
            <IconBox icon={g.icon} className={g.tone} />
            <div>
              <h3 className="text-sm font-semibold">{g.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{g.text}</p>
            </div>
          </div>
        ))}
      </div>

      {providers.length > 0 && (
        <Footnote>US futures are shown because US cash markets are closed during Indian hours. Data: {providers.join(", ")}.</Footnote>
      )}
    </div>
  );
}

function Area({ values, color, id }: { values: number[]; color: string; id: string }) {
  if (values.length < 2) return <div className="h-16" />;
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const line = values.map((v, i) => `${((i / (values.length - 1)) * 100).toFixed(2)},${(4 + (1 - (v - min) / span) * 32).toFixed(2)}`).join(" ");
  return (
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="block h-16 w-full" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.25} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <polygon points={`0,40 ${line} 100,40`} fill={`url(#${id})`} />
      <polyline points={line} fill="none" stroke={color} strokeWidth={1.75} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

function IndicatorCard({ ind, color, maxMove, open, wait }: { ind: GlobalIndicator; color: string; maxMove: number; open: string; wait: number }) {
  const effect = EFFECT[ind.effect];
  const Icon = ICONS[ind.symbol] ?? Globe;
  const EffectIcon = effect.icon;
  const dir = ind.trend === "up" ? 1 : ind.trend === "down" ? -1 : 0;
  const move = ind.indiaOpen.changePct;

  return (
    <div
      style={{ ...delay(wait), backgroundImage: `linear-gradient(to bottom, ${tint(color, 7)}, transparent 45%)` }}
      className="rise-in flex min-w-0 flex-col rounded-2xl border border-border bg-surface tabular-nums transition-[translate,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/30"
    >
      <div className="p-5 pb-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl" style={{ background: tint(color, 14), color }}>
            <Icon className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-semibold" title={ind.name}>{ind.name}</h3>
            <p className="truncate text-xs text-muted">{ind.provider ? `${ind.symbol} · ${ind.provider}` : ind.symbol}</p>
          </div>
          <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ${effect.className}`} title="Effect on NIFTY">
            <EffectIcon className="size-3" aria-hidden />
            {effect.label}
          </span>
        </div>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-2xl font-semibold tracking-tight">
              <FlashValue value={ind.value} format={formatNumber} />
            </p>
            <p className={`text-xs ${toneClass(ind.change)}`}>
              {formatSigned(ind.change)} ({formatSigned(ind.changePct, "%")}) <span className="text-muted">vs prev close</span>
            </p>
          </div>
          <p className="flex items-center gap-1 text-xs text-muted">
            <span className={toneClass(dir * ind.bias)}>
              <MoveArrow value={dir} className="size-3.5" />
            </span>
            30 min {ind.trend}
          </p>
        </div>
      </div>
      <div className="reveal-x mt-auto" style={delay(wait + 150)}>
        <Area values={ind.series.map((p) => p.value)} color={color} id={`area-${ind.symbol}`} />
      </div>
      <div className="border-t border-border/70 px-5 py-4">
        <div className="mb-2 flex justify-between text-xs">
          <span className="text-muted">Since {open}</span>
          <span className={`font-semibold ${toneClass(ind.indiaOpen.change)}`}>{formatSigned(move, "%")}</span>
        </div>
        <div className="relative h-1.5 rounded-full bg-surface-2" aria-hidden>
          <span className="absolute -top-1 left-1/2 h-3.5 w-px bg-muted/60" />
          <span
            className={`grow-x absolute inset-y-0 rounded-full ${effect.bar} ${move < 0 ? "right-1/2 origin-right" : "left-1/2"}`}
            style={{ ...delay(wait + 200), width: `${(Math.abs(move) / maxMove) * 50}%` }}
          />
        </div>
      </div>
    </div>
  );
}

function MoveChart({ data, items }: { data: GlobalData; items: { ind: GlobalIndicator; color: string }[] }) {
  const [hidden, setHidden] = useState<string[]>([]);
  const shown = items.filter(({ ind }) => !hidden.includes(ind.symbol));
  const times = data.indicators[0]?.series.map((p) => p.time) ?? [];
  const toggle = (symbol: string) =>
    setHidden((h) => (h.includes(symbol) ? h.filter((s) => s !== symbol) : shown.length > 1 ? [...h, symbol] : h));

  return (
    <Panel wait={350} className="rounded-2xl! p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <IconBox icon={ChartSpline} />
        <Heading title="Move since India's open" subtitle={`Percentage change from ${formatClock(data.indiaOpenTime)} IST. Select an indicator to show or hide it.`} />
      </div>
      <div className="my-5 flex flex-wrap gap-2" role="group" aria-label="Indicators on chart">
        {items.map(({ ind, color }) => {
          const on = !hidden.includes(ind.symbol);
          const Icon = ICONS[ind.symbol] ?? Globe;
          return (
            <button
              key={ind.symbol}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(ind.symbol)}
              style={on ? { borderColor: tint(color, 45), background: tint(color, 10) } : undefined}
              className={`flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium tabular-nums transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${on ? "" : "border-border text-muted opacity-60"}`}
            >
              <Icon className="size-3.5" style={on ? { color } : undefined} aria-hidden />
              {ind.name}
              <span className="text-muted">{formatSigned(ind.indiaOpen.changePct, "%")}</span>
            </button>
          );
        })}
      </div>
      <LineChart
        key={data.window}
        animated
        height={300}
        label="Percentage move of global indicators since India's market open"
        times={times}
        formatLeft={(v) => `${v.toFixed(2)}%`}
        series={shown.map(({ ind, color }) => {
          const base = ind.indiaOpen.value || 1;
          return {
            label: ind.name,
            color,
            values: ind.series.map((p) => ((p.value - base) / base) * 100),
            format: (v: number) => formatSigned(v, "%"),
          };
        })}
      />
    </Panel>
  );
}
