"use client";

import { ArrowDown, ArrowUp, Info, Minus, Scale, TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import type { ConstituentRow, ConstituentsSnapshot } from "@/lib/api";
import { formatNumber, formatSigned, toneClass } from "@/lib/format";
import { MarketBrief } from "./market-brief";
import { SectionPage } from "./market-ui";
import { AnimatedNumber, delay, FlashValue } from "./motion";
import { useConstituents } from "./use-constituents";

const IMPACT_ROWS_PER_SIDE = 8;

const BIAS: Record<ConstituentsSnapshot["bias"], { label: string; className: string; icon: LucideIcon }> = {
  bullish: { label: "Bullish", className: "bg-success/15 text-success", icon: TrendingUp },
  bearish: { label: "Bearish", className: "bg-danger/15 text-danger", icon: TrendingDown },
  neutral: { label: "Neutral", className: "bg-surface-2 text-muted", icon: Minus },
};

const whole = (v: number) => String(Math.round(v));
const oneDp = (v: number) => `${v.toFixed(1)}%`;
const signed = (v: number) => formatSigned(v);
const pts = (v: number) => `${Math.abs(v).toFixed(Math.abs(v) >= 10 ? 0 : 1)} points`;

function Panel({ children, className = "", wait = 0 }: { children: ReactNode; className?: string; wait?: number }) {
  return (
    <div style={delay(wait)} className={`rise-in min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm ${className}`}>
      {children}
    </div>
  );
}

function PanelHeader({ icon, tone, title, subtitle }: { icon: ReactNode; tone: string; title: string; subtitle: string }) {
  return (
    <div className="flex items-center gap-3 px-5 pb-4 pt-5 sm:px-6">
      <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${tone}`}>{icon}</span>
      <div className="min-w-0">
        <h2 className="text-base font-semibold leading-tight">{title}</h2>
        <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
      </div>
    </div>
  );
}

export function ConstituentsSection() {
  const state = useConstituents();
  return (
    <SectionPage
      section="Market pulse"
      title="NIFTY 50 constituents"
      description="Which stocks are moving NIFTY today, and by how much."
      state={state}
    >
      {(data) => (
        <div className="space-y-6 pt-2">
          <Ticker stocks={data.stocks} />
          <Hero data={data} />
          <Breadth data={data} />
          <div className="grid gap-6 xl:grid-cols-2">
            <MoversTable title="Top gainers" subtitle="Advancing stocks, heaviest first" rows={data.gainers} up wait={250} />
            <MoversTable title="Top losers" subtitle="Declining stocks, heaviest first" rows={data.losers} up={false} wait={320} />
          </div>
          <ImpactChart stocks={data.stocks} />
          <Footnote data={data} />
        </div>
      )}
    </SectionPage>
  );
}

function Ticker({ stocks }: { stocks: ConstituentRow[] }) {
  const items = [...stocks].sort((a, b) => b.weight - a.weight).slice(0, 20);
  if (items.length === 0) return null;
  return (
    <div
      aria-hidden
      className="ticker overflow-hidden rounded-xl border border-border bg-surface py-2.5 [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]"
    >
      <div className="ticker-track flex w-max">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0">
            {items.map((s) => (
              <span key={s.symbol} className="flex items-center gap-2 whitespace-nowrap px-5 text-xs tabular-nums">
                <span className="font-semibold">{s.symbol}</span>
                <span className="text-muted">{formatNumber(s.ltp)}</span>
                <span className={`font-medium ${toneClass(s.changePct)}`}>
                  {s.changePct >= 0 ? "▲" : "▼"} {Math.abs(s.changePct).toFixed(2)}%
                </span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Plain-language observations about the session, most important first. */
function briefLines(data: ConstituentsSnapshot): string[] {
  const { index, breadth, stocks } = data;
  const live = data.marketOpen;
  const total = breadth.advances + breadth.declines + breadth.unchanged;
  const lines: string[] = [];

  const move = `${pts(index.change)} (${Math.abs(index.changePct).toFixed(2)}%)`;
  const lead = live ? "NIFTY is" : "NIFTY closed";
  lines.push(
    index.change === 0
      ? `${lead} flat at ${formatNumber(index.ltp)}.`
      : `${lead} ${index.change > 0 ? "up" : "down"} ${move}, with ${breadth.advances} of ${total} stocks in the green.`,
  );

  const top = stocks[0];
  const bottom = stocks.at(-1);
  const puller = top && top.contribution > 0 ? top : null;
  const dragger = bottom && bottom.contribution < 0 ? bottom : null;
  const drag = dragger && `${dragger.name} ${live ? "is the" : "was the"} biggest drag, taking ${pts(dragger.contribution)} off the index.`;
  const pull = puller && `${puller.name} ${live ? "is leading" : "led"} the support, adding ${pts(puller.contribution)} to the index.`;
  for (const line of index.change < 0 ? [drag, pull] : [pull, drag]) if (line) lines.push(line);

  const weight = breadth.advanceWeight + breadth.declineWeight;
  if (weight > 0 && total > 0) {
    const upShare = (breadth.advanceWeight / weight) * 100;
    const countShare = (breadth.advances / total) * 100;
    if (countShare - upShare > 8) {
      lines.push(`Heavyweights ${live ? "are" : "were"} weaker than the rest: only ${upShare.toFixed(0)}% of the index weight ${live ? "is" : "was"} rising.`);
    } else if (upShare - countShare > 8) {
      lines.push(`Heavyweights ${live ? "are carrying" : "carried"} the market, with ${upShare.toFixed(0)}% of the index weight rising.`);
    } else {
      lines.push(`${upShare.toFixed(0)}% of the index weight ${live ? "is" : "was"} on the upside, in line with the overall breadth.`);
    }
  }

  const side = data.netContribution < 0 ? -1 : 1;
  const movers = stocks.filter((s) => s.contribution * side > 0).sort((a, b) => (b.contribution - a.contribution) * side);
  const gross = movers.reduce((sum, s) => sum + Math.abs(s.contribution), 0);
  const [a, b] = movers;
  if (a && b && gross > 0) {
    const share = Math.round(((Math.abs(a.contribution) + Math.abs(b.contribution)) / gross) * 100);
    if (share >= 30) {
      lines.push(`${a.symbol} and ${b.symbol} together account for ${share}% of all points ${side < 0 ? "lost" : "gained"}.`);
    }
  }
  return lines;
}

function Hero({ data }: { data: ConstituentsSnapshot }) {
  const { index } = data;
  const up = index.change >= 0;
  const Trend = up ? TrendingUp : TrendingDown;
  const bias = BIAS[data.bias];
  const BiasIcon = bias.icon;

  return (
    <Panel className="grid md:grid-cols-2">
      <div className={`relative isolate flex flex-col justify-between gap-6 bg-gradient-to-br to-transparent p-6 sm:p-8 ${up ? "from-success/15" : "from-danger/15"}`}>
        <Trend aria-hidden strokeWidth={1} className={`absolute -bottom-6 -right-4 -z-10 size-44 opacity-[0.07] ${toneClass(index.change)}`} />
        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium text-muted">NIFTY 50</p>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${bias.className}`}>
              <BiasIcon className="size-3.5" aria-hidden />
              {bias.label}
            </span>
          </div>
          <p className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
            <AnimatedNumber value={index.ltp} from={index.prevClose} format={formatNumber} duration={1400} />
          </p>
          <p className={`mt-3 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-sm font-semibold tabular-nums ${up ? "bg-success/12" : "bg-danger/12"} ${toneClass(index.change)}`}>
            <Trend className="size-4" aria-hidden />
            <AnimatedNumber value={index.change} format={signed} duration={1400} />
            <span>({formatSigned(index.changePct, "%")})</span>
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-4 border-t border-border pt-4">
          <div>
            <dt className="text-xs text-muted">Previous close</dt>
            <dd className="mt-1 text-sm font-semibold tabular-nums">{formatNumber(index.prevClose)}</dd>
          </div>
          <div title="Sum of every constituent's point contribution to NIFTY">
            <dt className="text-xs text-muted">Net impact of stocks</dt>
            <dd className={`mt-1 text-sm font-semibold ${toneClass(data.netContribution)}`}>
              <AnimatedNumber value={data.netContribution} format={signed} /> pts
            </dd>
          </div>
        </dl>
      </div>
      <div className="grid border-t border-border md:border-l md:border-t-0">
        <MarketBrief lines={briefLines(data)} live={data.marketOpen} />
      </div>
    </Panel>
  );
}

