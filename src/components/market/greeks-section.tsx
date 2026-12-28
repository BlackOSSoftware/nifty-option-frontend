"use client";

import { useState } from "react";
import { formatCompact, formatNumber, formatShortDate, formatSigned, formatSignedCompact, toneClass } from "@/lib/format";
import { getGreeks, type GreekStrike, type GreeksData, type OptionSide } from "@/lib/market";
import { CHART_COLORS, LineChart, Sparkline } from "./charts";
import { Card, CardTitle, Legend, SectionPage, Segmented } from "./market-ui";
import { useMarketData } from "./use-market-data";

type Metric = "premium" | "delta" | "gamma" | "oi" | "volume";

const METRICS: { id: Metric; label: string; format: (v: number) => string }[] = [
  { id: "premium", label: "Premium", format: (v) => `₹${v.toFixed(1)}` },
  { id: "delta", label: "Delta", format: (v) => v.toFixed(3) },
  { id: "gamma", label: "Gamma", format: (v) => v.toFixed(5) },
  { id: "oi", label: "OI", format: formatCompact },
  { id: "volume", label: "Volume", format: formatCompact },
];

const MONEYNESS_COLOR = { ITM: CHART_COLORS.primary, ATM: CHART_COLORS.amber, OTM: CHART_COLORS.sky };

export function GreeksSection() {
  const state = useMarketData(getGreeks);
  return (
    <SectionPage
      section="Section 4"
      title="Option Greeks"
      description="Delta and gamma for the at-the-money strike and one strike either side, for calls and puts."
      state={state}
    >
      {(data) => <GreeksBody data={data} />}
    </SectionPage>
  );
}

function GreeksBody({ data }: { data: GreeksData }) {
  const [side, setSide] = useState<OptionSide>("ce");
  const [metric, setMetric] = useState<Metric>("delta");
  const active = METRICS.find((m) => m.id === metric) ?? METRICS[1]!;
  const strikes = data.strikes.filter((s) => s.side === side);
  const times = strikes[0]?.series.map((p) => p.time) ?? [];

  return (
    <>
      <Card className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <span>
          <span className="text-muted">Spot </span>
          <span className="font-semibold tabular-nums">{formatNumber(data.spot)}</span>
        </span>
        <span>
          <span className="text-muted">ATM </span>
          <span className="font-semibold tabular-nums">{data.atm}</span>
        </span>
        <span>
          <span className="text-muted">Expiry </span>
          <span className="font-semibold">{formatShortDate(data.expiry)}</span>
        </span>
        <span className="text-xs text-muted sm:ml-auto">Delta shows how much the premium moves per NIFTY point; gamma shows how fast delta itself changes.</span>
      </Card>

      {(["ce", "pe"] as const).map((s) => (
        <div key={s} className="space-y-2">
          <h2 className="text-sm font-semibold">{s === "ce" ? "Calls (CE)" : "Puts (PE)"}</h2>
          <div className="-mx-4 grid snap-x snap-mandatory auto-cols-[82%] grid-flow-col gap-3 overflow-x-auto scroll-px-4 px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:auto-cols-[48%] sm:scroll-px-6 sm:px-6 md:mx-0 md:grid-flow-row md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0 md:pb-0">

            {data.strikes
              .filter((g) => g.side === s)
              .map((g) => (
                <StrikeCard key={`${g.side}${g.strike}`} strike={g} />
              ))}
          </div>
        </div>
      ))}

      <Card>
        <CardTitle title={`${active.label} over time`} subtitle="ITM, ATM and OTM strikes, every 5 minutes">
          <Legend items={strikes.map((g) => ({ label: `${g.strike} ${g.moneyness}`, color: MONEYNESS_COLOR[g.moneyness] }))} />
        </CardTitle>
        <div className="mb-4 flex flex-wrap gap-2">
          <Segmented
            label="Option side"
            value={side}
            onChange={setSide}
            options={[
              { id: "ce", label: "Calls" },
              { id: "pe", label: "Puts" },
            ]}
          />
          <Segmented label="Metric" value={metric} onChange={setMetric} options={METRICS} />
        </div>
        <LineChart
          label={`${active.label} over time for ${side === "ce" ? "call" : "put"} strikes`}
          times={times}
          formatLeft={active.format}
          series={strikes.map((g) => ({
            label: `${g.strike} ${g.moneyness}`,
            color: MONEYNESS_COLOR[g.moneyness],
            values: g.series.map((p) => p[metric]),
          }))}
        />
      </Card>
    </>
  );
}

function StrikeCard({ strike: g }: { strike: GreekStrike }) {
  const color = g.side === "ce" ? CHART_COLORS.ce : CHART_COLORS.pe;
  return (
    <Card className={`snap-start ${g.moneyness === "ATM" ? "ring-1 ring-primary/40" : ""}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="font-semibold tabular-nums">
          {g.strike} <span className="text-xs text-muted">{g.side.toUpperCase()}</span>
        </p>
        <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${g.moneyness === "ATM" ? "bg-primary/15 text-primary" : "bg-surface-2 text-muted"}`}>
          {g.moneyness}
        </span>
      </div>
      <p className="mt-2 text-xl font-semibold tabular-nums">₹{formatNumber(g.premium)}</p>
      <p className={`text-xs tabular-nums ${toneClass(g.premiumChange)}`}>{formatSigned(g.premiumChange)} today</p>
      <div className="my-3">
        <Sparkline values={g.series.map((p) => p.premium)} color={color} />
      </div>
      <dl className="grid grid-cols-3 gap-2 text-xs tabular-nums">
        <Metric label="Delta" value={g.delta.toFixed(3)} />
        <Metric label="Gamma" value={g.gamma.toFixed(5)} />
        <Metric label="IV" value={`${g.iv.toFixed(1)}%`} />
        <Metric label="OI" value={formatCompact(g.oi)} />
        <Metric label="OI chg" value={formatSignedCompact(g.oiChange)} tone={toneClass(g.oiChange)} />
        <Metric label="Volume" value={formatCompact(g.volume)} />
      </dl>
    </Card>
  );
}

function Metric({ label, value, tone = "" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-lg bg-surface-2/60 px-2 py-1.5">
      <dt className="text-muted">{label}</dt>
      <dd className={`font-medium ${tone}`}>{value}</dd>
    </div>
  );
}
