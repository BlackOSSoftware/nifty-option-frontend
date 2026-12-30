"use client";

import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, MessageSquareText } from "lucide-react";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { formatClock, formatCompact, formatNumber, formatShortDate, formatSigned, formatSignedCompact, toneClass } from "@/lib/format";
import { getOptionChain, type OptionActivity, type OptionChainData, type OptionMover } from "@/lib/market";
import { BarChart, CHART_COLORS, LineChart, Sparkline } from "./charts";
import { TypedText } from "./market-brief";
import { ActivityBadge, Legend, SectionPage, Segmented } from "./market-ui";
import { AnimatedNumber, delay, FlashValue, useTypewriter } from "./motion";
import { useMarketData } from "./use-market-data";

const clamp = (v: number) => Math.min(1, Math.max(0, v));

type Side = "CE" | "PE";
type StrikeRow = OptionChainData["strikes"][number];

const twoDp = (v: number) => v.toFixed(2);
const rupees = (v: number) => `₹${formatNumber(v)}`;
const pct = (from: number, to: number) => (from === 0 ? 0 : ((to - from) / from) * 100);

const SIDE = {
  CE: { name: "Call", bar: "bg-danger", top: "border-t-danger/70", color: CHART_COLORS.ce, text: "text-danger", soft: "bg-danger/12 text-danger" },
  PE: { name: "Put", bar: "bg-success", top: "border-t-success/70", color: CHART_COLORS.pe, text: "text-success", soft: "bg-success/12 text-success" },
};

const READING: Record<OptionActivity, string> = {
  writing: "which points to writing",
  buying: "which points to buying",
  short_covering: "which points to short covering",
  long_unwinding: "which points to long unwinding",
  neutral: "with no clear reading yet",
};

const GUIDE: { activity: OptionActivity; oi: string; premium: string; meaning: string }[] = [
  { activity: "writing", oi: "↑", premium: "↓", meaning: "Sellers opening positions" },
  { activity: "buying", oi: "↑", premium: "↑", meaning: "Buyers opening positions" },
  { activity: "short_covering", oi: "↓", premium: "↑", meaning: "Sellers closing positions" },
  { activity: "long_unwinding", oi: "↓", premium: "↓", meaning: "Buyers closing positions" },
];

function classify(oiChange: number, priceChange: number): OptionActivity {
  if (oiChange === 0 || priceChange === 0) return "neutral";
  if (oiChange > 0) return priceChange < 0 ? "writing" : "buying";
  return priceChange > 0 ? "short_covering" : "long_unwinding";
}

function stance(pcr: number) {
  if (pcr > 1.1) return { tone: "text-success", note: "Put writers dominate (supportive)" };
  if (pcr < 0.9) return { tone: "text-danger", note: "Call writers dominate (capping)" };
  return { tone: "", note: "Balanced positioning" };
}

function peak(rows: StrikeRow[], key: keyof StrikeRow) {
  return rows.reduce<StrikeRow | null>((best, row) => (row[key] > (best?.[key] ?? 0) ? row : best), null);
}

/** Same rule as the signal engine: resistance at or above ATM, support at or below it. */
function levels(data: OptionChainData) {
  return {
    resistance: peak(data.strikes.filter((s) => s.strike >= data.atm), "ceOi"),
    support: peak(data.strikes.filter((s) => s.strike <= data.atm), "peOi"),
  };
}

