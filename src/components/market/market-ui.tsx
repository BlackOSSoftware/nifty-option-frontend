"use client";

import { CloudOff, RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import { ErrorAlert } from "@/components/ui/alert";
import type { ApiError } from "@/lib/api";
import { formatIstTime, formatShortDate } from "@/lib/format";
import type { FuturesBuildup, MarketWindow, OptionActivity } from "@/lib/market";

export function Card({ children, className = "", flush = false }: { children: ReactNode; className?: string; flush?: boolean }) {
  return (
    <div className={`min-w-0 rounded-xl border border-border bg-surface ${flush ? "" : "p-4 sm:p-5"} ${className}`}>{children}</div>
  );
}

export function CardTitle({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <h2 className="text-sm font-semibold">{title}</h2>
        {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: string }) {
  return (
    <Card>
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className={`mt-2 text-xl font-semibold tabular-nums tracking-tight sm:text-2xl ${tone ?? ""}`}>{value}</p>
      {sub && <div className="mt-1 text-xs text-muted tabular-nums">{sub}</div>}
    </Card>
  );
}

const ACTIVITY: Record<OptionActivity, { label: string; className: string }> = {
  writing: { label: "Writing", className: "bg-danger/12 text-danger" },
  buying: { label: "Buying", className: "bg-success/12 text-success" },
  short_covering: { label: "Short covering", className: "bg-sky-500/12 text-sky-500 light:text-sky-600" },
  long_unwinding: { label: "Long unwinding", className: "bg-amber-500/12 text-amber-500 light:text-amber-600" },
  neutral: { label: "Neutral", className: "bg-surface-2 text-muted" },
};

const BUILDUP: Record<FuturesBuildup, { label: string; className: string }> = {
  long_buildup: { label: "Long buildup", className: "bg-success/12 text-success" },
  short_buildup: { label: "Short buildup", className: "bg-danger/12 text-danger" },
  short_covering: { label: "Short covering", className: "bg-sky-500/12 text-sky-500 light:text-sky-600" },
  long_unwinding: { label: "Long unwinding", className: "bg-amber-500/12 text-amber-500 light:text-amber-600" },
  neutral: { label: "Neutral", className: "bg-surface-2 text-muted" },
};

export const activityLabel = (activity: OptionActivity) => ACTIVITY[activity].label;
export const buildupLabel = (buildup: FuturesBuildup) => BUILDUP[buildup].label;

export function ActivityBadge({ activity }: { activity: OptionActivity }) {
  const style = ACTIVITY[activity];
  return <span className={`inline-flex whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${style.className}`}>{style.label}</span>;
}

export function BuildupBadge({ buildup, large = false }: { buildup: FuturesBuildup; large?: boolean }) {
  const style = BUILDUP[buildup];
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-md font-medium ${large ? "px-2.5 py-1 text-sm" : "px-2 py-0.5 text-xs"} ${style.className}`}
    >
      {style.label}
    </span>
  );
}

function WindowToggle({ value, onChange }: { value: MarketWindow; onChange: (w: MarketWindow) => void }) {
  const options: { id: MarketWindow; label: string }[] = [
    { id: "open", label: "Since open" },
    { id: "90m", label: "Last 90 min" },
  ];
  return (
    <div role="radiogroup" aria-label="Time window" className="inline-flex h-9 rounded-lg border border-border bg-surface p-0.5">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          role="radio"
          aria-checked={value === option.id}
          onClick={() => onChange(option.id)}
          className={`rounded-md px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 sm:px-3 ${
            value === option.id ? "bg-primary text-primary-foreground" : "text-muted hover:text-foreground"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** The market data connection is managed by an admin, outside this app. */
export const isFeedUnavailable = (error: ApiError | null) =>
  error?.code === "UPSTOX_NOT_CONNECTED" || error?.code === "UPSTOX_TOKEN_EXPIRED";

export const marketErrorMessage = (error: ApiError) =>
  isFeedUnavailable(error) ? "Live market data is unavailable right now." : error.message;

export function MarketDataUnavailable() {
  return (
    <Card className="flex flex-col items-center gap-3 border-dashed py-10 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-primary/10 text-primary">
        <CloudOff className="size-6" aria-hidden />
      </span>
      <h2 className="font-semibold">Live market data is unavailable</h2>
      <p className="max-w-md text-sm text-muted">
        Please check back in a while. If this continues, contact your admin.
      </p>
    </Card>
  );
}

function StatusPill({ source, marketOpen, date }: { source: "live" | "demo"; marketOpen: boolean; date?: string }) {
  if (source === "demo") {
    return (
      <span className="inline-flex h-9 items-center gap-2 rounded-lg bg-amber-500/10 px-3 text-xs font-medium text-amber-500 light:text-amber-600">
        <span className="size-1.5 rounded-full bg-current" aria-hidden />
        Demo data
      </span>
    );
  }
  return marketOpen ? (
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
      Market closed{date ? ` · ${formatShortDate(date)}` : ""}
    </span>
  );
}

type PageState<T> = {
  data: T | null;
  error: ApiError | null;
  refreshing: boolean;
  refresh: () => void;
  window?: MarketWindow;
  setWindow?: (w: MarketWindow) => void;
};

/** Shared header, status, window toggle and loading/error states for every analysis section. */
export function SectionPage<T extends { source: "live" | "demo"; marketOpen: boolean; asOf: string; date?: string }>({
  section,
  title,
  description,
  state,
  children,
}: {
  section: string;
  title: string;
  description: string;
  state: PageState<T>;
  children: (data: T) => ReactNode;
}) {
  const { data, error, refreshing, refresh } = state;
  const titleId = `${section.replace(/\W+/g, "-").toLowerCase()}-title`;

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-primary">{section}</p>
          <h1 id={titleId} className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {title}
          </h1>
          <p className="max-w-2xl text-sm text-muted">{description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {state.window && state.setWindow && <WindowToggle value={state.window} onChange={state.setWindow} />}
          {data && <StatusPill source={data.source} marketOpen={data.marketOpen} date={data.date} />}
          {data && (
            <button
              type="button"
              onClick={refresh}
              disabled={refreshing}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 disabled:opacity-60"
            >
              <RefreshCw className={`size-3.5 ${refreshing ? "animate-spin" : ""}`} aria-hidden />
              <span className="hidden sm:inline">{formatIstTime(data.asOf)}</span>
              <span className="sr-only">Refresh, data as of {formatIstTime(data.asOf)}</span>
            </button>
          )}
        </div>
      </div>

      {data ? (
        <div className={`space-y-4 transition-opacity ${refreshing ? "opacity-70" : ""}`}>
          {error && <ErrorAlert message={`Showing the last update. ${marketErrorMessage(error)}`} />}
          {children(data)}
          {data.source === "demo" && (
            <p className="text-xs text-amber-500 light:text-amber-600">
              These are simulated 5-minute snapshots for a sample session.
            </p>
          )}
        </div>
      ) : isFeedUnavailable(error) ? (
        <MarketDataUnavailable />
      ) : error ? (
        <div className="space-y-3">
          <ErrorAlert message={error.message} />
          <button type="button" onClick={refresh} className="text-sm font-medium text-primary hover:underline">
            Try again
          </button>
        </div>
      ) : (
        <div className="space-y-4" aria-busy="true" aria-label={`Loading ${title}`}>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="h-32 animate-pulse rounded-xl border border-border bg-surface" />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-xl border border-border bg-surface" />
        </div>
      )}
    </section>
  );
}

export function Legend({ items }: { items: { label: string; color: string; dashed?: boolean }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
      {items.map((item) => (
        <span key={item.label} className="flex items-center gap-1.5">
          <span
            className={`h-0.5 w-3.5 rounded-full ${item.dashed ? "border-t-2 border-dashed bg-transparent" : ""}`}
            style={item.dashed ? { borderColor: item.color } : { background: item.color }}
            aria-hidden
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}

export function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly { id: T; label: string }[];
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap rounded-lg border border-border bg-surface-2/40 p-0.5">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          role="radio"
          aria-checked={value === option.id}
          onClick={() => onChange(option.id)}
          className={`h-8 rounded-md px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
            value === option.id ? "bg-surface text-foreground shadow-sm" : "text-muted hover:text-foreground"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
