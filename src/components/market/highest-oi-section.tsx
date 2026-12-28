"use client";

import { Shield, ShieldAlert } from "lucide-react";
import { useState } from "react";
import { formatClock, formatCompact, formatNumber, formatSigned, formatSignedCompact, toneClass } from "@/lib/format";
import { getHighestOi, type HighestOiData, type HighestOiSide, type OptionActivity, type OptionSide } from "@/lib/market";
import { CHART_COLORS, LineChart } from "./charts";
import { ActivityBadge, Card, CardTitle, Legend, SectionPage, Segmented } from "./market-ui";
import { useMarketData } from "./use-market-data";

const MEANING: Record<OptionSide, Record<OptionActivity, string>> = {
  ce: {
    writing: "Call writers are defending this level. Strong resistance.",
    buying: "Calls are being bought here. Traders expect NIFTY to push through.",
    short_covering: "Call writers are exiting. Resistance is weakening.",
    long_unwinding: "Call buyers are exiting. Upside interest is fading.",
    neutral: "No clear change at this level.",
  },
  pe: {
    writing: "Put writers are defending this level. Strong support.",
    buying: "Puts are being bought here. Traders are hedging or expecting a fall.",
    short_covering: "Put writers are exiting. Support is weakening.",
    long_unwinding: "Put buyers are exiting. Downside fear is fading.",
    neutral: "No clear change at this level.",
  },
};

export function HighestOiSection() {
  const state = useMarketData(getHighestOi);
  return (
    <SectionPage
      section="Section 5"
      title="Highest OI strikes"
      description="The call strike with the most OI is the market's resistance; the put strike with the most OI is its support."
      state={state}
    >
      {(data) => <HighestOiBody data={data} />}
    </SectionPage>
  );
}