function briefLines(data: OptionChainData): string[] {
  const live = data.marketOpen;
  const { pcr } = data.totals;
  const ratio = pcr.toFixed(2);
  const span = data.window === "open" ? "since the previous close" : "in the last 90 minutes";
  const lines: string[] = [];

  if (pcr < 0.9) lines.push(`The put-call ratio ${live ? "is" : "was"} ${ratio}. Calls ${live ? "carry" : "carried"} more open interest than puts, which tends to cap rallies.`);
  else if (pcr > 1.1) lines.push(`The put-call ratio ${live ? "is" : "was"} ${ratio}. Puts ${live ? "carry" : "carried"} more open interest than calls, which tends to support the market.`);
  else lines.push(`The put-call ratio ${live ? "is" : "was"} ${ratio}, so call and put positions ${live ? "are" : "were"} fairly balanced.`);

  const { resistance, support } = levels(data);
  if (resistance && support) {
    lines.push(`Near the spot, the biggest call wall ${live ? "sits" : "sat"} at ${resistance.strike} and the biggest put wall at ${support.strike}.`);
  }

  const call = data.ce.gainers[0];
  const put = data.pe.gainers[0];
  for (const [row, name] of [[call, "call"], [put, "put"]] as const) {
    if (row) lines.push(`${row.strike} ${name}s added the most OI ${span}, up ${formatCompact(row.oiChange)}, ${READING[row.interpretation]}.`);
  }

  const [first, last] = [data.trend[0], data.trend.at(-1)];
  if (first && last && data.trend.length > 1) {
    const move = (v: number) => (v === 0 ? "held flat" : `${v > 0 ? "rose" : "fell"} ${formatCompact(Math.abs(v))}`);
    lines.push(`Since ${formatClock(first.time)}, total call OI ${move(last.ceOi - first.ceOi)} and total put OI ${move(last.peOi - first.peOi)}.`);
  }

  const exit = [
    { row: data.ce.losers[0], name: "calls" },
    { row: data.pe.losers[0], name: "puts" },
  ]
    .filter((e): e is { row: OptionMover; name: string } => Boolean(e.row))
    .sort((a, b) => a.row.oiChange - b.row.oiChange)[0];
  if (exit) lines.push(`The biggest exit ${live ? "is" : "was"} in ${exit.row.strike} ${exit.name}, down ${formatCompact(-exit.row.oiChange)} in OI, ${READING[exit.row.interpretation]}.`);

  return lines;
}

function Panel({ children, className = "", wait = 0 }: { children: ReactNode; className?: string; wait?: number }) {
  return (
    <div style={delay(wait)} className={`rise-in min-w-0 overflow-hidden rounded-xl border border-border bg-surface ${className}`}>
      {children}
    </div>
  );
}

function Heading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="min-w-0">
      <h2 className="text-[15px] font-semibold leading-tight">{title}</h2>
      {subtitle && <p className="mt-1 text-xs text-muted">{subtitle}</p>}
    </div>
  );
}

const Label = ({ children }: { children: ReactNode }) => (
  <p className="text-[11px] font-medium uppercase tracking-wider text-muted">{children}</p>
);

const OI_LEGEND = <Legend items={[{ label: "Call OI", color: CHART_COLORS.ce }, { label: "Put OI", color: CHART_COLORS.pe }]} />;

export function OptionChainSection() {
  const state = useMarketData(getOptionChain);
  return (
    <SectionPage
      section="Open interest"
      title="Option chain OI analysis"
      description="Where call and put open interest is building or unwinding, and what the premium says about who is behind it."
      state={state}
    >
      {(data) => <OptionChainBody data={data} />}
    </SectionPage>
  );
}

function OptionChainBody({ data }: { data: OptionChainData }) {
  return (
    <div className="space-y-5 pt-1">
      <Overview data={data} />
      <BriefBar key={data.window} lines={briefLines(data)} />
      <StrikeChart data={data} />
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <MoversPanel side="CE" movers={data.ce} wait={250} />
        <MoversPanel side="PE" movers={data.pe} wait={300} />
      </div>
      <Guide />
      <TrendPanel data={data} />
      <Panel wait={400}>
        <div className="border-b border-border px-5 py-4">
          <Heading title={`Premium vs OI at ${data.premiumVsOi.strike}`} subtitle="ATM strike. Premium on the left axis, open interest on the right." />
        </div>
        <div className="grid divide-y divide-border xl:grid-cols-2 xl:divide-x xl:divide-y-0">
          <PremiumChart data={data} side="CE" />
          <PremiumChart data={data} side="PE" />
        </div>
      </Panel>
    </div>
  );
}

/* ---------- Overview ---------- */

