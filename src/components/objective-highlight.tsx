"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import analystDark from "@/assets/analyst-avatar-dark.jpg";
import analystLight from "@/assets/analyst-avatar-light.jpg";

type Line = { before: string; highlight: string; after: string; tone: string };

const LINES: Line[] = [
  { before: "IntraTrade knows when to ", highlight: "buy CE", after: ".", tone: "text-success" },
  { before: "It knows when to ", highlight: "buy PE", after: ".", tone: "text-danger" },
  { before: "It picks the ", highlight: "right strike", after: ".", tone: "text-primary" },
  { before: "It knows when to ", highlight: "stay out", after: ".", tone: "text-amber-400 light:text-amber-600" },
  { before: "It sets ", highlight: "entry, targets and exit", after: ".", tone: "text-sky-400 light:text-sky-600" },
  { before: "And it explains ", highlight: "why", after: ", with data.", tone: "text-violet-400 light:text-violet-600" },
];

const LINE_MS = 3500;

export function ObjectiveHighlight() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % LINES.length), LINE_MS);
    return () => window.clearInterval(timer);
  }, []);

  const line = LINES[index];

  return (
    <section
      aria-label="What IntraTrade does"
      className="relative flex items-center gap-4 overflow-hidden rounded-2xl border border-border bg-surface p-4 sm:gap-6 sm:p-5"
    >
      <div className="relative size-20 shrink-0 sm:size-24" aria-hidden>
        <div className="absolute -inset-[3px] animate-spin rounded-full bg-[conic-gradient(from_0deg,#8b5cf6,#c084fc,#6366f1,#22c55e,#8b5cf6)] [animation-duration:5s] motion-reduce:animate-none" />
        <div className="absolute -inset-3 rounded-full bg-primary/25 blur-xl" />
        <div className="relative size-full overflow-hidden rounded-full bg-background">
          <Image src={analystDark} alt="" fill sizes="96px" className="object-cover light:hidden" />
          <Image src={analystLight} alt="" fill sizes="96px" className="hidden object-cover light:block" />
        </div>
      </div>

      <div className="min-w-0 flex-1 space-y-3">
        <p className="text-xs font-medium uppercase tracking-wider text-muted">Your options analyst</p>

        <p aria-live="polite" className="min-h-[3.5rem] text-lg font-semibold leading-snug tracking-tight sm:min-h-0 sm:text-2xl">
          <span key={index} className="inline-block animate-[line-in_0.6s_ease-out] motion-reduce:animate-none">
            {line.before}
            <span className={line.tone}>{line.highlight}</span>
            {line.after}
          </span>
        </p>

        <div className="flex gap-1.5" aria-hidden>
          {LINES.map((item, i) => (
            <span key={item.highlight} className="h-1 flex-1 overflow-hidden rounded-full bg-surface-2">
              {i < index && <span className="block h-full w-full bg-primary/60" />}
              {i === index && (
                <span
                  key={index}
                  className="block h-full w-full origin-left animate-[progress-fill_linear_forwards] bg-primary motion-reduce:animate-none"
                  style={{ animationDuration: `${LINE_MS}ms` }}
                />
              )}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