function Breadth({ data }: { data: ConstituentsSnapshot }) {
  const { breadth, stocks } = data;
  const totalWeight = breadth.advanceWeight + breadth.declineWeight;
  const upPct = totalWeight === 0 ? 50 : (breadth.advanceWeight / totalWeight) * 100;
  const byWeight = [...stocks].sort((a, b) => Math.sign(b.change) - Math.sign(a.change) || b.weight - a.weight);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Panel wait={100} className="p-5 sm:p-6">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold">Market breadth</h2>
          <p className="text-xs text-muted">One dot per stock</p>
        </div>
        <div className="mt-4 flex items-end justify-between">
          <p className="text-3xl font-semibold tracking-tight text-success">
            <AnimatedNumber value={breadth.advances} format={whole} />
            <span className="ml-2 text-xs font-medium text-muted">advancing</span>
          </p>
          <p className="text-3xl font-semibold tracking-tight text-danger">
            <span className="mr-2 text-xs font-medium text-muted">declining</span>
            <AnimatedNumber value={breadth.declines} format={whole} />
          </p>
        </div>
        <div className="mt-4 grid grid-cols-[repeat(25,minmax(0,1fr))] gap-1" role="img" aria-label={`${breadth.advances} advancing, ${breadth.declines} declining`}>
          {stocks.map((s, i) => (
            <span
              key={s.symbol}
              title={`${s.symbol} ${formatSigned(s.changePct, "%")}`}
              style={delay(200 + i * 15)}
              className={`pop-in aspect-square rounded-full transition-transform hover:scale-150 ${s.change > 0 ? "bg-success" : s.change < 0 ? "bg-danger" : "bg-muted/50"}`}
            />
          ))}
        </div>
        {breadth.unchanged > 0 && <p className="mt-2 text-xs text-muted">{breadth.unchanged} unchanged</p>}
      </Panel>

      <Panel wait={170} className="p-5 sm:p-6">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold">Weighted breadth</h2>
          <p className="text-xs text-muted">Sized by index weight</p>
        </div>
        <div className="mt-4 flex items-end justify-between">
          <p className="text-3xl font-semibold tracking-tight text-success">
            {totalWeight === 0 ? "—" : <AnimatedNumber value={upPct} format={oneDp} />}
            <span className="ml-2 text-xs font-medium text-muted">up</span>
          </p>
          <p className="text-3xl font-semibold tracking-tight text-danger">
            <span className="mr-2 text-xs font-medium text-muted">down</span>
            {totalWeight === 0 ? "—" : <AnimatedNumber value={100 - upPct} format={oneDp} />}
          </p>
        </div>
        <div
          style={delay(250)}
          className="grow-x mt-4 flex h-7 gap-px overflow-hidden rounded-lg"
          role="img"
          aria-label={`${breadth.advanceWeight}% of index weight advancing, ${breadth.declineWeight}% declining`}
        >
          {byWeight.map((s) => (
            <span
              key={s.symbol}
              title={`${s.symbol} · ${s.weight.toFixed(1)}% weight · ${formatSigned(s.changePct, "%")}`}
              style={{ flexGrow: s.weight, flexBasis: 0, opacity: 0.55 + Math.min(0.45, Math.abs(s.changePct) / 4) }}
              className={`min-w-px transition-[filter] hover:brightness-125 ${s.change > 0 ? "bg-success" : s.change < 0 ? "bg-danger" : "bg-muted"}`}
            />
          ))}
        </div>
      </Panel>
    </div>
  );
}