function HighestOiBody({ data }: { data: HighestOiData }) {
  const [side, setSide] = useState<OptionSide>("ce");
  const range = data.ce.strike - data.pe.strike;
  const position = range > 0 ? Math.min(97, Math.max(3, ((data.spot - data.pe.strike) / range) * 100)) : 50;
  const status =
    data.spot > data.ce.strike
      ? { text: "Trading above the highest call OI: a breakout unless call writers return", className: "text-success" }
      : data.spot < data.pe.strike
        ? { text: "Trading below the highest put OI: a breakdown unless put writers return", className: "text-danger" }
        : { text: "Trading inside the OI range", className: "text-muted" };

  return (
    <>
      <Card>
        <CardTitle title="Where NIFTY sits between support and resistance" subtitle={`Spot ${formatNumber(data.spot)}`}>
          <span className={`text-xs font-medium ${status.className}`}>{status.text}</span>
        </CardTitle>
        <div className="relative mx-1 mb-1 mt-8 h-2 rounded-full bg-gradient-to-r from-success/70 via-surface-2 to-danger/70">
          <span
            className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-primary shadow transition-[left] duration-500"
            style={{ left: `${position}%` }}
            aria-hidden
          />
          <span
            className="absolute -top-7 -translate-x-1/2 whitespace-nowrap rounded-md bg-primary/15 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-primary"
            style={{ left: `${position}%` }}
          >
            {formatNumber(data.spot)}
          </span>
        </div>
        <div className="mt-2 flex justify-between text-xs tabular-nums">
          <span className="text-success">Support {data.pe.strike} PE</span>
          <span className="text-danger">Resistance {data.ce.strike} CE</span>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <LevelCard side="ce" level={data.ce} />
        <LevelCard side="pe" level={data.pe} />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {(["ce", "pe"] as const).map((s) => {
          const level = data[s];
          const color = s === "ce" ? CHART_COLORS.ce : CHART_COLORS.pe;
          return (
            <Card key={s}>
              <CardTitle title={`${level.strike} ${s.toUpperCase()} · OI vs premium`} subtitle="OI (left axis) and premium (right axis)">
                <Legend items={[{ label: "OI", color }, { label: "Premium", color: CHART_COLORS.primary, dashed: true }]} />
              </CardTitle>
              <LineChart
                label={`Open interest and premium for the ${level.strike} ${s.toUpperCase()} strike`}
                times={level.series.map((p) => p.time)}
                height={220}
                formatLeft={formatCompact}
                formatRight={(v) => `₹${v.toFixed(0)}`}
                series={[
                  { label: "OI", color, values: level.series.map((p) => p.oi) },
                  {
                    label: "Premium",
                    color: CHART_COLORS.primary,
                    axis: "right",
                    dashed: true,
                    values: level.series.map((p) => p.premium),
                    format: (v) => `₹${formatNumber(v)}`,
                  },
                ]}
              />
            </Card>
          );
        })}
      </div>

      <Card flush>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
          <div>
            <h2 className="text-sm font-semibold">5-minute log · {data[side].strike} {side.toUpperCase()}</h2>
            <p className="text-xs text-muted">How positioning at the highest-OI strike changed in each interval</p>
          </div>
          <Segmented
            label="Option side"
            value={side}
            onChange={setSide}
            options={[
              { id: "ce", label: "Resistance (CE)" },
              { id: "pe", label: "Support (PE)" },
            ]}
          />
        </div>
        <div className="max-h-[26rem] overflow-auto">
          <table className="w-full text-sm tabular-nums">
            <thead className="sticky top-0 bg-surface">
              <tr className="text-left text-xs text-muted">
                <th scope="col" className="py-2.5 pl-4 pr-2 font-medium sm:pl-5">Time</th>
                <th scope="col" className="px-2 py-2.5 text-right font-medium">Premium</th>
                <th scope="col" className="px-2 py-2.5 text-right font-medium">OI chg</th>
                <th scope="col" className="hidden px-2 py-2.5 text-right font-medium sm:table-cell">Delta</th>
                <th scope="col" className="hidden px-2 py-2.5 text-right font-medium md:table-cell">Volume</th>
                <th scope="col" className="py-2.5 pl-2 pr-4 text-right font-medium sm:pr-5">Reading</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {[...data[side].series].reverse().map((row) => (
                <tr key={row.time} className="transition-colors hover:bg-surface-2/60">
                  <td className="py-2 pl-4 pr-2 text-muted sm:pl-5">{formatClock(row.time)}</td>
                  <td className="px-2 py-2 text-right">{formatNumber(row.premium)}</td>
                  <td className={`px-2 py-2 text-right ${toneClass(row.oiChange)}`}>{formatSignedCompact(row.oiChange)}</td>
                  <td className="hidden px-2 py-2 text-right text-muted sm:table-cell">{row.delta.toFixed(3)}</td>
                  <td className="hidden px-2 py-2 text-right text-muted md:table-cell">{formatCompact(row.volume)}</td>
                  <td className="py-2 pl-2 pr-4 text-right sm:pr-5">
                    <ActivityBadge activity={row.interpretation} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

function LevelCard({ side, level }: { side: OptionSide; level: HighestOiSide }) {
  const isCe = side === "ce";
  const Icon = isCe ? ShieldAlert : Shield;
  return (
    <Card className={isCe ? "border-danger/30" : "border-success/30"}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className={`grid size-10 place-items-center rounded-xl ${isCe ? "bg-danger/10 text-danger" : "bg-success/10 text-success"}`}>
            <Icon className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-xs font-medium text-muted">{isCe ? "Resistance · highest call OI" : "Support · highest put OI"}</p>
            <p className="text-2xl font-semibold tabular-nums">
              {level.strike} <span className="text-sm text-muted">{side.toUpperCase()}</span>
            </p>
          </div>
        </div>
        <ActivityBadge activity={level.interpretation} />
      </div>

      <p className="mt-3 text-sm">{MEANING[side][level.interpretation]}</p>
      <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
        Last 5 minutes: <ActivityBadge activity={level.lastInterval} />
      </p>

      <dl className="mt-4 grid grid-cols-2 gap-2 text-xs tabular-nums sm:grid-cols-3">
        <Item label="Premium" value={`₹${formatNumber(level.premium)}`} sub={formatSigned(level.premiumChange)} tone={toneClass(level.premiumChange)} />
        <Item label="Open interest" value={formatCompact(level.oi)} sub={`${formatSignedCompact(level.oiChange)} (${formatSigned(level.oiChangePct, "%")})`} tone={toneClass(level.oiChange)} />
        <Item label="Volume" value={formatCompact(level.volume)} />
        <Item label="Delta" value={level.delta.toFixed(3)} />
        <Item label="Gamma" value={level.gamma.toFixed(5)} />
        <Item
          label="Level shifts"
          value={String(Math.max(0, level.shifts.length - 1))}
          sub={level.shifts.length > 1 ? `started at ${level.shifts[0]?.strike}` : "unchanged"}
        />
      </dl>
    </Card>
  );
}

function Item({ label, value, sub, tone = "text-muted" }: { label: string; value: string; sub?: string; tone?: string }) {
  return (
    <div className="rounded-lg bg-surface-2/60 px-2.5 py-2">
      <dt className="text-muted">{label}</dt>
      <dd className="text-sm font-semibold">{value}</dd>
      {sub && <dd className={tone}>{sub}</dd>}
    </div>
  );
}
