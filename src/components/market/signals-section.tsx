"use client";

import { CircleCheck, CircleSlash, CircleX, Target, TrendingDown, TrendingUp } from "lucide-react";
import { formatClock, formatNumber, formatShortDate } from "@/lib/format";
import { getSignals, type Condition, type Decision, type SignalsData, type TradePlan } from "@/lib/market";
import { LineChart } from "./charts";
import { Card, CardTitle, Legend, SectionPage } from "./market-ui";
import { useMarketData } from "./use-market-data";

const DECISION: Record<Decision, { label: string; note: string; className: string; chip: string; icon: typeof TrendingUp }> = {
  BUY_CE: {
    label: "BUY CE",
    note: "Bullish setup confirmed",
    className: "border-success/40 bg-success/10 text-success",
    chip: "bg-success text-white",
    icon: TrendingUp,
  },
  BUY_PE: {
    label: "BUY PE",
    note: "Bearish setup confirmed",
    className: "border-danger/40 bg-danger/10 text-danger",
    chip: "bg-danger text-white",
    icon: TrendingDown,
  },
  NO_TRADE: {
    label: "NO TRADE",
    note: "Stay out until the data lines up",
    className: "border-border bg-surface-2/60 text-foreground",
    chip: "bg-surface-2 text-muted",
    icon: CircleSlash,
  },
};

export function SignalsSection() {
  const state = useMarketData(getSignals);
  return (
    <SectionPage
      section="Decision engine"
      title="Trade signal"
      description="Every 5 minutes the engine scores the bullish and bearish case out of 10 and only signals when the data clearly agrees."
      state={{ ...state, window: undefined, setWindow: undefined }}
    >
      {(data) => <SignalsBody data={data} />}
    </SectionPage>
  );
}

