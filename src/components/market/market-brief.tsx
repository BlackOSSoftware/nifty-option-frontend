"use client";

import { ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { delay, useTypewriter } from "./motion";

const BRIEF_HOLD_MS = 6000;

/** Typed portion followed by the rest, kept invisible so the line never reflows. */
export function TypedText({ text, shown }: { text: string; shown: string }) {
  return (
    <>
      {shown}
      <span aria-hidden className="caret -mr-0.5 inline-block h-[1.1em] w-0.5 translate-y-[0.15em] bg-primary" />
      <span className="text-transparent">{text.slice(shown.length)}</span>
    </>
  );
}

/** Types out plain-language observations one after another. */
export function MarketBrief({
  lines,
  live,
  title = "Market brief",
}: {
  lines: string[];
  live: boolean;
  title?: string;
}) {
  const [turn, setTurn] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = Math.max(1, lines.length);
  const active = turn % count;
  const text = lines[active] ?? "";
  const { shown, done } = useTypewriter(text, turn);

  useEffect(() => {
    if (!done || paused || lines.length < 2) return;
    const timer = window.setTimeout(() => setTurn((t) => t + 1), BRIEF_HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [done, paused, lines.length, turn]);

  return (
    <div
      className="flex flex-col justify-between gap-5 p-6 sm:p-8"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div>
        <div className="flex items-center gap-3">
          <span aria-hidden className="flex size-10 items-center justify-center gap-[3px] rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 shadow-md shadow-violet-500/30">
            {[10, 18, 14, 8].map((h, i) => (
              <span
                key={i}
                className="voice-bar w-[3px] rounded-full bg-white"
                style={{ ...delay(i * 140), height: h, animationPlayState: done ? "paused" : "running" }}
              />
            ))}
          </span>
          <div>
            <h2 className="text-sm font-semibold">{title}</h2>
            <p className="text-xs text-muted">{live ? "What is happening right now" : "What happened in the last session"}</p>
          </div>
        </div>
        <p className="mt-5 min-h-[5.25rem] text-lg font-medium leading-7 tracking-tight">
          <TypedText text={text} shown={shown} />
        </p>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex gap-1">
          {lines.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Insight ${i + 1} of ${lines.length}`}
              aria-current={i === active}
              onClick={() => setTurn(turn - active + i + count)}
              className="group rounded py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
            >
              <span className={`block h-1.5 rounded-full transition-all duration-300 ${i === active ? "w-6 bg-primary" : "w-1.5 bg-border group-hover:bg-muted"}`} />
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setTurn(turn + 1)}
          className="flex items-center gap-0.5 rounded-lg px-2 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
        >
          Next
          <ChevronRight className="size-3.5" aria-hidden />
        </button>
      </div>
    </div>
  );
}
