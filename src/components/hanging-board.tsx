"use client";

import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useConstituents } from "@/components/market/use-constituents";
import { formatNumber, formatSigned } from "@/lib/format";

const BIAS = {
  bullish: { label: "Bullish", className: "text-emerald-300" },
  bearish: { label: "Bearish", className: "text-rose-300" },
  neutral: { label: "Neutral", className: "text-amber-300" },
};

function Rope({ side }: { side: string }) {
  return (
    <span aria-hidden className={`absolute bottom-full flex h-24 flex-col items-center ${side}`}>
      <span className="hanging-rope flex-1" />
      <span className="z-10 -mb-1.5 size-3 rounded-full border-[3px] border-amber-400 bg-[#1e1442]" />
    </span>
  );
}

/** Signboard hanging from the top edge of the welcome banner. */
export function HangingBoard({ className = "" }: { className?: string }) {
  const { data, error } = useConstituents();
  const up = (data?.index.change ?? 0) >= 0;
  const Arrow = up ? ArrowUpRight : ArrowDownRight;
  const status = !data ? null : data.source === "demo" ? "Demo" : data.marketOpen ? "Live" : "Closed";

  return (
    <div className={`hanging-board w-52 shrink-0 pt-7 ${className}`}>
      <div className="relative">
        <Rope side="left-8" />
        <Rope side="right-8" />
        <Link
          href="/constituents"
          className="block rounded-xl border-2 border-amber-400/80 bg-gradient-to-b from-[#3b1d8f] to-[#1a1038] p-1 text-white shadow-[0_14px_24px_-10px_rgba(46,16,101,0.75)] transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 motion-reduce:transition-none"
        >
          <span className="flex min-h-[6.5rem] flex-col justify-center gap-1 rounded-lg border border-dashed border-white/25 px-3 py-2 text-center">
            <span className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider">
              <span className="text-amber-300">NIFTY 50</span>
              {status && (
                <span className="flex items-center gap-1.5 text-violet-200">
                  <span
                    aria-hidden
                    className={`size-1.5 rounded-full ${status === "Live" ? "animate-pulse bg-emerald-400 motion-reduce:animate-none" : "bg-slate-400"}`}
                  />
                  {status}
                </span>
              )}
            </span>

            {data ? (
              <>
                <span className="text-2xl font-bold leading-tight tracking-tight tabular-nums">
                  {formatNumber(data.index.ltp)}
                </span>
                <span
                  className={`flex items-center justify-center gap-0.5 text-xs font-semibold tabular-nums ${up ? "text-emerald-300" : "text-rose-300"}`}
                >
                  {data.index.change !== 0 && <Arrow className="size-3.5" aria-hidden />}
                  {formatSigned(data.index.change)} ({formatSigned(data.index.changePct, "%")})
                </span>
                <span className="mt-0.5 flex justify-between border-t border-white/15 pt-1.5 text-[11px] text-violet-200">
                  <span>
                    <span className="text-emerald-300">▲ {data.breadth.advances}</span>{" "}
                    <span className="text-rose-300">▼ {data.breadth.declines}</span>
                  </span>
                  <span className={`font-semibold ${BIAS[data.bias].className}`}>{BIAS[data.bias].label}</span>
                </span>
              </>
            ) : error ? (
              <>
                <span className="text-sm font-semibold">Trade with a plan</span>
                <span className="text-xs text-violet-200">Market data unavailable right now</span>
              </>
            ) : (
              <span className="flex flex-col items-center gap-2 py-2">
                <span className="sr-only">Loading NIFTY 50</span>
                <span className="h-6 w-28 animate-pulse rounded bg-white/20 motion-reduce:animate-none" />
                <span className="h-3 w-24 animate-pulse rounded bg-white/15 motion-reduce:animate-none" />
              </span>
            )}
          </span>
        </Link>
      </div>
    </div>
  );
}