function SignalsBody({ data }: { data: SignalsData }) {
  const decision = DECISION[data.decision];
  const Icon = decision.icon;

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-5">
        <div className={`flex flex-col justify-between gap-4 rounded-xl border p-5 lg:col-span-2 ${decision.className}`}>
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-2xl bg-current/10">
              <Icon className="size-6" aria-hidden />
            </span>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider opacity-80">Signal at {formatClock(data.asOfTime)} IST</p>
              <p className="text-3xl font-bold tracking-tight">{decision.label}</p>
            </div>
          </div>
          <p className="text-sm text-foreground">{decision.note}</p>
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs tabular-nums text-muted">
            <span>Spot {formatNumber(data.spot)}</span>
            <span>Futures {formatNumber(data.futures)}</span>
            <span>Expiry {formatShortDate(data.expiry)}</span>
          </div>
        </div>

        <Card className="lg:col-span-3">
          <CardTitle title="Score" subtitle={`A side needs ${data.scores.buyAt}/10 with momentum and futures buildup both confirmed`} />
          <div className="space-y-4">
            <ScoreBar label="Bullish case (BUY CE)" score={data.scores.bull} max={data.scores.max} threshold={data.scores.buyAt} color="var(--success)" />
            <ScoreBar label="Bearish case (BUY PE)" score={data.scores.bear} max={data.scores.max} threshold={data.scores.buyAt} color="var(--danger)" />
          </div>
        </Card>
      </div>

      {data.plan ? <PlanCard plan={data.plan} /> : null}

      <Card>
        <CardTitle title={data.decision === "NO_TRADE" ? "Why there is no trade" : "Why this trade"} />
        <ul className="space-y-2">
          {data.reasons.map((reason) => (
            <li key={reason} className="flex gap-2 text-sm">
              {data.decision === "NO_TRADE" ? (
                <CircleSlash className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
              ) : (
                <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
              )}
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <ConditionList title="Bullish conditions" score={data.scores.bull} conditions={data.conditions.bull} />
        <ConditionList title="Bearish conditions" score={data.scores.bear} conditions={data.conditions.bear} />
      </div>

      <Card>
        <CardTitle title="Signal timeline" subtitle="Engine output through the session">
          <Legend items={[{ label: "Bullish score", color: "var(--success)" }, { label: "Bearish score", color: "var(--danger)" }]} />
        </CardTitle>
        <div className="mb-4 flex gap-1 overflow-x-auto pb-1">
          {data.timeline.map((point) => (
            <span
              key={point.time}
              title={`${formatClock(point.time)} · ${DECISION[point.decision].label}`}
              className={`shrink-0 rounded-md px-2 py-1 text-[11px] font-semibold tabular-nums ${DECISION[point.decision].chip}`}
            >
              {formatClock(point.time)}
              <span className="ml-1 font-normal opacity-90">{point.decision === "NO_TRADE" ? "—" : point.decision === "BUY_CE" ? "CE" : "PE"}</span>
            </span>
          ))}
        </div>
        <LineChart
          label="Bullish and bearish scores through the session"
          times={data.timeline.map((p) => p.time)}
          height={200}
          formatLeft={(v) => v.toFixed(0)}
          series={[
            { label: "Bullish", color: "var(--success)", values: data.timeline.map((p) => p.bullScore) },
            { label: "Bearish", color: "var(--danger)", values: data.timeline.map((p) => p.bearScore) },
          ]}
        />
      </Card>

      <p className="text-xs text-muted">
        Signals are rule-based analysis of market data, not investment advice. Options carry high risk; size positions so a
        stop loss never hurts more than you can afford.
      </p>
    </>
  );
}

function ScoreBar({ label, score, max, threshold, color }: { label: string; score: number; max: number; threshold: number; color: string }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="font-semibold tabular-nums">
          {score}
          <span className="text-muted">/{max}</span>
        </span>
      </div>
      <div className="relative h-3 rounded-full bg-surface-2">
        <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${(score / max) * 100}%`, background: color }} />
        <span className="absolute -inset-y-1 w-0.5 rounded bg-foreground/60" style={{ left: `${(threshold / max) * 100}%` }} aria-hidden />
      </div>
    </div>
  );
}

function PlanCard({ plan }: { plan: TradePlan }) {
  const levels = [
    { label: "Stop loss", value: plan.stopLoss, className: "text-danger" },
    { label: "Entry above", value: plan.entry, className: "text-foreground" },
    { label: "Target 1", value: plan.target1, className: "text-success" },
    { label: "Target 2", value: plan.target2, className: "text-success" },
  ];
  const min = plan.stopLoss;
  const span = plan.target2 - min || 1;
  const riskPct = ((plan.entry - plan.stopLoss) / plan.entry) * 100;

  return (
    <Card className="border-primary/30">
      <CardTitle title="Trade plan" subtitle={`${plan.instrument} · premium ₹${formatNumber(plan.premium)} · delta ${plan.delta}`}>
        <span className="inline-flex items-center gap-1.5 rounded-md bg-primary/12 px-2 py-1 text-xs font-semibold text-primary">
          <Target className="size-3.5" aria-hidden />
          Reward : risk {plan.rewardRisk.toFixed(2)}
        </span>
      </CardTitle>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {levels.map((level) => (
          <div key={level.label} className="rounded-lg bg-surface-2/60 p-3">
            <p className="text-xs text-muted">{level.label}</p>
            <p className={`text-lg font-semibold tabular-nums ${level.className}`}>₹{formatNumber(level.value)}</p>
          </div>
        ))}
      </div>

      <div className="relative my-6 h-2 rounded-full bg-gradient-to-r from-danger/60 via-surface-2 to-success/60" aria-hidden>
        {levels.map((level) => (
          <span
            key={level.label}
            className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-foreground"
            style={{ left: `${((level.value - min) / span) * 100}%` }}
          />
        ))}
      </div>

      <div className="grid gap-4 text-sm md:grid-cols-2">
        <div className="space-y-2">
          <p>
            <span className="text-muted">Risk per lot unit: </span>
            <span className="font-medium tabular-nums">
              ₹{formatNumber(plan.entry - plan.stopLoss)} ({riskPct.toFixed(0)}% of entry)
            </span>
          </p>
          <p>
            <span className="text-muted">Setup invalid if NIFTY crosses </span>
            <span className="font-medium tabular-nums">{plan.invalidation}</span>
          </p>
          <p className="text-muted">{plan.trailing}</p>
        </div>
        <ul className="space-y-1.5">
          {plan.exits.map((exit) => (
            <li key={exit} className="flex gap-2">
              <CircleX className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
              <span>{exit}</span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

function ConditionList({ title, score, conditions }: { title: string; score: number; conditions: Condition[] }) {
  return (
    <Card flush>
      <div className="flex items-center justify-between border-b border-border px-4 py-3.5 sm:px-5">
        <h2 className="text-sm font-semibold">{title}</h2>
        <span className="text-sm font-semibold tabular-nums">
          {score}
          <span className="text-muted">/10</span>
        </span>
      </div>
      <ul className="divide-y divide-border">
        {conditions.map((c) => (
          <li key={c.id} className="flex gap-3 px-4 py-3 sm:px-5">
            {c.met ? (
              <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-label="Met" />
            ) : c.points > 0 ? (
              <CircleCheck className="mt-0.5 size-4 shrink-0 text-amber-500" aria-label="Partly met" />
            ) : (
              <CircleX className="mt-0.5 size-4 shrink-0 text-muted" aria-label="Not met" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">
                {c.label}
                {c.required && <span className="ml-2 rounded bg-primary/12 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-primary">Required</span>}
              </p>
              <p className="text-xs text-muted">{c.detail}</p>
            </div>
            <span className="shrink-0 text-xs font-semibold tabular-nums">
              {c.points}/{c.max}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
