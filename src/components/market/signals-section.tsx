"use client";

import {
  Check,
  ChevronDown,
  Clock,
  Info,
  ListChecks,
  Minus,
  Pause,
  ShieldAlert,
  Target,
  TrendingDown,
  TrendingUp,
  X,
  type LucideIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { formatClock, formatNumber, formatShortDate } from "@/lib/format";
import { getSignals, type Condition, type Decision, type SignalsData, type TradePlan } from "@/lib/market";
import { SectionPage } from "./market-ui";
import { SignalTimeline } from "./signal-timeline";
import { useMarketData } from "./use-market-data";

type Side = "bull" | "bear";

const DECISION: Record<
  Decision,
  { label: string; note: string; icon: LucideIcon; text: string; tile: string; glow: string }
> = {
  BUY_CE: {
    label: "BUY CE",
    note: "Bullish setup confirmed. Conditions favour a move up in NIFTY.",
    icon: TrendingUp,
    text: "text-success",
    tile: "bg-gradient-to-br from-emerald-400 to-green-600 shadow-green-500/30",
    glow: "from-success/15",
  },
  BUY_PE: {
    label: "BUY PE",
    note: "Bearish setup confirmed. Conditions favour a move down in NIFTY.",
    icon: TrendingDown,
    text: "text-danger",
    tile: "bg-gradient-to-br from-rose-400 to-red-600 shadow-red-500/30",
    glow: "from-danger/15",
  },
  NO_TRADE: {
    label: "NO TRADE",
    note: "Stay out for now. The data does not clearly favour either side.",
    icon: Pause,
    text: "text-foreground",
    tile: "bg-gradient-to-br from-slate-400 to-slate-600 shadow-slate-500/30",
    glow: "from-primary/10",
  },
};

const SIDE: Record<Side, { label: string; action: string; color: string; text: string; soft: string }> = {
  bull: { label: "Bullish", action: "BUY CE", color: "var(--success)", text: "text-success", soft: "bg-success/12" },
  bear: { label: "Bearish", action: "BUY PE", color: "var(--danger)", text: "text-danger", soft: "bg-danger/12" },
};

const FACTOR: Record<string, string> = {
  momentum: "Momentum",
  futures: "Futures",
  writing: "OI writing",
  barrier: "OI barrier",
  premium: "Premium",
  greeks: "Greeks",
  global: "Global",
};

const rupee = (v: number) => `₹${formatNumber(v)}`;

function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm ${className}`}>{children}</div>;
}

function PanelHeader({ icon: Icon, title, subtitle, children }: { icon: LucideIcon; title: string; subtitle?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 sm:px-6 sm:pt-6">
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
          <Icon className="size-[18px]" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold leading-tight">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

export function SignalsSection() {
  const state = useMarketData(getSignals);
  return (
    <SectionPage
      section="Decision engine"
      title="Trade signal"
      description="Bullish and bearish setups scored out of 10, every 5 minutes."
      state={{ ...state, window: undefined, setWindow: undefined }}
    >
      {(data) => <SignalsBody data={data} />}
    </SectionPage>
  );
}

function SignalsBody({ data }: { data: SignalsData }) {
  return (
    <div className="space-y-6 pt-2">
      <SignalHero data={data} />
      {data.plan ? <PlanPanel plan={data.plan} /> : <NoTradePanel reasons={data.reasons} />}
      <ChecklistPanel key={data.decision} data={data} />
      <SignalTimeline data={data} />
      <p className="flex gap-2 px-1 text-xs leading-relaxed text-muted">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        Signals are rule-based analysis of market data, not investment advice. Options carry high risk; size positions so a
        stop loss never hurts more than you can afford.
      </p>
    </div>
  );
}

function SignalHero({ data }: { data: SignalsData }) {
  const d = DECISION[data.decision];
  const Icon = d.icon;
  const { bull, bear, max, buyAt } = data.scores;
  const stats = [
    { label: "NIFTY spot", value: formatNumber(data.spot) },
    { label: "Futures", value: formatNumber(data.futures) },
    { label: "Expiry", value: formatShortDate(data.expiry) },
  ];

  return (
    <Panel>
      <div className="grid md:grid-cols-2">
        <div className={`flex flex-col justify-center gap-4 bg-gradient-to-br to-transparent p-6 sm:p-8 ${d.glow}`}>
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
            <Clock className="size-3.5" aria-hidden />
            {data.source === "live" && !data.marketOpen
              ? `Last signal of ${formatShortDate(data.date)} · ${formatClock(data.asOfTime)} IST`
              : `Signal at ${formatClock(data.asOfTime)} IST`}
          </p>
          <div className="flex items-center gap-4">
            <span className={`grid size-14 shrink-0 place-items-center rounded-2xl text-white shadow-lg ${d.tile}`}>
              <Icon className="size-7" aria-hidden />
            </span>
            <p className={`text-4xl font-bold tracking-tight sm:text-5xl ${d.text}`}>{d.label}</p>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted">{d.note}</p>
        </div>

        <div className="flex flex-col justify-center gap-5 border-t border-border p-6 sm:p-8 md:border-l md:border-t-0">
          <ScoreMeter side="bull" score={bull} max={max} threshold={buyAt} />
          <ScoreMeter side="bear" score={bear} max={max} threshold={buyAt} />
          <p className="flex items-start gap-2 text-xs leading-relaxed text-muted">
            <span aria-hidden className="mt-1 h-2.5 w-0.5 shrink-0 rounded bg-foreground/70" />
            A trade needs {buyAt}/{max} or more, with momentum and futures both confirmed.
          </p>
        </div>
      </div>

      <dl className="grid grid-cols-3 divide-x divide-border border-t border-border bg-surface-2/40">
        {stats.map((s) => (
          <div key={s.label} className="px-3 py-3.5 sm:px-8">
            <dt className="text-xs text-muted">{s.label}</dt>
            <dd className="mt-0.5 text-sm font-semibold tabular-nums sm:text-base">{s.value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

function ScoreMeter({ side, score, max, threshold }: { side: Side; score: number; max: number; threshold: number }) {
  const s = SIDE[side];
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <p className="text-sm font-medium">
          {s.label} <span className="ml-1 text-xs font-normal text-muted">{s.action}</span>
        </p>
        <p className="text-xl font-semibold tabular-nums">
          <span className={score >= threshold ? s.text : ""}>{score}</span>
          <span className="text-sm font-normal text-muted">/{max}</span>
        </p>
      </div>
      <div
        role="meter"
        aria-label={`${s.label} score`}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={score}
        className="flex items-center gap-1"
      >
        {Array.from({ length: max }, (_, i) => (
          <span key={i} className="contents">
            {i === threshold && <span aria-hidden className="-my-1 h-4.5 w-0.5 shrink-0 rounded bg-foreground/70" />}
            <span
              className="h-2.5 flex-1 rounded-sm bg-surface-2 transition-colors duration-500"
              style={i < score ? { background: s.color } : undefined}
            />
          </span>
        ))}
      </div>
    </div>
  );
}

function NoTradePanel({ reasons }: { reasons: string[] }) {
  return (
    <Panel>
      <PanelHeader icon={Pause} title="Why there is no trade" subtitle="What is holding the engine back" />
      <ul className="space-y-3 p-5 sm:p-6">
        {reasons.length === 0 && <li className="text-sm text-muted">Waiting for a clearer setup.</li>}
        {reasons.map((reason) => (
          <li key={reason} className="flex gap-3 rounded-xl bg-surface-2/60 px-4 py-3 text-sm">
            <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-amber-500" />
            {reason}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function PlanPanel({ plan }: { plan: TradePlan }) {
  const pct = (v: number) => {
    const p = ((v - plan.entry) / plan.entry) * 100;
    return `${p > 0 ? "+" : "\u2212"}${Math.abs(p).toFixed(0)}%`;
  };
  const levels = [
    { label: "Stop loss", value: plan.stopLoss, sub: `${pct(plan.stopLoss)} from entry`, tone: "text-danger", dot: "bg-danger" },
    { label: "Entry above", value: plan.entry, sub: `Now ${rupee(plan.premium)}`, tone: "text-foreground", dot: "bg-primary", main: true },
    { label: "Target 1", value: plan.target1, sub: `${pct(plan.target1)} from entry`, tone: "text-success", dot: "bg-success" },
    { label: "Target 2", value: plan.target2, sub: `${pct(plan.target2)} from entry`, tone: "text-success", dot: "bg-success" },
  ];
  const side = SIDE[plan.side === "ce" ? "bull" : "bear"];
  const facts = [
    { label: "Risk per unit", value: rupee(plan.entry - plan.stopLoss) },
    { label: "Reward per unit (T1)", value: rupee(plan.target1 - plan.entry) },
    { label: "Setup invalid if NIFTY", value: `${plan.side === "ce" ? "Below" : "Above"} ${Math.round(plan.invalidation)}` },
    { label: "Delta", value: plan.delta.toFixed(2) },
  ];

  return (
    <Panel>
      <PanelHeader
        icon={Target}
        title="Trade plan"
        subtitle={<span className={`font-semibold ${side.text}`}>{plan.instrument}</span>}
      >
        <div className="rounded-xl bg-primary/10 px-3.5 py-2 text-right">
          <p className="text-[11px] text-muted">Reward : risk</p>
          <p className="text-base font-semibold tabular-nums text-primary">{plan.rewardRisk.toFixed(2)} : 1</p>
        </div>
      </PanelHeader>

      <div className="space-y-6 p-5 sm:p-6">
        <ol className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {levels.map((l) => (
            <li
              key={l.label}
              className={`rounded-xl border p-4 ${l.main ? "border-primary/50 bg-primary/8" : "border-border bg-surface-2/40"}`}
            >
              <p className="flex items-center gap-2 text-xs font-medium text-muted">
                <span aria-hidden className={`size-2 rounded-full ${l.dot}`} />
                {l.label}
              </p>
              <p className={`mt-2 text-xl font-semibold tracking-tight tabular-nums sm:text-2xl ${l.tone}`}>{rupee(l.value)}</p>
              <p className="mt-1 text-xs tabular-nums text-muted">{l.sub}</p>
            </li>
          ))}
        </ol>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-4 lg:grid-cols-4 lg:gap-x-3">
          {facts.map((f) => (
            <div key={f.label} className="lg:px-4">
              <dt className="text-xs text-muted">{f.label}</dt>
              <dd className="mt-1 text-sm font-semibold tabular-nums">{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <details className="group border-t border-border">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-sm font-medium transition-colors hover:bg-surface-2/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/60 sm:px-6 [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2">
            <ShieldAlert className="size-4 text-muted" aria-hidden />
            Exit and trailing stop rules
          </span>
          <ChevronDown className="size-4 text-muted transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <div className="grid gap-6 px-5 pb-6 pt-2 sm:px-6 md:grid-cols-3">
          <ol className="space-y-3 md:col-span-2">
            {plan.exits.map((exit, i) => (
              <li key={exit} className="flex gap-3 text-sm leading-relaxed">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-surface-2 text-[11px] font-semibold text-muted">
                  {i + 1}
                </span>
                {exit}
              </li>
            ))}
          </ol>
          <div className="self-start rounded-xl bg-surface-2/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Trailing stop</p>
            <p className="mt-2 text-sm leading-relaxed">{plan.trailing}</p>
          </div>
        </div>
      </details>
    </Panel>
  );
}

function ChecklistPanel({ data }: { data: SignalsData }) {
  const [picked, setPicked] = useState<Side | null>(null);
  const leading: Side =
    data.decision === "BUY_CE" ? "bull" : data.decision === "BUY_PE" ? "bear" : data.scores.bear > data.scores.bull ? "bear" : "bull";
  const side = picked ?? leading;
  const s = SIDE[side];
  const conditions = data.conditions[side];
  const metCount = conditions.filter((c) => c.met).length;
  const isWhy = data.decision !== "NO_TRADE" && side === leading;

  return (
    <Panel>
      <PanelHeader
        icon={ListChecks}
        title={isWhy ? "Why this trade" : "Signal checklist"}
        subtitle={`${metCount} of ${conditions.length} ${s.label.toLowerCase()} conditions met`}
      >
        <div role="radiogroup" aria-label="Checklist side" className="inline-flex rounded-xl bg-surface-2 p-1">
          {(["bull", "bear"] as const).map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={side === id}
              onClick={() => setPicked(id)}
              className={`h-8 rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
                side === id ? "bg-surface text-foreground shadow-sm" : "text-muted hover:text-foreground"
              }`}
            >
              {SIDE[id].label}
              <span className={`ml-1.5 tabular-nums ${SIDE[id].text}`}>{data.scores[id]}</span>
            </button>
          ))}
        </div>
      </PanelHeader>

      <ul className="divide-y divide-border/70 px-5 py-3 sm:px-6">
        {conditions.map((c) => (
          <ConditionRow key={`${side}-${c.id}`} c={c} side={side} />
        ))}
      </ul>
    </Panel>
  );
}

function ConditionRow({ c, side }: { c: Condition; side: Side }) {
  const s = SIDE[side];
  const partial = !c.met && c.points > 0;
  const Icon = c.met ? Check : partial ? Minus : X;
  const status = c.met ? "Met" : partial ? "Partly met" : "Not met";
  const tone = c.met ? `${s.soft} ${s.text}` : partial ? "bg-amber-500/12 text-amber-500 light:text-amber-600" : "bg-surface-2 text-muted";

  return (
    <li className="flex items-center gap-3.5 py-3.5 sm:gap-4">
      <span className={`grid size-7 shrink-0 place-items-center rounded-full ${tone}`}>
        <Icon className="size-4" strokeWidth={2.5} aria-label={status} role="img" />
      </span>
      <div className="min-w-0 flex-1 md:grid md:grid-cols-[6.5rem_minmax(0,1.3fr)_minmax(0,1fr)] md:items-center md:gap-4">
        <p className="hidden text-xs font-semibold uppercase tracking-wider text-muted md:block">{FACTOR[c.id] ?? ""}</p>
        <p className={`text-sm leading-snug ${c.points > 0 ? "font-medium" : "text-muted"}`}>
          {c.label}
          {c.required && (
            <span className="ml-2 inline-block rounded bg-primary/12 px-1.5 py-0.5 align-middle text-[10px] font-semibold uppercase tracking-wide text-primary">
              Required
            </span>
          )}
        </p>
        <p className="mt-1 text-xs leading-relaxed tabular-nums text-muted md:mt-0">{c.detail}</p>
      </div>
      <span className={`w-10 shrink-0 rounded-md py-1 text-center text-xs font-semibold tabular-nums ${tone}`}>
        {c.points}/{c.max}
      </span>
    </li>
  );
}
