"use client";

import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Info, MessageSquareText, Minus } from "lucide-react";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { TypedText } from "./market-brief";
import { delay, useTypewriter } from "./motion";

export function Panel({ children, className = "", wait = 0 }: { children: ReactNode; className?: string; wait?: number }) {
  return (
    <div style={delay(wait)} className={`rise-in min-w-0 overflow-hidden rounded-xl border border-border bg-surface ${className}`}>
      {children}
    </div>
  );
}

export function Heading({ title, subtitle, children, className = "" }: { title: ReactNode; subtitle?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 ${className}`}>
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold leading-tight">{title}</h2>
        {subtitle && <p className="mt-1 text-xs text-muted">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <p className="text-[11px] font-medium uppercase tracking-wider text-muted">{children}</p>;
}

/** Grid whose 1px gaps draw hairline dividers between cells. */
export function Cells({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`grid gap-px bg-border [&>*]:min-w-0 [&>*]:bg-surface ${className}`}>{children}</div>;
}

export function Cell({ label, value, sub, tone = "text-muted" }: { label: string; value: ReactNode; sub?: ReactNode; tone?: string }) {
  return (
    <div className="px-4 py-3.5 tabular-nums sm:px-5">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-base font-semibold">{value}</p>
      {sub && <p className={`mt-0.5 text-xs ${tone}`}>{sub}</p>}
    </div>
  );
}

export function MoveArrow({ value, className = "size-4" }: { value: number; className?: string }) {
  if (value === 0) return <Minus className={className} aria-hidden />;
  const Arrow = value > 0 ? ArrowUp : ArrowDown;
  return <Arrow className={`mover-arrow ${className}`} strokeWidth={2.5} style={{ "--dir": value > 0 ? -1 : 1 } as CSSProperties} aria-hidden />;
}

export function Footnote({ children }: { children: ReactNode }) {
  return (
    <p className="flex gap-2 px-1 text-xs leading-relaxed text-muted">
      <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

/** One typed insight at a time, with previous and next controls. */
export function Brief({ title, lines, className = "" }: { title: string; lines: string[]; className?: string }) {
  const [turn, setTurn] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = Math.max(1, lines.length);
  const active = turn % count;
  const text = lines[active] ?? "";
  const { shown, done } = useTypewriter(text, turn);

  useEffect(() => {
    if (!done || paused || count < 2) return;
    const timer = window.setTimeout(() => setTurn((t) => t + 1), 6000);
    return () => window.clearTimeout(timer);
  }, [done, paused, count, turn]);

  const nav = "grid size-7 place-items-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60";

  return (
    <div
      className={className}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-primary">
          <MessageSquareText className="size-4" aria-hidden />
          {title}
        </h2>
        {count > 1 && (
          <div className="flex items-center">
            <button type="button" aria-label="Previous insight" className={nav} onClick={() => setTurn(turn + count - 1)}>
              <ChevronLeft className="size-4" aria-hidden />
            </button>
            <span className="w-8 text-center text-xs text-muted tabular-nums">
              {active + 1}/{count}
            </span>
            <button type="button" aria-label="Next insight" className={nav} onClick={() => setTurn(turn + 1)}>
              <ChevronRight className="size-4" aria-hidden />
            </button>
          </div>
        )}
      </div>
      <p className="mt-2 min-h-[4.5rem] text-sm leading-6 sm:min-h-12">
        <TypedText text={text} shown={shown} />
      </p>
    </div>
  );
}

export const TH = "px-2 py-2.5 text-right font-medium first:pl-4 first:text-left last:pr-4 sm:first:pl-5 sm:last:pr-5";
export const TD = "whitespace-nowrap px-2 py-2.5 text-right first:pl-4 first:text-left last:pr-4 sm:first:pl-5 sm:last:pr-5";
