"use client";

import { useState } from "react";
import { formatClock, formatCompact, formatNumber, formatShortDate, formatSigned, formatSignedCompact, toneClass } from "@/lib/format";
import { getHighestOi, type HighestOiData, type HighestOiSide, type OptionActivity, type OptionSide } from "@/lib/market";
import { Brief, Cell, Cells, Heading, Label, MoveArrow, Panel, TD, TH } from "./analysis-kit";
import { CHART_COLORS, LineChart } from "./charts";
import { ActivityBadge, Legend, SectionPage, Segmented } from "./market-ui";
import { AnimatedNumber, delay, FlashValue } from "./motion";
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

const LEVEL = {
  ce: { name: "Resistance", kind: "Highest call OI", color: CHART_COLORS.ce, text: "text-danger", soft: "bg-danger/12 text-danger", line: "border-danger/50", bar: "bg-danger" },
  pe: { name: "Support", kind: "Highest put OI", color: CHART_COLORS.pe, text: "text-success", soft: "bg-success/12 text-success", line: "border-success/50", bar: "bg-success" },
};

const rupees = (v: number) => `₹${formatNumber(v)}`;
const gap = (a: number, b: number) => `${Math.round(Math.abs(a - b))} pts`;

function briefLines({ ce, pe, spot, marketOpen }: HighestOiData): string[] {
  const is = marketOpen ? "is" : "closed";
  const gap = (a: number, b: number) => `${Math.round(Math.abs(a - b))} points`;
  const range = ce.strike - pe.strike;
  const lines: string[] = [];
  if (spot > ce.strike) lines.push(`NIFTY ${is} ${gap(spot, ce.strike)} above the highest call OI at ${ce.strike}. That is a breakout unless call writers return.`);
  else if (spot < pe.strike) lines.push(`NIFTY ${is} ${gap(spot, pe.strike)} below the highest put OI at ${pe.strike}. That is a breakdown unless put writers return.`);
  else lines.push(`NIFTY ${is} inside a ${range}-point range, ${gap(spot, pe.strike)} above support and ${gap(spot, ce.strike)} below resistance.`);

  lines.push(`At resistance ${ce.strike}: ${MEANING.ce[ce.interpretation]}`);
  lines.push(`At support ${pe.strike}: ${MEANING.pe[pe.interpretation]}`);

  for (const side of ["ce", "pe"] as const) {
    const { shifts, strike } = side === "ce" ? ce : pe;
    const [first, last] = [shifts[0], shifts.at(-1)];
    if (first && last && shifts.length > 1) {
      const n = shifts.length - 1;
      lines.push(
        first.strike === strike
          ? `${LEVEL[side].name} shifted ${n} time${n > 1 ? "s" : ""} but came back to ${strike} at ${formatClock(last.time)}.`
          : `${LEVEL[side].name} moved ${strike > first.strike ? "up" : "down"} from ${first.strike} to ${strike}, most recently at ${formatClock(last.time)}.`,
      );
    }
  }
  return lines;
}

export function HighestOiSection() {
  const state = useMarketData(getHighestOi);
  return (
    <SectionPage
      section="Key levels"
      title="Highest OI strikes"
      description="The call strike with the most OI is the market's resistance; the put strike with the most OI is its support."
      state={state}
    >
      {(data) => <HighestOiBody data={data} />}
    </SectionPage>
  );
}