const GAUGE_MIN = 0.4;
const GAUGE_MAX = 1.6;
const gaugePos = (pcr: number) => clamp((pcr - GAUGE_MIN) / (GAUGE_MAX - GAUGE_MIN));
const arcPoint = (t: number, r: number) => {
  const a = Math.PI * (1 - t);
  return `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 - r * Math.sin(a)).toFixed(2)}`;
};
const arc = (from: number, to: number) => `M${arcPoint(from, 80)} A80 80 0 0 1 ${arcPoint(to, 80)}`;

function PcrGauge({ pcr, className }: { pcr: number; className: string }) {
  const view = stance(pcr);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  const angle = -90 + (ready ? gaugePos(pcr) : 0) * 180;
  const [lo, hi] = [gaugePos(0.9), gaugePos(1.1)];

  return (
    <div className={`flex flex-col items-center justify-center p-5 text-center ${className}`}>
      <Label>Put-call ratio</Label>
      <svg viewBox="0 0 200 112" className="mt-3 w-40" aria-hidden>
        <path d={arc(0, lo - 0.01)} stroke="var(--danger)" strokeOpacity={0.75} strokeWidth={12} fill="none" />
        <path d={arc(lo + 0.01, hi - 0.01)} stroke="var(--muted)" strokeOpacity={0.4} strokeWidth={12} fill="none" />
        <path d={arc(hi + 0.01, 1)} stroke="var(--success)" strokeOpacity={0.75} strokeWidth={12} fill="none" />
        <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: "100px 100px" }} className="transition-transform duration-1000 ease-out motion-reduce:transition-none">
          <path d="M96.5 100 L100 36 L103.5 100 Z" fill="var(--foreground)" />
        </g>
        <circle cx={100} cy={100} r={7} fill="var(--foreground)" />
      </svg>
      <p className={`mt-1 text-2xl font-semibold tracking-tight ${view.tone}`}>
        <AnimatedNumber value={pcr} format={twoDp} />
      </p>
      <p className="text-xs text-muted">{view.note}</p>
    </div>
  );
}

function SideTotal({ side, value, share, series, since, className = "" }: { side: Side; value: number; share: number; series: number[]; since?: string; className?: string }) {
  const style = SIDE[side];
  const change = series.length > 1 ? (series.at(-1) ?? 0) - (series[0] ?? 0) : null;
  return (
    <div className={`flex min-w-0 flex-col justify-between gap-4 p-5 ${className}`}>
      <div>
        <Label>Total {style.name} OI</Label>
        <p className={`mt-2 text-3xl font-semibold tracking-tight ${style.text}`}>
          <AnimatedNumber value={value} format={formatCompact} />
        </p>
        <p className="mt-1 text-xs text-muted tabular-nums">
          {side === "CE" ? "Resistance side" : "Support side"}
          {change !== null && since && (
            <span className="mt-0.5 block">
              <span className="font-medium text-foreground">{formatSignedCompact(change)}</span> since {formatClock(since)}
            </span>
          )}
        </p>
      </div>
      <div className="reveal-x" style={delay(200)}>
        <Sparkline values={series} color={style.color} height={36} />
      </div>
      <div className="flex items-center gap-3 text-xs text-muted tabular-nums">
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden>
          <span className={`grow-x block h-full rounded-full ${style.bar}`} style={{ ...delay(250), width: `${share}%` }} />
        </span>
        {share.toFixed(0)}% of OI
      </div>
    </div>
  );
}

