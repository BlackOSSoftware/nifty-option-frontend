"use client";

import { Globe, Minus, TrendingDown, TrendingUp } from "lucide-react";
import { formatClock, formatNumber, formatSigned, toneClass } from "@/lib/format";
import { getGlobal, type GlobalData, type GlobalIndicator } from "@/lib/market";
import { CHART_COLORS, LineChart, Sparkline } from "./charts";
import { Card, CardTitle, Legend, SectionPage } from "./market-ui";
import { useMarketData } from "./use-market-data";

const LINE_COLORS = [CHART_COLORS.primary, CHART_COLORS.sky, CHART_COLORS.amber, "var(--danger)", "var(--success)"];

const SENTIMENT = {
  positive: { label: "Positive", className: "bg-success/12 text-success" },
  negative: { label: "Negative", className: "bg-danger/12 text-danger" },
  mixed: { label: "Mixed", className: "bg-surface-2 text-muted" },
};

const EFFECT = {
  supportive: { label: "Supportive", className: "text-success" },
  negative: { label: "Negative", className: "text-danger" },
  neutral: { label: "Neutral", className: "text-muted" },
};

export function GlobalSection() {
  const state = useMarketData(getGlobal);
  return (
    <SectionPage
      section="Section 6"
      title="Global market indicators"
      description="US indices, volatility, crude and the dollar, measured from India's market open, and what they mean for NIFTY."
      state={state}
    >
      {(data) => <GlobalBody data={data} />}
    </SectionPage>
  );
}

function GlobalBody({ data }: { data: GlobalData }) {
  const sentiment = SENTIMENT[data.sentiment];
  const times = data.indicators[0]?.series.map((p) => p.time) ?? [];

  return (
    <>
      <Card className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Globe className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-semibold">Global sentiment</h2>
            <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${sentiment.className}`}>{sentiment.label}</span>
            <span className="text-xs tabular-nums text-muted">Score {formatSigned(data.score).replace(".00", "")} of ±5</span>
          </div>
          <p className="text-sm text-muted">{data.impact}</p>
        </div>
        <p className="text-xs text-muted sm:text-right">
          Since India open
          <br />
          {formatClock(data.indiaOpenTime)} – {formatClock(data.asOfTime)} IST
        </p>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {data.indicators.map((indicator, i) => (
          <IndicatorCard key={indicator.symbol} indicator={indicator} color={LINE_COLORS[i] ?? CHART_COLORS.primary} />
        ))}
      </div>

      <Card>
        <CardTitle title="Move since India's open" subtitle="Percentage change of each indicator from 9:15 AM IST">
          <Legend items={data.indicators.map((ind, i) => ({ label: ind.name, color: LINE_COLORS[i] ?? CHART_COLORS.primary }))} />
        </CardTitle>
        <LineChart
          label="Percentage move of global indicators since India's market open"
          times={times}
          formatLeft={(v) => `${v.toFixed(2)}%`}
          series={data.indicators.map((ind, i) => {
            const base = ind.series[0]?.value || 1;
            return {
              label: ind.name,
              color: LINE_COLORS[i] ?? CHART_COLORS.primary,
              values: ind.series.map((p) => ((p.value - base) / base) * 100),
              format: (v: number) => formatSigned(v, "%"),
            };
          })}
        />
      </Card>

      <p className="text-xs text-muted">
        Rising US indices support NIFTY. A rising VIX, crude oil or dollar index usually weighs on it. Moves under 0.1% count
        as flat.
      </p>
    </>
  );
}

function IndicatorCard({ indicator: ind, color }: { indicator: GlobalIndicator; color: string }) {
  const TrendIcon = ind.trend === "up" ? TrendingUp : ind.trend === "down" ? TrendingDown : Minus;
  const effect = EFFECT[ind.effect];
  const trendForNifty = (ind.trend === "up" ? 1 : ind.trend === "down" ? -1 : 0) * ind.bias;
  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{ind.name}</p>
          <p className="text-xs text-muted">{ind.symbol}</p>
        </div>
        <TrendIcon className={`size-4 shrink-0 ${toneClass(trendForNifty)}`} aria-label={`30-minute trend ${ind.trend}`} />
      </div>
      <p className="mt-2 text-xl font-semibold tabular-nums">{formatNumber(ind.value)}</p>
      <p className={`text-xs tabular-nums ${toneClass(ind.change)}`}>
        {formatSigned(ind.change)} ({formatSigned(ind.changePct, "%")}) vs prev close
      </p>
      <div className="my-3">
        <Sparkline values={ind.series.map((p) => p.value)} color={color} />
      </div>
      <div className="flex items-center justify-between text-xs tabular-nums">
        <span className={toneClass(ind.indiaOpen.change)}>{formatSigned(ind.indiaOpen.changePct, "%")} since 9:15</span>
        <span className={`font-medium ${effect.className}`}>{effect.label}</span>
      </div>
    </Card>
  );
}
