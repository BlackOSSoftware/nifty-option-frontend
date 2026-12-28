"use client";

import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { formatCompact, formatNumber, formatShortDate, formatSigned, formatSignedCompact, toneClass } from "@/lib/format";
import { getOptionChain, type OptionChainData, type OptionMover } from "@/lib/market";
import { BarChart, CHART_COLORS, LineChart, Sparkline } from "./charts";
import { ActivityBadge, Card, CardTitle, Legend, SectionPage, Stat } from "./market-ui";
import { useMarketData } from "./use-market-data";

export function OptionChainSection() {
  const state = useMarketData(getOptionChain);
  return (
    <SectionPage
      section="Section 2"
      title="Option chain OI analysis"
      description="Where call and put open interest is building or unwinding, and what the premium says about who is behind it."
      state={state}
    >
      {(data) => <OptionChainBody data={data} />}
    </SectionPage>
  );
}

function OptionChainBody({ data }: { data: OptionChainData }) {
  const pcrTone = data.totals.pcr > 1.1 ? "text-success" : data.totals.pcr < 0.9 ? "text-danger" : "";
  const pcrNote = data.totals.pcr > 1.1 ? "Put writers dominate (supportive)" : data.totals.pcr < 0.9 ? "Call writers dominate (capping)" : "Balanced positioning";
  const strikes = data.strikes.map((s) => String(s.strike));
  const times = data.trend.map((t) => t.time);

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="NIFTY spot" value={formatNumber(data.spot)} sub={`ATM ${data.atm} · Expiry ${formatShortDate(data.expiry)}`} />
        <Stat label="Total call OI" value={formatCompact(data.totals.ceOi)} tone="text-danger" sub="Resistance side" />
        <Stat label="Total put OI" value={formatCompact(data.totals.peOi)} tone="text-success" sub="Support side" />
        <Stat label="Put-call ratio" value={data.totals.pcr.toFixed(2)} tone={pcrTone} sub={pcrNote} />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardTitle title="Open interest by strike" subtitle="Highest bars mark the strongest resistance (CE) and support (PE)">
            <Legend items={[{ label: "Call OI", color: CHART_COLORS.ce }, { label: "Put OI", color: CHART_COLORS.pe }]} />
          </CardTitle>
          <BarChart
            label="Call and put open interest by strike"
            categories={strikes}
            highlight={String(data.atm)}
            format={formatCompact}
            series={[
              { label: "Call OI", color: CHART_COLORS.ce, values: data.strikes.map((s) => s.ceOi) },
              { label: "Put OI", color: CHART_COLORS.pe, values: data.strikes.map((s) => s.peOi) },
            ]}
          />
        </Card>
        <Card>
          <CardTitle title="Change in OI by strike" subtitle={data.window === "open" ? "Versus previous day's close" : "Over the last 90 minutes"}>
            <Legend items={[{ label: "Call OI chg", color: CHART_COLORS.ce }, { label: "Put OI chg", color: CHART_COLORS.pe }]} />
          </CardTitle>
          <BarChart
            label="Change in call and put open interest by strike"
            categories={strikes}
            highlight={String(data.atm)}
            format={formatSignedCompact}
            series={[
              { label: "Call OI chg", color: CHART_COLORS.ce, values: data.strikes.map((s) => s.ceOiChange) },
              { label: "Put OI chg", color: CHART_COLORS.pe, values: data.strikes.map((s) => s.peOiChange) },
            ]}
          />
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <MoversTable title="Call OI gainers" subtitle="Strikes adding the most call OI" rows={data.ce.gainers} side="CE" up />
        <MoversTable title="Put OI gainers" subtitle="Strikes adding the most put OI" rows={data.pe.gainers} side="PE" up />
        <MoversTable title="Call OI losers" subtitle="Strikes shedding the most call OI" rows={data.ce.losers} side="CE" />
        <MoversTable title="Put OI losers" subtitle="Strikes shedding the most put OI" rows={data.pe.losers} side="PE" />
      </div>

      <Card>
        <CardTitle title="OI trend" subtitle="Total call vs put open interest, every 5 minutes">
          <Legend items={[{ label: "Call OI", color: CHART_COLORS.ce }, { label: "Put OI", color: CHART_COLORS.pe }]} />
        </CardTitle>
        <LineChart
          label="Total call and put open interest over time"
          times={times}
          formatLeft={formatCompact}
          series={[
            { label: "Call OI", color: CHART_COLORS.ce, values: data.trend.map((t) => t.ceOi) },
            { label: "Put OI", color: CHART_COLORS.pe, values: data.trend.map((t) => t.peOi) },
          ]}
        />
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        {(["ce", "pe"] as const).map((side) => {
          const color = side === "ce" ? CHART_COLORS.ce : CHART_COLORS.pe;
          const name = side.toUpperCase();
          const series = data.premiumVsOi.series;
          return (
            <Card key={side}>
              <CardTitle title={`Premium vs OI · ${data.premiumVsOi.strike} ${name}`} subtitle="Premium (left axis) against open interest (right axis)">
                <Legend items={[{ label: "Premium", color }, { label: "OI", color: CHART_COLORS.primary, dashed: true }]} />
              </CardTitle>
              <LineChart
                label={`${name} premium against open interest at the ATM strike`}
                times={series.map((p) => p.time)}
                height={220}
                formatLeft={(v) => `₹${v.toFixed(0)}`}
                formatRight={formatCompact}
                series={[
                  {
                    label: "Premium",
                    color,
                    values: series.map((p) => (side === "ce" ? p.ceLtp : p.peLtp)),
                    format: (v) => `₹${formatNumber(v)}`,
                  },
                  { label: "OI", color: CHART_COLORS.primary, axis: "right", dashed: true, values: series.map((p) => (side === "ce" ? p.ceOi : p.peOi)) },
                ]}
              />
            </Card>
          );
        })}
      </div>

      <p className="text-xs text-muted">
        OI ↑ with premium ↓ is writing, OI ↑ with premium ↑ is buying, OI ↓ with premium ↑ is short covering, and OI ↓ with
        premium ↓ is long unwinding.
      </p>
    </>
  );
}