function RangeBar({ data }: { data: OptionChainData }) {
  const { support, resistance } = levels(data);
  if (!support || !resistance) return null;
  const span = resistance.strike - support.strike;
  const pos = span > 0 ? clamp((data.spot - support.strike) / span) * 100 : 50;
  const away = (k: number) => `${Math.round(Math.abs(k - data.spot))} pts away`;

  return (
    <div className="mt-5">
      <div className="flex justify-between text-xs">
        <div>
          <p className="text-muted">Support</p>
          <p className="mt-0.5 text-base font-semibold text-success tabular-nums">{support.strike}</p>
        </div>
        <div className="text-right">
          <p className="text-muted">Resistance</p>
          <p className="mt-0.5 text-base font-semibold text-danger tabular-nums">{resistance.strike}</p>
        </div>
      </div>
      <div className="relative mx-1.5 my-2.5 h-1.5" role="img" aria-label={`Spot ${formatNumber(data.spot)} between support ${support.strike} and resistance ${resistance.strike}`}>
        <div className="grow-x h-full rounded-full bg-gradient-to-r from-success/70 via-border to-danger/70" />
        <span
          className="pop-in absolute top-1/2 -ml-[7px] -mt-[7px] size-3.5 rounded-full border-[3px] border-primary bg-surface transition-[left] duration-700"
          style={{ ...delay(500), left: `${pos}%` }}
        />
      </div>
      <div className="flex justify-between text-[11px] text-muted tabular-nums">
        <span>{away(support.strike)}</span>
        <span>{away(resistance.strike)}</span>
      </div>
    </div>
  );
}

function Overview({ data }: { data: OptionChainData }) {
  const { ceOi, peOi, pcr } = data.totals;
  const total = ceOi + peOi;
  const callShare = total > 0 ? (ceOi / total) * 100 : 50;
  const since = data.trend[0]?.time;
  return (
    <Panel>
      {/* 1px gaps over a border-colored background draw the dividers at every breakpoint. */}
      <div className="grid gap-px bg-border sm:grid-cols-2 xl:grid-cols-[1.2fr_1fr_1fr_1fr] [&>*]:bg-surface">
        <div className="flex min-w-0 flex-col justify-center p-5">
          <Label>NIFTY spot</Label>
          <p className="mt-2 text-4xl font-bold tracking-tight">
            <AnimatedNumber value={data.spot} from={data.spot * 0.995} format={formatNumber} duration={1400} />
          </p>
          <p className="mt-2 text-xs text-muted tabular-nums">
            ATM <span className="font-medium text-foreground">{data.atm}</span>
            {" · "}Expiry <span className="font-medium text-foreground">{formatShortDate(data.expiry)}</span>
          </p>
          <RangeBar data={data} />
        </div>
        <PcrGauge pcr={pcr} className="xl:order-3" />
        <SideTotal side="CE" value={ceOi} share={callShare} series={data.trend.map((t) => t.ceOi)} since={since} />
        <SideTotal side="PE" value={peOi} share={100 - callShare} series={data.trend.map((t) => t.peOi)} since={since} className="xl:order-4" />
      </div>
    </Panel>
  );
}

/* ---------- Brief ---------- */

