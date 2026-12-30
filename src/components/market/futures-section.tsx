"use client";

import { useState } from "react";
import { formatClock, formatCompact, formatNumber, formatShortDate, formatSigned, formatSignedCompact, toneClass } from "@/lib/format";
import { getFutures, type FuturesBuildup, type FuturesData } from "@/lib/market";
import { Brief, Cell, Cells, Heading, Label, MoveArrow, Panel, TD, TH } from "./analysis-kit";
import { BarChart, CHART_COLORS, LineChart } from "./charts";
import { BuildupBadge, buildupLabel, Legend, SectionPage } from "./market-ui";
import { AnimatedNumber, delay } from "./motion";
import { useMarketData } from "./use-market-data";

const BUILDUP_ORDER: FuturesBuildup[] = ["long_buildup", "short_covering", "short_buildup", "long_unwinding"];
/** Rows are price up then down; columns are OI up then down. */
const MATRIX: FuturesBuildup[] = ["long_buildup", "short_covering", "short_buildup", "long_unwinding"];
const BUILDUP_COLOR: Record<FuturesBuildup, string> = {
  long_buildup: "var(--success)",
  short_covering: CHART_COLORS.sky,
  short_buildup: "var(--danger)",
  long_unwinding: CHART_COLORS.amber,
  neutral: "var(--muted)",
};
const BUILDUP_MEANING: Record<FuturesBuildup, string> = {
  long_buildup: "Fresh longs are being added. Bullish.",
  short_buildup: "Fresh shorts are being added. Bearish.",
  short_covering: "Shorts are exiting and pushing price up. Bullish but weaker than long buildup.",
  long_unwinding: "Longs are exiting and price is slipping. Bearish but weaker than short buildup.",
  neutral: "No clear change in price or OI.",
};
const BUILDUP_SHORT: Record<FuturesBuildup, string> = {
  long_buildup: "Buyers entering",
  short_buildup: "Sellers entering",
  short_covering: "Sellers exiting",
  long_unwinding: "Buyers exiting",
  neutral: "",
};

const signed = (v: number) => formatSigned(v);
const tint = (b: FuturesBuildup, amount: number) => `color-mix(in srgb, ${BUILDUP_COLOR[b]} ${amount}%, transparent)`;
const lower = (b: FuturesBuildup) => buildupLabel(b).toLowerCase();

function briefLines(data: FuturesData): string[] {
  const { change, series, latest, counts } = data;
  const span = data.window === "open" ? `Since ${formatClock(data.baseTime)}` : "In the last 90 minutes";
  const move = (v: number, text: string) => (v === 0 ? "held flat" : `${v > 0 ? "rose" : "fell"} ${text}`);
  const lines = [
    `${span}, futures ${move(change.price, `${formatNumber(Math.abs(change.price))} points`)} and OI ${move(change.oi, formatCompact(Math.abs(change.oi)))}. ${BUILDUP_MEANING[change.buildup]}`,
  ];

  const total = BUILDUP_ORDER.reduce((s, b) => s + counts[b], 0);
  const top = [...BUILDUP_ORDER].sort((a, b) => counts[b] - counts[a])[0];
  if (top && total > 0) lines.push(`${buildupLabel(top)} was the most common pattern, in ${counts[top]} of ${total} five-minute intervals.`);

  const last = series.at(-1);
  if (last && last.buildup !== "neutral") {
    let run = 0;
    for (let i = series.length - 1; i >= 0 && series[i]?.buildup === last.buildup; i--) run++;
    if (run > 1) lines.push(`The latest ${run} intervals in a row, about ${run * 5} minutes, all showed ${lower(last.buildup)}.`);
    else lines.push(`The latest interval, at ${formatClock(last.time)}, showed ${lower(last.buildup)}.`);
  }

  const busiest = series.reduce<(typeof series)[number] | null>((best, s) => (s.volume > (best?.volume ?? 0) ? s : best), null);
  if (busiest) lines.push(`The busiest interval was ${formatClock(busiest.time)}, with ${formatCompact(busiest.volume)} traded and price moving ${formatSigned(busiest.priceChange)}.`);

  if (latest.basis !== 0) {
    lines.push(`Futures ${data.marketOpen ? "are" : "were"} trading ${formatNumber(Math.abs(latest.basis))} points ${latest.basis > 0 ? "above" : "below"} the NIFTY spot.`);
  }
  return lines;
}

