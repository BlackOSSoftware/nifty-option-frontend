"use client";

import {
  Activity,
  ArrowLeftRight,
  AudioWaveform,
  Calculator,
  CalendarDays,
  ChartColumn,
  ChartSpline,
  Crosshair,
  Gauge,
  IndianRupee,
  Layers,
  MoveHorizontal,
  TrendingDown,
  TrendingUp,
  Triangle,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { formatCompact, formatNumber, formatShortDate, formatSigned, formatSignedCompact, toneClass } from "@/lib/format";
import { getGreeks, type GreekStrike, type GreeksData, type OptionSide } from "@/lib/market";
import { Brief, Footnote, Heading, MoveArrow, Panel } from "./analysis-kit";
import { CHART_COLORS, LineChart, Sparkline } from "./charts";
import { SectionPage, Segmented } from "./market-ui";
import { AnimatedNumber, delay, FlashValue } from "./motion";
import { useMarketData } from "./use-market-data";

type Metric = "premium" | "delta" | "gamma" | "oi" | "volume";

const METRICS: { id: Metric; label: string; icon: LucideIcon; format: (v: number) => string }[] = [
  { id: "premium", label: "Premium", icon: IndianRupee, format: (v) => `₹${v.toFixed(1)}` },
  { id: "delta", label: "Delta", icon: Triangle, format: (v) => v.toFixed(3) },
  { id: "gamma", label: "Gamma", icon: Zap, format: (v) => v.toFixed(5) },
  { id: "oi", label: "OI", icon: Layers, format: formatCompact },
  { id: "volume", label: "Volume", icon: ChartColumn, format: formatCompact },
];

const MONEYNESS_COLOR = { ITM: CHART_COLORS.primary, ATM: CHART_COLORS.amber, OTM: CHART_COLORS.sky };
const MONEYNESS_NAME = { ITM: "In the money", ATM: "At the money", OTM: "Out of the money" };
const SIDES = [
  { id: "ce", label: "Calls" },
  { id: "pe", label: "Puts" },
] as const;
const MOVES = [-200, -100, -50, 50, 100, 200];

const rupees = (v: number) => `₹${formatNumber(v)}`;
const threeDp = (v: number) => v.toFixed(3);
const onePct = (v: number) => `${v.toFixed(1)}%`;
const per100 = (delta: number) => Math.round(Math.abs(delta) * 100);
const atmOf = (data: GreeksData, side: OptionSide) => data.strikes.find((s) => s.side === side && s.moneyness === "ATM");

function briefLines(data: GreeksData): string[] {
  const call = atmOf(data, "ce");
  const put = atmOf(data, "pe");
  const lines: string[] = [];
  if (call) {
    lines.push(`The ${call.strike} call has a delta of ${call.delta.toFixed(2)}, so a 100-point rise in NIFTY adds roughly ₹${per100(call.delta)} to its premium.`);
  }
  if (put) {
    lines.push(`The ${put.strike} put has a delta of ${put.delta.toFixed(2)}, so a 100-point fall in NIFTY adds roughly ₹${per100(put.delta)} to its premium.`);
  }
  if (call && put) {
    const straddle = call.premium + put.premium;
    const before = straddle - call.premiumChange - put.premiumChange;
    if (before > 0 && straddle > 0) {
      const diff = straddle - before;
      const change = diff === 0 ? "unchanged since the open" : `${rupees(Math.abs(diff))} ${diff > 0 ? "higher" : "lower"} than at the open`;
      lines.push(`Buying both ATM options costs ${rupees(straddle)}, ${change}. That is about ${((straddle / data.spot) * 100).toFixed(2)}% of NIFTY.`);
    }
    const [a, b] = [call.series[0], call.series.at(-1)];
    if (a && b && call.series.length > 1 && Math.abs(b.delta - a.delta) >= 0.01) {
      lines.push(`Over this window the ${call.strike} call's delta ${b.delta > a.delta ? "climbed" : "slipped"} from ${a.delta.toFixed(2)} to ${b.delta.toFixed(2)}.`);
    }
  }
  const top = data.strikes.reduce<GreekStrike | null>((best, s) => (s.gamma > (best?.gamma ?? 0) ? s : best), null);
  if (top) {
    lines.push(`Gamma is highest on the ${top.strike} ${top.side === "ce" ? "call" : "put"}: a 100-point move shifts its delta by about ${(top.gamma * 100).toFixed(2)}.`);
  }
  return lines;
}

function IconBox({ icon: Icon, className = "bg-primary/12 text-primary", small = false }: { icon: LucideIcon; className?: string; small?: boolean }) {
  return (
    <span className={`grid shrink-0 place-items-center ${small ? "size-7 rounded-lg" : "size-10 rounded-xl"} ${className}`}>
      <Icon className={small ? "size-3.5" : "size-5"} aria-hidden />
    </span>
  );
}

export function GreeksSection() {
  const state = useMarketData(getGreeks);
  return (
    <SectionPage
      section="Option sensitivity"
      title="Option Greeks"
      description="Delta and gamma for the at-the-money strike and one strike either side, for calls and puts."
      state={state}
    >
      {(data) => <GreeksBody data={data} />}
    </SectionPage>
  );
}

function Tile({ icon, tone, label, value, sub, subTone = "text-muted", wait }: { icon: LucideIcon; tone: string; label: string; value: ReactNode; sub?: ReactNode; subTone?: string; wait: number }) {
  return (
    <div style={delay(wait)} className="rise-in flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-primary/40 sm:flex-row sm:items-center sm:gap-3.5">
      <IconBox icon={icon} className={tone} />
      <div className="min-w-0 tabular-nums">
        <p className="text-xs text-muted">{label}</p>
        <p className="text-xl font-semibold tracking-tight">{value}</p>
        {sub && <p className={`text-xs ${subTone}`}>{sub}</p>}
      </div>
    </div>
  );
}

function GreeksBody({ data }: { data: GreeksData }) {
  const call = atmOf(data, "ce");
  const put = atmOf(data, "pe");
  const straddleChange = (call?.premiumChange ?? 0) + (put?.premiumChange ?? 0);
  const [side, setSide] = useState<OptionSide>("ce");
  const ladder = [...new Set(data.strikes.map((s) => s.strike))].sort((a, b) => a - b);
  const iv = call && put ? (call.iv + put.iv) / 2 : null;

  return (
    <div className="space-y-6 pt-1">
      <Panel className="rounded-2xl!">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className="flex flex-col justify-between gap-6 bg-gradient-to-br from-primary/12 via-transparent to-transparent p-5 sm:p-6">
            <div>
              <p className="flex items-center gap-2 text-sm font-medium text-muted">
                <Activity className="size-4 text-primary" aria-hidden />
                NIFTY spot
              </p>
              <p className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">
                <AnimatedNumber value={data.spot} from={data.spot * 0.995} format={formatNumber} duration={1400} />
              </p>
              <div className="mt-4 flex flex-wrap gap-2 text-xs tabular-nums">
                <Chip icon={Crosshair} label="ATM" value={String(data.atm)} />
                <Chip icon={CalendarDays} label="Expiry" value={formatShortDate(data.expiry)} />
              </div>
            </div>
            <Brief key={data.window} title="Greeks brief" lines={briefLines(data)} className="border-t border-border pt-4" />
          </div>
          {call && put && <Estimator call={call} put={put} />}
        </div>
      </Panel>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Tile wait={80} icon={TrendingUp} tone="bg-danger/12 text-danger" label="ATM call delta" value={call ? <AnimatedNumber value={call.delta} format={threeDp} /> : "—"} sub={call && `≈ ₹${per100(call.delta)} per 100 pts`} />
        <Tile wait={130} icon={TrendingDown} tone="bg-success/12 text-success" label="ATM put delta" value={put ? <AnimatedNumber value={put.delta} format={threeDp} /> : "—"} sub={put && `≈ ₹${per100(put.delta)} per 100 pts`} />
        <Tile
          wait={180}
          icon={ArrowLeftRight}
          tone="bg-primary/12 text-primary"
          label="ATM straddle"
          value={call && put ? <AnimatedNumber value={call.premium + put.premium} format={rupees} /> : "—"}
          sub={`${formatSigned(straddleChange)} today`}
          subTone={toneClass(straddleChange)}
        />
        <Tile wait={230} icon={AudioWaveform} tone="bg-sky-500/12 text-sky-500 light:text-sky-600" label="ATM implied volatility" value={iv !== null ? <AnimatedNumber value={iv} format={onePct} /> : "—"} sub="Average of call and put" />
      </div>

      <Panel wait={250} className="rounded-2xl!">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 xl:hidden">
          <h2 className="text-[15px] font-semibold">Strikes around ATM</h2>
          <Segmented label="Option side for strikes" value={side} onChange={setSide} options={SIDES} />
        </div>
        <div className="hidden grid-cols-[minmax(0,1fr)_6.5rem_minmax(0,1fr)] border-b border-border xl:grid">
          <div className="flex items-center gap-2.5 bg-gradient-to-r from-danger/10 to-transparent px-5 py-3.5">
            <IconBox small icon={TrendingUp} className="bg-danger/12 text-danger" />
            <h2 className="text-base font-semibold">Calls (CE)</h2>
          </div>
          <p className="grid place-items-center bg-surface-2/60 text-xs font-medium text-muted">Strike</p>
          <div className="flex flex-row-reverse items-center gap-2.5 bg-gradient-to-l from-success/10 to-transparent px-5 py-3.5">
            <IconBox small icon={TrendingDown} className="bg-success/12 text-success" />
            <h2 className="text-base font-semibold">Puts (PE)</h2>
          </div>
        </div>
        <div className="divide-y divide-border">
          {ladder.map((k, i) => {
            const atm = k === data.atm;
            const wait = 300 + i * 90;
            return (
              <div key={k} style={delay(wait)} className={`rise-in grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_6.5rem_minmax(0,1fr)] ${atm ? "bg-primary/[0.05]" : ""}`}>
                {(["ce", "pe"] as const).map((s) => {
                  const g = data.strikes.find((x) => x.strike === k && x.side === s);
                  return (
                    <div key={s} className={`${side === s ? "" : "hidden"} min-w-0 transition-colors hover:bg-surface-2/30 xl:block ${s === "pe" ? "xl:order-3" : ""}`}>
                      {g && <StrikeSide g={g} wait={wait + 150} />}
                    </div>
                  );
                })}
                <div className={`hidden flex-col items-center justify-center gap-1.5 border-x border-border xl:flex ${atm ? "bg-primary/12 text-primary" : "bg-surface-2/50"}`}>
                  {atm && <Crosshair className="size-4" aria-hidden />}
                  <p className="text-lg font-semibold tabular-nums">{k}</p>
                  {atm && <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold tracking-wider text-primary-foreground">ATM</span>}
                </div>
              </div>
            );
          })}
        </div>
      </Panel>

      <TrendChart data={data} />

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

      <Footnote>
        The ATM straddle is the combined premium of the ATM call and put.
        {data.source === "live" &&
          " Upstox provides only current Greeks, so this history is calculated from actual option premiums with Black–Scholes, calibrated to Upstox's values."}
      </Footnote>
    </div>
  );
}

const GUIDE: { icon: LucideIcon; tone: string; title: string; text: string }[] = [
  { icon: Triangle, tone: "bg-primary/12 text-primary", title: "Delta", text: "How much the premium moves for each NIFTY point. Positive for calls, negative for puts." },
  { icon: Zap, tone: "bg-amber-500/12 text-amber-500 light:text-amber-600", title: "Gamma", text: "How fast delta itself changes. Higher gamma makes the premium react more sharply." },
  { icon: Gauge, tone: "bg-sky-500/12 text-sky-500 light:text-sky-600", title: "Implied volatility", text: "The movement the market expects. Higher IV makes options more expensive." },
];

function Chip({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/70 px-3 py-1.5">
      <Icon className="size-3.5 text-primary" aria-hidden />
      <span className="text-muted">{label}</span>
      <span className="font-semibold">{value}</span>
    </span>
  );
}

/** Delta-gamma approximation of an instant move, ignoring time decay and IV changes. */
function estimate(g: GreekStrike, move: number) {
  const raw = g.delta * move + 0.5 * g.gamma * move * move;
  const next = Math.max(0, g.premium + raw);
  return { next, diff: next - g.premium };
}

function Estimator({ call, put }: { call: GreekStrike; put: GreekStrike }) {
  const [move, setMove] = useState(100);
  return (
    <div className="border-t border-border bg-surface-2/30 p-5 sm:p-6 lg:border-l lg:border-t-0">
      <div className="flex items-center gap-3">
        <IconBox icon={Calculator} small />
        <Heading title="If NIFTY moves…" subtitle="Estimated premium from delta and gamma" />
      </div>
      <div role="radiogroup" aria-label="NIFTY move in points" className="mt-4 grid grid-cols-3 gap-1 rounded-xl sm:grid-cols-6 border border-border bg-surface p-1">
        {MOVES.map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={move === m}
            onClick={() => setMove(m)}
            className={`h-8 rounded-lg text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
              move === m ? "bg-primary text-primary-foreground" : "text-muted hover:bg-surface-2 hover:text-foreground"
            }`}
          >
            {m > 0 ? `+${m}` : `−${-m}`}
          </button>
        ))}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {[call, put].map((g) => {
          const { next, diff } = estimate(g, move);
          const pct = g.premium > 0 ? (diff / g.premium) * 100 : 0;
          return (
            <div key={g.side} className="rounded-xl border border-border bg-surface p-4 tabular-nums">
              <p className="flex flex-wrap items-center justify-between gap-x-2 text-xs text-muted">
                <span className="font-semibold text-foreground">
                  {g.strike} {g.side.toUpperCase()}
                </span>
                Now {rupees(g.premium)}
              </p>
              <p className="mt-2 text-2xl font-semibold tracking-tight">
                <AnimatedNumber value={next} from={g.premium} format={rupees} duration={600} />
              </p>
              <p className={`mt-1 flex items-center gap-1 text-xs font-medium ${toneClass(diff)}`}>
                <MoveArrow value={diff} className="size-3.5" />
                {formatSigned(diff)} ({formatSigned(pct, "%")})
              </p>
              <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden>
                <span
                  className={`block h-full rounded-full transition-[width] duration-500 ${diff >= 0 ? "bg-success" : "bg-danger"}`}
                  style={{ width: `${Math.min(100, Math.abs(pct))}%` }}
                />
              </span>
            </div>
          );
        })}
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted">
        <MoveHorizontal className="size-3.5 shrink-0" aria-hidden />
        Instant move only. Time decay and IV changes are not included.
      </p>
    </div>
  );
}

