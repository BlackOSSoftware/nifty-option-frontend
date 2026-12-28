"use client";

import { ArrowDownRight, ArrowUpRight, Plug, RefreshCw, TrendingDown, TrendingUp } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { ErrorAlert } from "@/components/ui/alert";
import type { ConstituentRow, ConstituentsSnapshot } from "@/lib/api";
import { formatIstTime, formatNumber, formatSigned, toneClass } from "@/lib/format";
import { useConstituents } from "./use-constituents";

const IMPACT_ROWS_PER_SIDE = 10;
const CONNECTION_ERRORS = new Set(["UPSTOX_NOT_CONNECTED", "UPSTOX_TOKEN_EXPIRED"]);

const BIAS_STYLES: Record<ConstituentsSnapshot["bias"], { label: string; className: string }> = {
  bullish: { label: "Bullish", className: "bg-success/15 text-success" },
  bearish: { label: "Bearish", className: "bg-danger/15 text-danger" },
  neutral: { label: "Neutral", className: "bg-surface-2 text-muted" },
};

export function ConstituentsSection() {
  const { data, error, refreshing, refresh } = useConstituents();
  const needsConnection = !data && error && CONNECTION_ERRORS.has(error.code);

  return (
    <section aria-labelledby="constituents-title" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-primary">Section 1</p>
          <h1 id="constituents-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">
            NIFTY 50 constituents
          </h1>
          <p className="text-sm text-muted">Index movers by weightage, market breadth and each stock&apos;s impact on NIFTY.</p>
        </div>
        {data && (
          <div className="flex items-center gap-2">
            <StatusPill data={data} />
            <button
              type="button"
              onClick={refresh}
              disabled={refreshing}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 disabled:opacity-60"
            >
              <RefreshCw className={`size-3.5 ${refreshing ? "animate-spin" : ""}`} aria-hidden />
              <span className="hidden sm:inline">{formatIstTime(data.asOf)}</span>
              <span className="sr-only">Refresh, last updated {formatIstTime(data.asOf)}</span>
            </button>
          </div>
        )}
      </div>

      {data ? (
        <>
          {error && <ErrorAlert message={`Showing the last update. ${error.message}`} />}
          <Overview data={data} />
          <div className="grid gap-4 lg:grid-cols-2">
            <MoversTable title="Top gainers" subtitle="Advancing stocks, highest weightage first" rows={data.gainers} tone="up" />
            <MoversTable title="Top losers" subtitle="Declining stocks, highest weightage first" rows={data.losers} tone="down" />
          </div>
          <ImpactChart stocks={data.stocks} />
          <Footnote data={data} />
        </>
      ) : needsConnection ? (
        <ConnectUpstox expired={error.code === "UPSTOX_TOKEN_EXPIRED"} />
      ) : error ? (
        <div className="space-y-3">
          <ErrorAlert message={error.message} />
          <button type="button" onClick={refresh} className="text-sm font-medium text-primary hover:underline">
            Try again
          </button>
        </div>
      ) : (
        <SectionSkeleton />
      )}
    </section>
  );
}

function StatusPill({ data }: { data: ConstituentsSnapshot }) {
  if (data.source === "demo") {
    return (
      <span className="inline-flex h-9 items-center gap-2 rounded-lg bg-amber-500/10 px-3 text-xs font-medium text-amber-500 light:text-amber-600">
        <span className="size-1.5 rounded-full bg-current" aria-hidden />
        Demo data
      </span>
    );
  }
  return data.marketOpen ? (
    <span className="inline-flex h-9 items-center gap-2 rounded-lg bg-success/10 px-3 text-xs font-medium text-success">
      <span className="relative flex size-2" aria-hidden>
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-current opacity-60 motion-reduce:animate-none" />
        <span className="relative inline-flex size-2 rounded-full bg-current" />
      </span>
      Live
    </span>
  ) : (
    <span className="inline-flex h-9 items-center gap-2 rounded-lg bg-surface-2 px-3 text-xs font-medium text-muted">
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      Market closed
    </span>
  );
}

function Card({ children, className = "", flush = false }: { children: ReactNode; className?: string; flush?: boolean }) {
  return (
    <div className={`min-w-0 rounded-xl border border-border bg-surface ${flush ? "" : "p-4 sm:p-5"} ${className}`}>{children}</div>
  );
}

function SplitBar({ left, right, label }: { left: number; right: number; label: string }) {
  const total = left + right;
  const leftPct = total === 0 ? 50 : (left / total) * 100;
  return (
    <div className="flex h-2 overflow-hidden rounded-full bg-surface-2" role="img" aria-label={label}>
      <div className="bg-success transition-[width] duration-500" style={{ width: `${leftPct}%` }} />
      <div className="flex-1 bg-danger transition-[width] duration-500" style={{ opacity: total === 0 ? 0 : 1 }} />
    </div>
  );
}