export function FuturesSection() {
  const state = useMarketData(getFutures);
  return (
    <SectionPage
      section="Futures positioning"
      title="NIFTY futures analysis"
      description="Futures price against open interest tells you whether fresh positions are long or short."
      state={state}
    >
      {(data) => <FuturesBody data={data} />}
    </SectionPage>
  );
}

function Matrix({ active }: { active: FuturesBuildup }) {
  const axis = "grid place-items-center text-[11px] font-medium text-muted";
  return (
    <div className="grid grid-cols-[auto_1fr_1fr] gap-2">
      <span />
      <span className={axis}>OI ↑</span>
      <span className={axis}>OI ↓</span>
      {[0, 1].map((row) => (
        <div key={row} className="contents">
          <span className={`${axis} pr-1`}>Price {row === 0 ? "↑" : "↓"}</span>
          {MATRIX.slice(row * 2, row * 2 + 2).map((b, i) => {
            const on = b === active;
            return (
              <div
                key={b}
                aria-current={on || undefined}
                style={{ ...delay(150 + (row * 2 + i) * 80), ...(on ? { borderColor: BUILDUP_COLOR[b], background: tint(b, 12) } : {}) }}
                className={`rise-in rounded-lg border px-3 py-3 ${on ? "" : "border-border opacity-60"}`}
              >
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <span className="size-2 shrink-0 rounded-full" style={{ background: BUILDUP_COLOR[b] }} aria-hidden />
                  {buildupLabel(b)}
                </p>
                <p className="mt-1 text-xs text-muted">{on ? "Current reading" : BUILDUP_SHORT[b]}</p>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function FuturesBody({ data }: { data: FuturesData }) {
  const { latest, change, series } = data;
  const times = series.map((s) => s.time);
  const classified = BUILDUP_ORDER.reduce((sum, b) => sum + data.counts[b], 0);
  const totalIntervals = classified || 1;
  const span = data.window === "open" ? "Since market open" : "Last 90 minutes";
  const bullish = data.counts.long_buildup + data.counts.short_covering;

  return (
    <div className="space-y-5 pt-1">
      <Panel>
        <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex flex-col justify-between gap-6 p-5 sm:p-6">
            <div>
              <Label>{data.expiry ? `Futures price · ${formatShortDate(data.expiry)} expiry` : "Futures price"}</Label>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <p className="text-4xl font-bold tracking-tight sm:text-5xl">
                  <AnimatedNumber value={latest.price} from={latest.price - change.price} format={formatNumber} duration={1400} />
                </p>
                <p className={`flex items-center gap-1 text-sm font-semibold tabular-nums ${toneClass(change.price)}`}>
                  <MoveArrow value={change.price} />
                  <AnimatedNumber value={change.price} format={signed} duration={1400} /> ({formatSigned(change.pricePct, "%")})
                </p>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <BuildupBadge buildup={change.buildup} large />
                <span className="text-xs text-muted">{span}</span>
              </div>
            </div>
            <Brief key={data.window} title="Futures brief" lines={briefLines(data)} className="border-t border-border pt-4" />
          </div>
          <div className="flex flex-col justify-center border-t border-border bg-surface-2/30 p-5 sm:p-6 lg:border-l lg:border-t-0">
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h2 className="text-sm font-semibold">Positioning map</h2>
              <p className="text-xs text-muted tabular-nums">
                Price {formatSigned(change.price)} · OI {formatSignedCompact(change.oi)}
              </p>
            </div>
            <Matrix active={change.buildup} />
          </div>
        </div>
        <div className="border-t border-border">
          <Cells className="grid-cols-2 lg:grid-cols-4">
            <Cell
              label="Open interest"
              value={<AnimatedNumber value={latest.oi} format={formatCompact} />}
              sub={`${formatSignedCompact(change.oi)} (${formatSigned(change.oiPct, "%")})`}
              tone={toneClass(change.oi)}
            />
            <Cell label="Volume" value={<AnimatedNumber value={change.volume} format={formatCompact} />} sub={`Day total ${formatCompact(latest.dayVolume)}`} />
            <Cell label={latest.basis < 0 ? "Discount to spot" : "Premium over spot"} value={<AnimatedNumber value={latest.basis} format={signed} />} sub={`Spot ${formatNumber(data.spot)}`} />
            <Cell
              label="Bullish intervals"
              value={classified ? `${((bullish / totalIntervals) * 100).toFixed(0)}%` : "—"}
              sub={`${bullish} of ${classified} intervals`}
            />
          </Cells>
        </div>
      </Panel>

      <Panel wait={150} className="p-5">
        <Heading title="Price vs open interest" subtitle="Futures price (left axis) and OI (right axis), every 5 minutes" className="mb-5">
          <Legend items={[{ label: "Price", color: CHART_COLORS.primary }, { label: "OI", color: CHART_COLORS.amber, dashed: true }]} />
        </Heading>
        <LineChart
          key={data.window}
          animated
          height={280}
          label="Futures price against open interest"
          times={times}
          formatLeft={(v) => v.toFixed(0)}
          formatRight={formatCompact}
          series={[
            { label: "Price", color: CHART_COLORS.primary, values: series.map((s) => s.price), format: formatNumber },
            { label: "OI", color: CHART_COLORS.amber, axis: "right", dashed: true, values: series.map((s) => s.oi) },
          ]}
        />
        {series.length > 1 && (
          <div className="mt-5 border-t border-border pt-4">
            <p className="mb-2 text-xs font-medium text-muted">Buildup in each interval</p>
            <div key={data.window} className="grow-x flex h-5 gap-px overflow-hidden rounded" style={delay(300)}>
              {series.map((s) => (
                <span
                  key={s.time}
                  title={`${formatClock(s.time)} · ${buildupLabel(s.buildup)} · ${formatSigned(s.priceChange)}`}
                  className="min-w-0 flex-1 opacity-80 transition-opacity hover:opacity-100"
                  style={{ background: s.buildup === "neutral" ? "var(--border)" : BUILDUP_COLOR[s.buildup] }}
                />
              ))}
            </div>
            <div className="mt-1.5 flex justify-between text-[11px] text-muted tabular-nums">
              <span>{formatClock(times[0]!)}</span>
              <span>{formatClock(times.at(-1)!)}</span>
            </div>
          </div>
        )}
      </Panel>

      <div className="grid gap-5 lg:grid-cols-5">
        <Panel wait={220} className="p-5 lg:col-span-3">
          <Heading title="Volume per 5 minutes" subtitle="Quantity traded, colored by that interval's buildup" className="mb-5" />
          <BarChart
            key={data.window}
            animated
            label="Futures volume per 5-minute interval"
            categories={times.map(formatClock)}
            format={formatCompact}
            height={230}
            series={[{ label: "Volume", color: CHART_COLORS.primary, values: series.map((s) => s.volume), colors: series.map((s) => BUILDUP_COLOR[s.buildup]) }]}
          />
        </Panel>
        <Panel wait={280} className="flex flex-col p-5 lg:col-span-2">
          <Heading title="Buildup mix" subtitle="How the 5-minute intervals classify" />
          <div className="grow-x mt-5 flex h-3 gap-0.5 overflow-hidden rounded-full bg-surface-2" style={delay(350)} aria-hidden>
            {BUILDUP_ORDER.filter((b) => data.counts[b] > 0).map((b) => (
              <span key={b} style={{ flexGrow: data.counts[b], background: BUILDUP_COLOR[b] }} />
            ))}
          </div>
          <ul className="mt-3 flex flex-1 flex-col justify-around divide-y divide-border/70">
            {BUILDUP_ORDER.map((b) => (
              <li key={b} className="flex items-center gap-3 py-2.5 text-sm tabular-nums">
                <span className="size-2.5 rounded-sm" style={{ background: BUILDUP_COLOR[b] }} aria-hidden />
                <span className="flex-1">{buildupLabel(b)}</span>
                <span className="text-xs text-muted">{data.counts[b]}</span>
                <span className="w-11 text-right font-semibold">{((data.counts[b] / totalIntervals) * 100).toFixed(0)}%</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Log data={data} />
    </div>
  );
}

function Log({ data }: { data: FuturesData }) {
  const [filter, setFilter] = useState<FuturesBuildup | "all">("all");
  const rows = [...data.series].reverse().filter((r) => filter === "all" || r.buildup === filter);
  const maxVolume = Math.max(1, ...data.series.map((s) => s.volume));

  return (
    <Panel wait={320}>
      <Heading title="5-minute log" subtitle="Latest interval first" className="px-4 py-4 sm:px-5">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by buildup">
          {(["all", ...BUILDUP_ORDER] as const).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
                filter === f ? "border-primary/60 bg-primary/10 text-foreground" : "border-border text-muted hover:text-foreground"
              }`}
            >
              {f !== "all" && <span className="size-1.5 rounded-full" style={{ background: BUILDUP_COLOR[f] }} aria-hidden />}
              {f === "all" ? "All" : buildupLabel(f)}
            </button>
          ))}
        </div>
      </Heading>
      <div key={filter} className="max-h-[28rem] overflow-auto border-t border-border">
        <table className="w-full text-sm tabular-nums">
          <thead className="sticky top-0 z-10 bg-surface-2 text-xs text-muted">
            <tr>
              <th scope="col" className={TH}>Time</th>
              <th scope="col" className={TH}>Price</th>
              <th scope="col" className={`hidden sm:table-cell ${TH}`}>Change</th>
              <th scope="col" className={TH}>OI change</th>
              <th scope="col" className={`hidden md:table-cell ${TH}`}>Volume</th>
              <th scope="col" className={TH}>Buildup</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {rows.map((row) => (
              <tr key={row.time} className="transition-colors hover:bg-surface-2/60">
                <td className={`text-muted ${TD}`}>{formatClock(row.time)}</td>
                <td className={`font-medium ${TD}`}>
                  {formatNumber(row.price)}
                  <span className={`block text-xs sm:hidden ${toneClass(row.priceChange)}`}>{formatSigned(row.priceChange)}</span>
                </td>
                <td className={`hidden sm:table-cell ${TD} ${toneClass(row.priceChange)}`}>{formatSigned(row.priceChange)}</td>
                <td className={`${TD} ${toneClass(row.oiChange)}`}>{formatSignedCompact(row.oiChange)}</td>
                <td className={`hidden text-muted md:table-cell ${TD}`}>
                  <span className="inline-flex items-center gap-2">
                    <span className="flex h-1.5 w-20 justify-end overflow-hidden rounded-full bg-surface-2" aria-hidden>
                      <span className="rounded-full bg-primary/60" style={{ width: `${(row.volume / maxVolume) * 100}%` }} />
                    </span>
                    <span className="w-12">{formatCompact(row.volume)}</span>
                  </span>
                </td>
                <td className={TD}>
                  <BuildupBadge buildup={row.buildup} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="py-10 text-center text-sm text-muted">No intervals of this type.</p>}
      </div>
    </Panel>
  );
}