/** Vertical price ladder with resistance, spot and support in their true order. */
function Ladder({ data }: { data: HighestOiData }) {
  const rungs = [
    { id: "ce", price: data.ce.strike, label: "Resistance", note: `${formatCompact(data.ce.oi)} call OI`, style: LEVEL.ce },
    { id: "pe", price: data.pe.strike, label: "Support", note: `${formatCompact(data.pe.oi)} put OI`, style: LEVEL.pe },
    { id: "spot", price: data.spot, label: "NIFTY spot", note: "", style: null },
  ].sort((a, b) => b.price - a.price);

  return (
    <ol className="relative">
      <span aria-hidden className="absolute bottom-5 left-[7px] top-5 w-0.5 bg-gradient-to-b from-danger/60 via-border to-success/60" />
      {rungs.map((r, i) => (
        <li key={r.id} style={delay(150 + i * 120)} className="rise-in">
          {i > 0 && (
            <p className="py-2 pl-8 text-[11px] text-muted tabular-nums">{gap(rungs[i - 1]!.price, r.price)}</p>
          )}
          <div className="relative flex items-center gap-4">
            <span className={`relative size-4 shrink-0 rounded-full border-[3px] border-surface ${r.style ? r.style.bar : "bg-primary"}`} aria-hidden />
            <div className={`flex min-w-0 flex-1 items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 tabular-nums ${r.style ? r.style.line : "border-primary/50 bg-primary/10"}`}>
              <div>
                <p className="text-xs text-muted">{r.label}</p>
                <p className={`text-lg font-semibold leading-tight ${r.style?.text ?? ""}`}>
                  {r.style ? r.price : <AnimatedNumber value={data.spot} from={data.spot * 0.995} format={formatNumber} />}
                </p>
              </div>
              {r.note && <p className="text-right text-xs text-muted">{r.note}</p>}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

function HighestOiBody({ data }: { data: HighestOiData }) {
  const [side, setSide] = useState<OptionSide>("ce");
  const range = data.ce.strike - data.pe.strike;
  const status =
    data.spot > data.ce.strike
      ? { text: "Above resistance", className: "bg-success/12 text-success" }
      : data.spot < data.pe.strike
        ? { text: "Below support", className: "bg-danger/12 text-danger" }
        : { text: "Inside the range", className: "bg-surface-2 text-muted" };
  const maxOi = Math.max(1, data.ce.oi, data.pe.oi);

  return (
    <div className="space-y-5 pt-1">
      <div className="grid items-start gap-5 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <Panel className="flex flex-col p-5 lg:sticky lg:top-6">
          <div className="mb-5 flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold">Price ladder</h2>
            <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${status.className}`}>{status.text}</span>
          </div>
          <Ladder data={data} />
          <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4 text-sm tabular-nums">
            <div>
              <dt className="text-xs text-muted">Range width</dt>
              <dd className="mt-0.5 font-semibold">{range > 0 ? `${range} pts` : "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Expiry</dt>
              <dd className="mt-0.5 font-semibold">{formatShortDate(data.expiry)}</dd>
            </div>
          </dl>
          <div className="mt-5">
            <Label>Call vs put wall</Label>
            {(["ce", "pe"] as const).map((s) => (
              <div key={s} className="mt-2.5 flex items-center gap-2 text-xs tabular-nums">
                <span className="w-6 font-medium text-muted">{s.toUpperCase()}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden>
                  <span className={`grow-x block h-full rounded-full ${LEVEL[s].bar}`} style={{ ...delay(400), width: `${(data[s].oi / maxOi) * 100}%` }} />
                </span>
                <span className="w-12 text-right font-medium">{formatCompact(data[s].oi)}</span>
              </div>
            ))}
          </div>
          <div className="mt-auto pt-6">
            <Brief key={data.window} title="Levels brief" lines={briefLines(data)} className="border-t border-border pt-4 [&_p]:min-h-[6rem]" />
          </div>
        </Panel>

        <div className="min-w-0 space-y-5">
          <LevelCard side="ce" level={data.ce} window={data.window} wait={100} />
          <LevelCard side="pe" level={data.pe} window={data.window} wait={200} />
        </div>
      </div>

      <Panel wait={300}>
        <Heading
          title={`5-minute log · ${data[side].strike} ${side.toUpperCase()}`}
          subtitle="How positioning at the highest-OI strike changed in each interval"
          className="px-4 py-4 sm:px-5"
        >
          <Segmented
            label="Option side"
            value={side}
            onChange={setSide}
            options={[
              { id: "ce", label: "Resistance (CE)" },
              { id: "pe", label: "Support (PE)" },
            ]}
          />
        </Heading>
        <div key={side} className="max-h-[26rem] overflow-auto border-t border-border">
          <table className="w-full text-sm tabular-nums">
            <thead className="sticky top-0 z-10 bg-surface-2 text-xs text-muted">
              <tr>
                <th scope="col" className={TH}>Time</th>
                <th scope="col" className={TH}>Premium</th>
                <th scope="col" className={TH}>OI change</th>
                <th scope="col" className={`hidden sm:table-cell ${TH}`}>Delta</th>
                <th scope="col" className={`hidden md:table-cell ${TH}`}>Volume</th>
                <th scope="col" className={TH}>Reading</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {[...data[side].series].reverse().map((row) => (
                <tr key={row.time} className="transition-colors hover:bg-surface-2/60">
                  <td className={`text-muted ${TD}`}>{formatClock(row.time)}</td>
                  <td className={`font-medium ${TD}`}>{formatNumber(row.premium)}</td>
                  <td className={`${TD} ${toneClass(row.oiChange)}`}>{formatSignedCompact(row.oiChange)}</td>
                  <td className={`hidden text-muted sm:table-cell ${TD}`}>{row.delta.toFixed(3)}</td>
                  <td className={`hidden text-muted md:table-cell ${TD}`}>{formatCompact(row.volume)}</td>
                  <td className={TD}>
                    <ActivityBadge activity={row.interpretation} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

function LevelCard({ side, level, window, wait }: { side: OptionSide; level: HighestOiSide; window: string; wait: number }) {
  const style = LEVEL[side];
  const name = `${level.strike} ${side.toUpperCase()}`;
  const shifts = Math.max(0, level.shifts.length - 1);
  const recent = level.shifts.slice(-5);

  return (
    <Panel wait={wait} className={`border-l-[3px] ${side === "ce" ? "border-l-danger/70" : "border-l-success/70"}`}>
      <div className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Label>
              {style.name} · {style.kind}
            </Label>
            <p className="mt-1.5 flex items-center gap-2 text-3xl font-bold tracking-tight tabular-nums">
              {level.strike}
              <span className={`rounded px-1.5 py-0.5 text-xs tracking-normal ${style.soft}`}>{side.toUpperCase()}</span>
            </p>
          </div>
          <div className="space-y-1.5 text-xs text-muted sm:text-right">
            <p className="flex items-center gap-2 sm:justify-end">
              Today <ActivityBadge activity={level.interpretation} />
            </p>
            <p className="flex items-center gap-2 sm:justify-end">
              Last 5 min <ActivityBadge activity={level.lastInterval} />
            </p>
          </div>
        </div>
        <p className="mt-3 text-sm">{MEANING[side][level.interpretation]}</p>
      </div>

      <div className="border-y border-border">
        <Cells className="grid-cols-2 sm:grid-cols-4">
          <Cell label="Open interest" value={<AnimatedNumber value={level.oi} format={formatCompact} />} sub={`${formatSignedCompact(level.oiChange)} (${formatSigned(level.oiChangePct, "%")})`} tone={toneClass(level.oiChange)} />
          <Cell label="Premium" value={<FlashValue value={level.premium} format={rupees} />} sub={formatSigned(level.premiumChange)} tone={toneClass(level.premiumChange)} />
          <Cell label="Volume" value={formatCompact(level.volume)} sub={`Delta ${level.delta.toFixed(3)}`} />
          <Cell label="Gamma" value={level.gamma.toFixed(5)} sub={shifts ? `${shifts} level shift${shifts > 1 ? "s" : ""}` : "Level unchanged"} />
        </Cells>
      </div>

      <div className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted">OI (left axis) vs premium (right axis)</p>
          <Legend items={[{ label: "OI", color: style.color }, { label: "Premium", color: CHART_COLORS.primary, dashed: true }]} />
        </div>
        <LineChart
          key={window}
          animated
          label={`Open interest and premium for the ${name} strike`}
          times={level.series.map((p) => p.time)}
          height={180}
          formatLeft={formatCompact}
          formatRight={(v) => `₹${v.toFixed(0)}`}
          series={[
            { label: "OI", color: style.color, values: level.series.map((p) => p.oi) },
            { label: "Premium", color: CHART_COLORS.primary, axis: "right", dashed: true, values: level.series.map((p) => p.premium), format: rupees },
          ]}
        />
        {shifts > 0 && (
          <div className="mt-4 border-t border-border pt-4">
            <p className="mb-2.5 text-xs text-muted">
              Level history{level.shifts.length > recent.length ? ` (latest ${recent.length} of ${level.shifts.length})` : ""}
            </p>
            <ol className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm tabular-nums">
              {recent.map((s, i) => {
                const prev = level.shifts[level.shifts.length - recent.length + i - 1];
                return (
                  <li key={s.time} className="flex items-center gap-1.5">
                    {prev && (
                      <span className={toneClass(s.strike - prev.strike)}>
                        <MoveArrow value={s.strike - prev.strike} className="size-3.5" />
                      </span>
                    )}
                    <span className="font-semibold">{s.strike}</span>
                    <span className="text-xs text-muted">{formatClock(s.time)}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </div>
    </Panel>
  );
}