function MoversTable({ title, subtitle, rows, side, up = false }: { title: string; subtitle: string; rows: OptionMover[]; side: "CE" | "PE"; up?: boolean }) {
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  const color = side === "CE" ? CHART_COLORS.ce : CHART_COLORS.pe;
  return (
    <Card flush>
      <div className="flex items-center gap-3 border-b border-border px-4 py-3.5 sm:px-5">
        <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${up ? "bg-primary/10 text-primary" : "bg-surface-2 text-muted"}`}>
          <Icon className="size-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold">{title}</h2>
          <p className="truncate text-xs text-muted">{subtitle}</p>
        </div>
      </div>
      {rows.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted">No strikes in this group right now.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th scope="col" className="py-2.5 pl-4 pr-2 font-medium sm:pl-5">Strike</th>
                <th scope="col" className="px-2 py-2.5 text-right font-medium">Premium</th>
                <th scope="col" className="px-2 py-2.5 text-right font-medium">OI chg</th>
                <th scope="col" className="hidden px-2 py-2.5 text-right font-medium sm:table-cell">OI</th>
                <th scope="col" className="hidden w-24 px-2 py-2.5 font-medium md:table-cell">Trend</th>
                <th scope="col" className="py-2.5 pl-2 pr-4 text-right font-medium sm:pr-5">Reading</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => (
                <tr key={row.strike} className="transition-colors hover:bg-surface-2/60">
                  <td className="py-2.5 pl-4 pr-2 font-medium sm:pl-5">
                    {row.strike} <span className="text-xs text-muted">{side}</span>
                  </td>
                  <td className="px-2 py-2.5 text-right">
                    <p>{formatNumber(row.ltp)}</p>
                    <p className={`text-xs ${toneClass(row.priceChange)}`}>
                      {formatSigned(row.priceChange)} ({formatSigned(row.priceChangePct, "%")})
                    </p>
                  </td>
                  <td className={`px-2 py-2.5 text-right font-medium ${toneClass(row.oiChange)}`}>
                    <p>{formatSignedCompact(row.oiChange)}</p>
                    <p className="text-xs font-normal">{formatSigned(row.oiChangePct, "%")}</p>
                  </td>
                  <td className="hidden px-2 py-2.5 text-right text-muted sm:table-cell">{formatCompact(row.oi)}</td>
                  <td className="hidden px-2 py-2.5 md:table-cell">
                    <Sparkline values={row.series.map((p) => p.oi)} color={color} height={28} />
                  </td>
                  <td className="py-2.5 pl-2 pr-4 text-right sm:pr-5">
                    <ActivityBadge activity={row.interpretation} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