function DeltaRing({ delta, color, wait }: { delta: number; color: string; wait: number }) {
  return (
    <div className="relative size-[5.5rem] shrink-0">
      <svg viewBox="0 0 80 80" className="size-full -rotate-90" aria-hidden>
        <circle cx="40" cy="40" r="34" fill="none" stroke="var(--surface-2)" strokeWidth="7" />
        <circle
          cx="40"
          cy="40"
          r="34"
          fill="none"
          stroke={color}
          strokeWidth="7"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray="100"
          strokeDashoffset={100 - Math.min(100, Math.abs(delta) * 100)}
          className="ring-in transition-[stroke-dashoffset] duration-700"
          style={delay(wait)}
        />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span className="text-sm font-semibold tabular-nums">{delta.toFixed(3)}</span>
        <span className="text-[10px] text-muted">Delta</span>
      </div>
    </div>
  );
}

function StrikeSide({ g, wait }: { g: GreekStrike; wait: number }) {
  const put = g.side === "pe";
  const color = put ? CHART_COLORS.pe : CHART_COLORS.ce;
  const atm = g.moneyness === "ATM";
  const flip = put ? "xl:flex-row-reverse" : "";
  return (
    <div className="p-5 tabular-nums">
      <div className={`flex items-center gap-4 ${flip}`}>
        <DeltaRing delta={g.delta} color={color} wait={wait} />
        <div className={`min-w-0 flex-1 ${put ? "xl:text-right" : ""}`}>
          <p className={`flex flex-wrap items-center gap-2 ${flip}`}>
            <span className="font-semibold xl:hidden">
              {g.strike} <span className="text-xs text-muted">{g.side.toUpperCase()}</span>
            </span>
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${atm ? "bg-primary text-primary-foreground" : "bg-surface-2 text-muted"}`}>
              {g.moneyness} · {MONEYNESS_NAME[g.moneyness]}
            </span>
          </p>
          <p className={`mt-2 flex flex-wrap items-baseline gap-x-3 ${flip}`}>
            <span className="text-2xl font-semibold tracking-tight">
              <FlashValue value={g.premium} format={rupees} />
            </span>
            <span className={`inline-flex items-center gap-1 text-xs font-medium ${toneClass(g.premiumChange)}`}>
              <MoveArrow value={g.premiumChange} className="size-3.5" />
              {formatSigned(g.premiumChange)} today
            </span>
          </p>
          <div className="reveal-x mt-2" style={delay(wait)}>
            <Sparkline values={g.series.map((p) => p.premium)} color={color} height={30} />
          </div>
        </div>
      </div>

      <dl className={`mt-4 grid grid-cols-3 gap-x-3 gap-y-3 rounded-xl bg-surface-2/50 p-3 text-xs sm:grid-cols-5 xl:grid-cols-[repeat(5,auto)] xl:justify-between ${put ? "xl:text-right" : ""}`}>
        <Stat icon={Zap} label="Gamma" value={g.gamma.toFixed(5)} flip={flip} />
        <Stat icon={Gauge} label="IV" value={`${g.iv.toFixed(1)}%`} flip={flip} />
        <Stat icon={Layers} label="OI" value={formatCompact(g.oi)} flip={flip} />
        <Stat icon={Activity} label="OI chg" value={formatSignedCompact(g.oiChange)} tone={toneClass(g.oiChange)} flip={flip} />
        <Stat icon={ChartColumn} label="Volume" value={formatCompact(g.volume)} flip={flip} />
      </dl>
    </div>
  );
}

function Stat({ icon: Icon, label, value, tone = "", flip }: { icon: LucideIcon; label: string; value: string; tone?: string; flip: string }) {
  return (
    <div className="min-w-0">
      <dt className={`flex items-center gap-1 whitespace-nowrap text-muted ${flip}`}>
        <Icon className="size-3.5 shrink-0 text-primary/80" aria-hidden />
        {label}
      </dt>
      <dd className={`mt-1 text-[13px] font-semibold ${tone}`}>{value}</dd>
    </div>
  );
}

function TrendChart({ data }: { data: GreeksData }) {
  const [side, setSide] = useState<OptionSide>("ce");
  const [metric, setMetric] = useState<Metric>("delta");
  const active = METRICS.find((m) => m.id === metric) ?? METRICS[1]!;
  const strikes = data.strikes.filter((s) => s.side === side);
  const times = strikes[0]?.series.map((p) => p.time) ?? [];

  return (
    <Panel wait={350} className="rounded-2xl! p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <IconBox icon={ChartSpline} />
          <Heading title={`${active.label} over time`} subtitle="ITM, ATM and OTM strikes, every 5 minutes" />
        </div>
        <Segmented label="Option side" value={side} onChange={setSide} options={SIDES} />
      </div>
      <div role="radiogroup" aria-label="Metric" className="mt-5 flex gap-1 overflow-x-auto border-b border-border [scrollbar-width:none]">
        {METRICS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={metric === id}
            onClick={() => setMetric(id)}
            className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/60 ${
              metric === id ? "border-primary text-primary" : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </button>
        ))}
      </div>
      <div className="my-4 flex flex-wrap gap-x-6 gap-y-2 text-xs tabular-nums">
        {strikes.map((g) => {
          const last = g.series.at(-1);
          return (
            <span key={g.strike} className="flex items-center gap-2">
              <span className="size-2.5 rounded-full" style={{ background: MONEYNESS_COLOR[g.moneyness] }} aria-hidden />
              <span className="text-muted">
                {g.strike} {g.moneyness}
              </span>
              {last && <span className="font-semibold">{active.format(last[metric])}</span>}
            </span>
          );
        })}
      </div>
      <LineChart
        key={`${side}-${metric}-${data.window}`}
        animated
        height={290}
        label={`${active.label} over time for ${side === "ce" ? "call" : "put"} strikes`}
        times={times}
        formatLeft={active.format}
        series={strikes.map((g) => ({
          label: `${g.strike} ${g.moneyness}`,
          color: MONEYNESS_COLOR[g.moneyness],
          values: g.series.map((p) => p[metric]),
        }))}
      />
    </Panel>
  );
}