function MoverIcon({ up }: { up: boolean }) {
  const Arrow = up ? ArrowUp : ArrowDown;
  return <Arrow className="mover-arrow size-5" strokeWidth={2.5} style={{ "--dir": up ? -1 : 1 } as CSSProperties} aria-hidden />;
}

function MoversTable({ title, subtitle, rows, up, wait }: { title: string; subtitle: string; rows: ConstituentRow[]; up: boolean; wait: number }) {
  const tone = up ? "bg-success/12 text-success" : "bg-danger/12 text-danger";
  const maxWeight = Math.max(1, ...rows.map((r) => r.weight));

  return (
    <div
      style={delay(wait)}
      className={`rise-in min-w-0 overflow-hidden rounded-2xl border-[1.5px] bg-surface ring-4 ${up ? "border-success/45 ring-success/[0.07]" : "border-danger/45 ring-danger/[0.07]"}`}
    >
      <PanelHeader icon={<MoverIcon up={up} />} tone={tone} title={title} subtitle={subtitle} />
      {rows.length === 0 ? (
        <p className="border-t border-border px-5 py-12 text-center text-sm text-muted">No {up ? "advancing" : "declining"} stocks right now.</p>
      ) : (
        <table className="w-full table-fixed text-sm tabular-nums">
          <thead className="bg-surface-2/50 text-xs text-muted">
            <tr>
              <th scope="col" className="py-2.5 pl-5 pr-2 text-left font-medium sm:pl-6">Stock</th>
              <th scope="col" className="hidden w-14 px-2 py-2.5 text-left font-medium sm:table-cell">Weight</th>
              <th scope="col" className="w-24 px-2 py-2.5 text-right font-medium">Price</th>
              <th scope="col" className="w-24 py-2.5 pl-2 pr-4 text-right font-medium sm:w-20 sm:pr-2">Change</th>
              <th scope="col" className="hidden w-24 py-2.5 pl-2 pr-6 text-right font-medium sm:table-cell">Impact</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {rows.map((row, i) => (
              <tr key={row.symbol} style={delay(wait + 100 + i * 40)} className="rise-in group transition-colors hover:bg-surface-2/60">
                <td className="py-3 pl-5 pr-2 sm:pl-6">
                  <div className="flex items-center gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold transition-colors group-hover:text-primary">{row.symbol}</p>
                      <p className="truncate text-xs text-muted" title={row.name}>{row.name}</p>
                    </div>
                  </div>
                </td>
                <td className="hidden px-2 py-3 sm:table-cell">
                  <p className="text-xs text-muted">{row.weight.toFixed(1)}%</p>
                  <div className="mt-1 h-1 rounded-full bg-surface-2">
                    <div className="grow-x h-full rounded-full bg-primary/70" style={{ ...delay(wait + 200 + i * 40), width: `${(row.weight / maxWeight) * 100}%` }} />
                  </div>
                </td>
                <td className="px-2 py-3 text-right">
                  <p className="font-medium">
                    <FlashValue value={row.ltp} format={formatNumber} />
                  </p>
                  <p className={`text-xs ${toneClass(row.change)}`}>{formatSigned(row.change)}</p>
                </td>
                <td className="py-3 pl-2 pr-4 text-right sm:pr-2">
                  <span className={`inline-block rounded-md px-1.5 py-1 text-xs font-semibold ${tone}`}>{formatSigned(row.changePct, "%")}</span>
                </td>
                <td className={`hidden py-3 pl-2 pr-6 text-right font-semibold sm:table-cell ${toneClass(row.contribution)}`}>
                  {formatSigned(row.contribution)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function ImpactChart({ stocks }: { stocks: ConstituentRow[] }) {
  const positive = stocks.filter((s) => s.contribution > 0);
  const negative = stocks.filter((s) => s.contribution < 0).reverse();
  const sum = (rows: ConstituentRow[]) => rows.reduce((t, s) => t + s.contribution, 0);
  const pullers = positive.slice(0, IMPACT_ROWS_PER_SIDE);
  const draggers = negative.slice(0, IMPACT_ROWS_PER_SIDE);
  const max = Math.max(1, ...[...pullers, ...draggers].map((s) => Math.abs(s.contribution)));

  return (
    <Panel wait={350}>
      <PanelHeader icon={<Scale className="size-[18px]" aria-hidden />} tone="bg-primary/12 text-primary" title="Index impact" subtitle="Points each stock adds to or takes from NIFTY" />
      {pullers.length + draggers.length === 0 ? (
        <p className="border-t border-border py-12 text-center text-sm text-muted">No price movement yet.</p>
      ) : (
        <div className="grid border-t border-border md:grid-cols-2 md:divide-x md:divide-border">
          <ImpactList title="Pulling up" total={sum(positive)} rows={pullers} max={max} up />
          <ImpactList title="Dragging down" total={sum(negative)} rows={draggers} max={max} up={false} />
        </div>
      )}
    </Panel>
  );
}

function ImpactList({ title, total, rows, max, up }: { title: string; total: number; rows: ConstituentRow[]; max: number; up: boolean }) {
  return (
    <div className={`p-5 sm:p-6 ${up ? "" : "border-t border-border md:border-t-0"}`}>
      <div className="mb-4 flex items-baseline justify-between">
        <h3 className="text-sm font-medium">{title}</h3>
        <p className={`text-lg font-semibold ${up ? "text-success" : "text-danger"}`}>
          <AnimatedNumber value={total} format={signed} />
          <span className="ml-1 text-xs font-medium text-muted">pts total</span>
        </p>
      </div>
      {rows.length === 0 && <p className="py-6 text-center text-sm text-muted">None right now.</p>}
      <ul className="space-y-1">
        {rows.map((s, i) => (
          <li
            key={s.symbol}
            title={`${s.name} · ${formatSigned(s.changePct, "%")} · ${s.weight.toFixed(1)}% weight`}
            className="-mx-2 grid grid-cols-[6.5rem_1fr_3.75rem] items-center gap-3 rounded-lg px-2 py-1.5 text-xs transition-colors hover:bg-surface-2/70"
          >
            <span className="truncate font-medium">{s.symbol}</span>
            <span className="h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden>
              <span
                className={`grow-x block h-full rounded-full transition-[width] duration-700 ${up ? "bg-gradient-to-r from-success/50 to-success" : "bg-gradient-to-r from-danger/50 to-danger"}`}
                style={{ ...delay(400 + i * 60), width: `${Math.max(1.5, (Math.abs(s.contribution) / max) * 100)}%` }}
              />
            </span>
            <span className={`text-right font-semibold tabular-nums ${toneClass(s.contribution)}`}>{formatSigned(s.contribution)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Footnote({ data }: { data: ConstituentsSnapshot }) {
  const [year, month] = data.weightsAsOf.split("-");
  const asOf = new Date(Number(year), Number(month) - 1).toLocaleString("en-IN", { month: "short", year: "numeric" });
  return (
    <div className="flex gap-2 px-1 text-xs leading-relaxed text-muted">
      <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <div className="space-y-1">
        <p>
          Impact = weight × change % × NIFTY previous close. Weights are from NSE Indices ({asOf}) and should be refreshed
          monthly.
        </p>
        {data.missing.length > 0 && <p>No quote received for: {data.missing.join(", ")}.</p>}
      </div>
    </div>
  );
}