function Overview({ data }: { data: ConstituentsSnapshot }) {
  const { index, breadth } = data;
  const bias = BIAS_STYLES[data.bias];
  const IndexTrend = index.change >= 0 ? TrendingUp : TrendingDown;
  const totalWeight = breadth.advanceWeight + breadth.declineWeight;

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <Card>
        <p className="text-xs font-medium text-muted">NIFTY 50</p>
        <p className="mt-2 text-xl font-semibold tabular-nums tracking-tight sm:text-2xl">{formatNumber(index.ltp)}</p>
        <p className={`mt-1 flex items-center gap-1.5 text-sm font-medium tabular-nums ${toneClass(index.change)}`}>
          <IndexTrend className="size-4" aria-hidden />
          {formatSigned(index.change)} ({formatSigned(index.changePct, "%")})
        </p>
        <p className="mt-3 text-xs text-muted tabular-nums">Prev close {formatNumber(index.prevClose)}</p>
      </Card>

      <Card>
        <p className="text-xs font-medium text-muted">Market breadth</p>
        <p className="mt-2 text-xl font-semibold tabular-nums tracking-tight sm:text-2xl">
          <span className="text-success">{breadth.advances}</span>
          <span className="mx-1.5 text-muted">/</span>
          <span className="text-danger">{breadth.declines}</span>
        </p>
        <div className="mt-3">
          <SplitBar
            left={breadth.advances}
            right={breadth.declines}
            label={`${breadth.advances} advancing, ${breadth.declines} declining`}
          />
        </div>
        <p className="mt-2 text-xs text-muted">
          Advances · Declines{breadth.unchanged > 0 ? ` · ${breadth.unchanged} unchanged` : ""}
        </p>
      </Card>

      <Card>
        <p className="text-xs font-medium text-muted">Weighted breadth</p>
        <p className="mt-2 text-xl font-semibold tabular-nums tracking-tight sm:text-2xl">
          {totalWeight === 0 ? "—" : `${((breadth.advanceWeight / totalWeight) * 100).toFixed(1)}%`}
        </p>
        <div className="mt-3">
          <SplitBar
            left={breadth.advanceWeight}
            right={breadth.declineWeight}
            label={`${breadth.advanceWeight}% of index weight advancing, ${breadth.declineWeight}% declining`}
          />
        </div>
        <p className="mt-2 text-xs text-muted tabular-nums">
          {breadth.advanceWeight}% weight up · {breadth.declineWeight}% down
        </p>
      </Card>

      <Card>
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-muted">Net index impact</p>
          <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${bias.className}`}>{bias.label}</span>
        </div>
        <p className={`mt-2 text-xl font-semibold tabular-nums tracking-tight sm:text-2xl ${toneClass(data.netContribution)}`}>
          {formatSigned(data.netContribution)}
          <span className="ml-1 text-sm font-medium text-muted">pts</span>
        </p>
        <p className="mt-3 text-xs text-muted">Sum of every constituent&apos;s point contribution to NIFTY.</p>
      </Card>
    </div>
  );
}

function MoversTable({
  title,
  subtitle,
  rows,
  tone,
}: {
  title: string;
  subtitle: string;
  rows: ConstituentRow[];
  tone: "up" | "down";
}) {
  const Icon = tone === "up" ? ArrowUpRight : ArrowDownRight;
  return (
    <Card flush>
      <div className="flex items-center gap-3 border-b border-border px-4 py-3.5 sm:px-5">
        <span
          className={`grid size-8 shrink-0 place-items-center rounded-lg ${
            tone === "up" ? "bg-success/10 text-success" : "bg-danger/10 text-danger"
          }`}
        >
          <Icon className="size-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold">{title}</h2>
          <p className="truncate text-xs text-muted">{subtitle}</p>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted">
          No {tone === "up" ? "advancing" : "declining"} stocks right now.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th scope="col" className="py-2.5 pl-4 pr-2 font-medium sm:pl-5">Stock</th>
                <th scope="col" className="px-2 py-2.5 text-right font-medium">Wt %</th>
                <th scope="col" className="hidden px-2 py-2.5 text-right font-medium sm:table-cell">LTP</th>
                <th scope="col" className="hidden px-2 py-2.5 text-right font-medium md:table-cell">Change</th>
                <th scope="col" className="px-2 py-2.5 text-right font-medium">Chg %</th>
                <th scope="col" className="py-2.5 pl-2 pr-4 text-right font-medium sm:pr-5">Impact</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => (
                <tr key={row.symbol} className="transition-colors hover:bg-surface-2/60">
                  <td className="max-w-40 py-2.5 pl-4 pr-2 sm:pl-5">
                    <p className="font-medium">{row.symbol}</p>
                    <p className="truncate text-xs text-muted">{row.name}</p>
                  </td>
                  <td className="px-2 py-2.5 text-right text-muted">{row.weight.toFixed(1)}</td>
                  <td className="hidden px-2 py-2.5 text-right sm:table-cell">{formatNumber(row.ltp)}</td>
                  <td className={`hidden px-2 py-2.5 text-right md:table-cell ${toneClass(row.change)}`}>
                    {formatSigned(row.change)}
                  </td>
                  <td className={`px-2 py-2.5 text-right font-medium ${toneClass(row.changePct)}`}>
                    {formatSigned(row.changePct, "%")}
                  </td>
                  <td className={`py-2.5 pl-2 pr-4 text-right font-semibold sm:pr-5 ${toneClass(row.contribution)}`}>
                    {formatSigned(row.contribution)}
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

function ImpactChart({ stocks }: { stocks: ConstituentRow[] }) {
  const pullers = stocks.filter((s) => s.contribution > 0).slice(0, IMPACT_ROWS_PER_SIDE);
  const draggers = stocks.filter((s) => s.contribution < 0).slice(-IMPACT_ROWS_PER_SIDE);
  const rows = [...pullers, ...draggers];
  const max = Math.max(1, ...rows.map((s) => Math.abs(s.contribution)));

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">Index impact</h2>
          <p className="text-xs text-muted">Points each stock is adding to or taking from NIFTY</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-sm bg-success" aria-hidden /> Pulling up
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-sm bg-danger" aria-hidden /> Dragging down
          </span>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">No price movement yet.</p>
      ) : (
        <ul className="space-y-1.5">
          {rows.map((stock) => {
            const width = `${(Math.abs(stock.contribution) / max) * 50}%`;
            const positive = stock.contribution > 0;
            return (
              <li
                key={stock.symbol}
                className="grid grid-cols-[5.5rem_1fr_4.5rem] items-center gap-3 text-xs sm:grid-cols-[7rem_1fr_5rem]"
              >
                <span className="truncate font-medium" title={stock.name}>
                  {stock.symbol}
                </span>
                <span className="relative h-5 rounded bg-surface-2/50">
                  <span className="absolute inset-y-0 left-1/2 w-px bg-border" aria-hidden />
                  <span
                    className={`absolute inset-y-0.5 rounded-sm transition-[width] duration-500 ${
                      positive ? "left-1/2 bg-success/80" : "right-1/2 bg-danger/80"
                    }`}
                    style={{ width }}
                    aria-hidden
                  />
                </span>
                <span className={`text-right font-semibold tabular-nums ${toneClass(stock.contribution)}`}>
                  {formatSigned(stock.contribution)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function Footnote({ data }: { data: ConstituentsSnapshot }) {
  const [year, month] = data.weightsAsOf.split("-");
  const asOf = new Date(Number(year), Number(month) - 1).toLocaleString("en-IN", { month: "short", year: "numeric" });
  return (
    <div className="space-y-1 text-xs text-muted">
      <p>
        Impact = weight × change % × NIFTY previous close. Weights are approximate (as of {asOf}) and should be
        refreshed monthly from the NSE factsheet.
      </p>
      {data.source === "demo" && (
        <p className="text-amber-500 light:text-amber-600">
          These are sample numbers. Connect Upstox in Settings to see live market data.
        </p>
      )}
      {data.missing.length > 0 && <p>No quote received for: {data.missing.join(", ")}.</p>}
    </div>
  );
}

function ConnectUpstox({ expired }: { expired: boolean }) {
  const { user } = useAuth();
  return (
    <Card className="flex flex-col items-center gap-3 border-dashed py-10 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-primary/10 text-primary">
        <Plug className="size-6" aria-hidden />
      </span>
      <h2 className="font-semibold">{expired ? "Upstox session expired" : "Connect Upstox for live data"}</h2>
      <p className="max-w-md text-sm text-muted">
        {expired
          ? "Upstox tokens expire every morning at 3:30 AM. Reconnect to resume live constituent data."
          : "Constituent prices, breadth and index impact come from Upstox market data."}
      </p>
      {user?.isAdmin ? (
        <Link
          href="/settings"
          className="mt-1 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
        >
          {expired ? "Reconnect Upstox" : "Connect Upstox"}
        </Link>
      ) : (
        <p className="text-sm text-muted">Ask your admin to connect Upstox.</p>
      )}
    </Card>
  );
}

function SectionSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading constituents">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-36 animate-pulse rounded-xl border border-border bg-surface" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-96 animate-pulse rounded-xl border border-border bg-surface" />
        <div className="h-96 animate-pulse rounded-xl border border-border bg-surface" />
      </div>
    </div>
  );
}