function BriefBar({ lines }: { lines: string[] }) {
  const [turn, setTurn] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = lines.length;
  const active = turn % count;
  const text = lines[active] ?? "";
  const { shown, done } = useTypewriter(text, turn);

  useEffect(() => {
    if (!done || paused || count < 2) return;
    const timer = window.setTimeout(() => setTurn((t) => t + 1), 6000);
    return () => window.clearTimeout(timer);
  }, [done, paused, count, turn]);

  const nav = "grid size-7 place-items-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60";

  return (
    <div
      style={delay(100)}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="rise-in flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-primary/25 bg-primary/[0.06] px-5 py-3"
    >
      <h2 className="flex items-center gap-2 text-sm font-semibold text-primary">
        <MessageSquareText className="size-4" aria-hidden />
        OI brief
      </h2>
      <div className="order-last flex min-h-[4.5rem] basis-full items-center sm:min-h-12 md:order-none md:flex-1 md:basis-0">
        <p className="text-sm leading-6">
          <TypedText text={text} shown={shown} />
        </p>
      </div>
      <div className="ml-auto flex items-center gap-1">
        <button type="button" aria-label="Previous insight" className={nav} onClick={() => setTurn(turn + count - 1)}>
          <ChevronLeft className="size-4" aria-hidden />
        </button>
        <span className="w-8 text-center text-xs text-muted tabular-nums">
          {active + 1}/{count}
        </span>
        <button type="button" aria-label="Next insight" className={nav} onClick={() => setTurn(turn + 1)}>
          <ChevronRight className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}

/* ---------- Strike chart ---------- */

const VIEWS = [
  { id: "oi", label: "Open interest" },
  { id: "change", label: "Change in OI" },
] as const;

function StrikeChart({ data }: { data: OptionChainData }) {
  const [view, setView] = useState<(typeof VIEWS)[number]["id"]>("oi");
  const change = view === "change";
  const { resistance, support } = levels(data);
  const facts: { label: string; row: StrikeRow | null; key: keyof StrikeRow; side: Side; format: (v: number) => string }[] = [
    { label: "Resistance (call OI)", row: resistance, key: "ceOi", side: "CE", format: formatCompact },
    { label: "Support (put OI)", row: support, key: "peOi", side: "PE", format: formatCompact },
    { label: "Most call OI added", row: peak(data.strikes, "ceOiChange"), key: "ceOiChange", side: "CE", format: formatSignedCompact },
    { label: "Most put OI added", row: peak(data.strikes, "peOiChange"), key: "peOiChange", side: "PE", format: formatSignedCompact },
  ];
  const firstStrike = data.strikes[0]?.strike;
  const lastStrike = data.strikes.at(-1)?.strike;

  return (
    <Panel wait={180} className="grid lg:grid-cols-[minmax(0,1fr)_16rem]">
      <div className="min-w-0 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Heading
            title={change ? "Change in OI by strike" : "Open interest by strike"}
            subtitle={change ? (data.window === "open" ? "Versus previous day's close" : "Over the last 90 minutes") : "Shaded column marks the ATM strike"}
          />
          <Segmented label="Chart view" value={view} onChange={setView} options={VIEWS} />
        </div>
        <div className="mb-3">{OI_LEGEND}</div>
        <BarChart
          key={change ? `change-${data.window}` : "oi"}
          animated
          height={280}
          label={change ? "Change in call and put open interest by strike" : "Call and put open interest by strike"}
          categories={data.strikes.map((s) => String(s.strike))}
          highlight={String(data.atm)}
          format={change ? formatSignedCompact : formatCompact}
          series={[
            { label: change ? "Call OI chg" : "Call OI", color: CHART_COLORS.ce, values: data.strikes.map((s) => (change ? s.ceOiChange : s.ceOi)) },
            { label: change ? "Put OI chg" : "Put OI", color: CHART_COLORS.pe, values: data.strikes.map((s) => (change ? s.peOiChange : s.peOi)) },
          ]}
        />
      </div>
      <div className="border-t border-border bg-surface-2/30 p-5 lg:border-l lg:border-t-0">
        <Heading title="Key strikes" subtitle={firstStrike ? `Between ${firstStrike} and ${lastStrike}` : undefined} />
        <dl className="mt-4 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-1">
          {facts.map((f) => (
            <div key={f.label} className="border-t border-border py-3.5">
              <dt className="flex items-center gap-2 text-xs text-muted">
                <span className={`size-1.5 rounded-full ${SIDE[f.side].bar}`} aria-hidden />
                {f.label}
              </dt>
              <dd className="mt-1 flex items-baseline justify-between tabular-nums">
                <span className="text-lg font-semibold">{f.row ? f.row.strike : "—"}</span>
                <span className={`text-sm font-medium ${f.row ? SIDE[f.side].text : "text-muted"}`}>{f.row ? f.format(f.row[f.key]) : "None"}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </Panel>
  );
}

/* ---------- Movers ---------- */

const COLS = "grid grid-cols-[4.5rem_minmax(0,1fr)_4.5rem] gap-x-3 px-4 sm:grid-cols-[4.5rem_minmax(0,1fr)_5rem_3.25rem_7rem]";

function MoversPanel({ side, movers, wait }: { side: Side; movers: { gainers: OptionMover[]; losers: OptionMover[] }; wait: number }) {
  const style = SIDE[side];
  const max = Math.max(1, ...[...movers.gainers, ...movers.losers].map((r) => Math.abs(r.oiChange)));
  return (
    <Panel wait={wait} className={`border-t-2 ${style.top}`}>
      <div className="flex items-center gap-3 px-4 py-4">
        <span className={`grid h-8 w-10 shrink-0 place-items-center rounded-md text-xs font-bold ${style.soft}`}>{side}</span>
        <Heading title={`${style.name} OI movers`} subtitle={`Strikes with the biggest change in ${style.name.toLowerCase()} OI`} />
      </div>
      <div className={`border-y border-border bg-surface-2/40 py-2 text-xs font-medium text-muted ${COLS}`}>
        <span>Strike</span>
        <span className="text-right sm:text-left">Premium</span>
        <span className="text-right sm:text-left">OI change</span>
        <span className="hidden sm:block">Trend</span>
        <span className="hidden text-right sm:block">Reading</span>
      </div>
      <div>
        <MoverGroup up rows={movers.gainers} side={side} max={max} wait={wait} />
      </div>
      <div className="border-t border-border">
        <MoverGroup up={false} rows={movers.losers} side={side} max={max} wait={wait + 150} />
      </div>
    </Panel>
  );
}

function MoverGroup({ up, rows, side, max, wait }: { up: boolean; rows: OptionMover[]; side: Side; max: number; wait: number }) {
  const Arrow = up ? ArrowUp : ArrowDown;
  return (
    <>
      <h3 className="flex items-center gap-2 px-4 pb-1 pt-3.5 text-xs font-semibold">
        <Arrow className={`mover-arrow size-3.5 ${up ? "text-success" : "text-danger"}`} strokeWidth={2.75} style={{ "--dir": up ? -1 : 1 } as CSSProperties} aria-hidden />
        {up ? "OI gainers" : "OI losers"}
        <span className="font-normal text-muted">{up ? "adding the most OI" : "shedding the most OI"}</span>
      </h3>
      {rows.length === 0 ? (
        <p className="px-4 pb-5 pt-3 text-sm text-muted">No strikes in this group right now.</p>
      ) : (
        <ul className="divide-y divide-border/60">
          {rows.map((row, i) => (
            <li
              key={row.strike}
              style={delay(wait + 100 + i * 60)}
              className={`rise-in items-center gap-y-2 py-3 text-sm tabular-nums transition-colors hover:bg-surface-2/50 ${COLS}`}
            >
              <div>
                <p className="font-semibold">{row.strike}</p>
                <p className="whitespace-nowrap text-xs text-muted">OI {formatCompact(row.oi)}</p>
              </div>
              <div className="text-right sm:text-left">
                <p className="font-medium">
                  <FlashValue value={row.ltp} format={formatNumber} />
                </p>
                <p className={`text-xs ${toneClass(row.priceChange)}`}>
                  <span className="whitespace-nowrap">{formatSigned(row.priceChange)}</span>{" "}
                  <span className="whitespace-nowrap opacity-80">({formatSigned(row.priceChangePct, "%")})</span>
                </p>
              </div>
              <div className="text-right sm:text-left">
                <p className={`whitespace-nowrap font-semibold ${toneClass(row.oiChange)}`}>
                  <FlashValue value={row.oiChange} format={formatSignedCompact} />
                </p>
                <p className="text-xs text-muted">{formatSigned(row.oiChangePct, "%")}</p>
                <span className="mt-1.5 hidden h-1 overflow-hidden rounded-full bg-surface-2 sm:block" aria-hidden>
                  <span
                    className={`grow-x block h-full rounded-full ${up ? "bg-success/70" : "bg-danger/70"}`}
                    style={{ ...delay(wait + 200 + i * 60), width: `${Math.max(3, (Math.abs(row.oiChange) / max) * 100)}%` }}
                  />
                </span>
              </div>
              <div className="reveal-x hidden sm:block" style={delay(wait + 200 + i * 60)}>
                <Sparkline values={row.series.map((p) => p.oi)} color={SIDE[side].color} height={28} />
              </div>
              <div className="col-span-3 sm:col-span-1 sm:text-right">
                <ActivityBadge activity={row.interpretation} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Guide() {
  return (
    <Panel wait={350}>
      <dl className="grid gap-px bg-border sm:grid-cols-2 xl:grid-cols-4" aria-label="How to read OI and premium">
        {GUIDE.map((g) => (
          <div key={g.activity} className="bg-surface px-4 py-3.5">
            <dt className="flex flex-wrap items-center justify-between gap-2">
              <ActivityBadge activity={g.activity} />
              <span className="text-xs font-medium">
                OI {g.oi} · Prem {g.premium}
              </span>
            </dt>
            <dd className="mt-1.5 text-xs text-muted">{g.meaning}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

/* ---------- Trend charts ---------- */

function TrendPanel({ data }: { data: OptionChainData }) {
  const first = data.trend[0];
  const last = data.trend.at(-1);
  const chips =
    first && last && data.trend.length > 1
      ? ([
          { side: "CE", from: first.ceOi, to: last.ceOi },
          { side: "PE", from: first.peOi, to: last.peOi },
        ] as const)
      : [];
  return (
    <Panel wait={350} className="p-5">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <Heading title="OI trend" subtitle="Total call vs put open interest, every 5 minutes" />
        {first && chips.length > 0 ? (
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {chips.map((c) => (
              <div key={c.side} className="tabular-nums">
                <p className="flex items-center gap-1.5 text-xs text-muted">
                  <span className={`h-0.5 w-3.5 rounded-full ${SIDE[c.side].bar}`} aria-hidden />
                  {SIDE[c.side].name} OI since {formatClock(first.time)}
                </p>
                <p className="mt-0.5 text-sm">
                  <span className={`font-semibold ${SIDE[c.side].text}`}>{formatSignedCompact(c.to - c.from)}</span>{" "}
                  <span className="text-xs text-muted">{formatSigned(pct(c.from, c.to), "%")}</span>
                </p>
              </div>
            ))}
          </div>
        ) : (
          OI_LEGEND
        )}
      </div>
      <LineChart
        key={data.window}
        animated
        label="Total call and put open interest over time"
        times={data.trend.map((t) => t.time)}
        height={260}
        formatLeft={formatCompact}
        series={[
          { label: "Call OI", color: CHART_COLORS.ce, values: data.trend.map((t) => t.ceOi) },
          { label: "Put OI", color: CHART_COLORS.pe, values: data.trend.map((t) => t.peOi) },
        ]}
      />
    </Panel>
  );
}

function PremiumChart({ data, side }: { data: OptionChainData; side: Side }) {
  const { series } = data.premiumVsOi;
  const style = SIDE[side];
  const premium = series.map((p) => (side === "CE" ? p.ceLtp : p.peLtp));
  const oi = series.map((p) => (side === "CE" ? p.ceOi : p.peOi));
  const [p0 = 0, o0 = 0] = [premium[0], oi[0]];
  const [p1 = 0, o1 = 0] = [premium.at(-1), oi.at(-1)];
  const start = series[0];

  return (
    <div className="min-w-0 p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="tabular-nums">
          <p className="flex items-center gap-2">
            <span className={`rounded px-1.5 py-0.5 text-xs font-bold ${style.soft}`}>{side}</span>
            {start && (
              <span className="text-lg font-semibold">
                <FlashValue value={p1} format={rupees} />
              </span>
            )}
            {series.length > 1 && <span className={`text-xs font-medium ${toneClass(p1 - p0)}`}>{formatSigned(pct(p0, p1), "%")}</span>}
          </p>
          <div className="mt-2">
            <Legend items={[{ label: "Premium", color: style.color }, { label: "OI", color: CHART_COLORS.primary, dashed: true }]} />
          </div>
        </div>
        {start && series.length > 1 && (
          <div className="sm:text-right">
            <ActivityBadge activity={classify(o1 - o0, p1 - p0)} />
            <p className="mt-1.5 text-xs text-muted">since {formatClock(start.time)}</p>
          </div>
        )}
      </div>
      <LineChart
        key={data.window}
        animated
        label={`${side} premium against open interest at the ATM strike`}
        times={series.map((p) => p.time)}
        height={230}
        formatLeft={(v) => `₹${v.toFixed(0)}`}
        formatRight={formatCompact}
        series={[
          { label: "Premium", color: style.color, values: premium, format: rupees },
          { label: "OI", color: CHART_COLORS.primary, axis: "right", dashed: true, values: oi },
        ]}
      />
    </div>
  );
}
