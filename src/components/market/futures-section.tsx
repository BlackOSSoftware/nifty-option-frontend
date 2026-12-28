"use client";

import { formatClock, formatCompact, formatNumber, formatSigned, formatSignedCompact, toneClass } from "@/lib/format";
import { getFutures, type FuturesBuildup, type FuturesData } from "@/lib/market";
import { BarChart, CHART_COLORS, LineChart } from "./charts";
import { BuildupBadge, buildupLabel, Card, CardTitle, Legend, SectionPage, Stat } from "./market-ui";
import { useMarketData } from "./use-market-data";

const BUILDUP_ORDER: FuturesBuildup[] = ["long_buildup", "short_covering", "short_buildup", "long_unwinding"];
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

export function FuturesSection() {
  const state = useMarketData(getFutures);
  return (
    <SectionPage
      section="Section 3"
      title="NIFTY futures analysis"
      description="Futures price against open interest tells you whether fresh positions are long or short."
      state={state}
    >
      {(data) => <FuturesBody data={data} />}
    </SectionPage>
  );
}

function FuturesBody({ data }: { data: FuturesData }) {
  const { latest, change, series } = data;
  const times = series.map((s) => s.time);
  const totalIntervals = BUILDUP_ORDER.reduce((sum, b) => sum + data.counts[b], 0) || 1;

  return (
    <>
      <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted">{data.window === "open" ? "Since market open" : "Last 90 minutes"}</p>
          <div className="flex flex-wrap items-center gap-2">
            <BuildupBadge buildup={change.buildup} large />
            <span className="text-sm text-muted">{BUILDUP_MEANING[change.buildup]}</span>
          </div>
        </div>
        <p className="text-xs text-muted sm:text-right">
          Price {formatSigned(change.price)} · OI {formatSignedCompact(change.oi)}
        </p>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat
          label="Futures price"
          value={formatNumber(latest.price)}
          sub={<span className={toneClass(change.price)}>{formatSigned(change.price)} ({formatSigned(change.pricePct, "%")})</span>}
        />
        <Stat
          label="Open interest"
          value={formatCompact(latest.oi)}
          sub={<span className={toneClass(change.oi)}>{formatSignedCompact(change.oi)} ({formatSigned(change.oiPct, "%")})</span>}
        />
        <Stat label="Volume" value={formatCompact(change.volume)} sub={`Day total ${formatCompact(latest.dayVolume)}`} />
        <Stat label="Premium over spot" value={formatSigned(latest.basis)} sub={`Spot ${formatNumber(data.spot)}`} />
      </div>

      <Card>
        <CardTitle title="Price vs open interest" subtitle="Futures price (left axis) and OI (right axis), every 5 minutes">
          <Legend items={[{ label: "Price", color: CHART_COLORS.primary }, { label: "OI", color: CHART_COLORS.amber, dashed: true }]} />
        </CardTitle>
        <LineChart
          label="Futures price against open interest"
          times={times}
          formatLeft={(v) => v.toFixed(0)}
          formatRight={formatCompact}
          series={[
            { label: "Price", color: CHART_COLORS.primary, values: series.map((s) => s.price), format: formatNumber },
            { label: "OI", color: CHART_COLORS.amber, axis: "right", dashed: true, values: series.map((s) => s.oi) },
          ]}
        />
      </Card>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardTitle title="Volume per 5 minutes" subtitle="Contracts traded in each interval" />
          <BarChart
            label="Futures volume per 5-minute interval"
            categories={times.map(formatClock)}
            format={formatCompact}
            height={220}
            series={[{ label: "Volume", color: CHART_COLORS.primary, values: series.map((s) => s.volume) }]}
          />
        </Card>
        <Card className="lg:col-span-2">
          <CardTitle title="Buildup mix" subtitle="How the 5-minute intervals classify" />
          <ul className="space-y-3">
            {BUILDUP_ORDER.map((b) => {
              const share = (data.counts[b] / totalIntervals) * 100;
              return (
                <li key={b} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">{buildupLabel(b)}</span>
                    <span className="tabular-nums text-muted">
                      {data.counts[b]} · {share.toFixed(0)}%
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                    <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${share}%`, background: BUILDUP_COLOR[b] }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <Card flush>
        <div className="border-b border-border px-4 py-3.5 sm:px-5">
          <h2 className="text-sm font-semibold">5-minute log</h2>
          <p className="text-xs text-muted">Latest interval first</p>
        </div>
        <div className="max-h-[28rem] overflow-auto">
          <table className="w-full text-sm tabular-nums">
            <thead className="sticky top-0 bg-surface">
              <tr className="text-left text-xs text-muted">
                <th scope="col" className="py-2.5 pl-4 pr-2 font-medium sm:pl-5">Time</th>
                <th scope="col" className="px-2 py-2.5 text-right font-medium">Price</th>
                <th scope="col" className="px-2 py-2.5 text-right font-medium">Chg</th>
                <th scope="col" className="hidden px-2 py-2.5 text-right font-medium sm:table-cell">OI chg</th>
                <th scope="col" className="hidden px-2 py-2.5 text-right font-medium md:table-cell">Volume</th>
                <th scope="col" className="py-2.5 pl-2 pr-4 text-right font-medium sm:pr-5">Buildup</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {[...series].reverse().map((row) => (
                <tr key={row.time} className="transition-colors hover:bg-surface-2/60">
                  <td className="py-2 pl-4 pr-2 text-muted sm:pl-5">{formatClock(row.time)}</td>
                  <td className="px-2 py-2 text-right">{formatNumber(row.price)}</td>
                  <td className={`px-2 py-2 text-right ${toneClass(row.priceChange)}`}>{formatSigned(row.priceChange)}</td>
                  <td className={`hidden px-2 py-2 text-right sm:table-cell ${toneClass(row.oiChange)}`}>{formatSignedCompact(row.oiChange)}</td>
                  <td className="hidden px-2 py-2 text-right text-muted md:table-cell">{formatCompact(row.volume)}</td>
                  <td className="py-2 pl-2 pr-4 text-right sm:pr-5">
                    <BuildupBadge buildup={row.buildup} />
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
