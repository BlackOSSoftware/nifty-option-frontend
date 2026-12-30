"use client";

import Image, { type StaticImageData } from "next/image";
import { useEffect, useState } from "react";
import buyCeIcon from "@/assets/analyst/buy-ce-icon.webp";
import buyCe from "@/assets/analyst/buy-ce.webp";
import buyPeIcon from "@/assets/analyst/buy-pe-icon.webp";
import buyPe from "@/assets/analyst/buy-pe.webp";
import stayOutIcon from "@/assets/analyst/stay-out-icon.webp";
import stayOut from "@/assets/analyst/stay-out.webp";
import strikeIcon from "@/assets/analyst/strike-icon.webp";
import strike from "@/assets/analyst/strike.webp";
import targetsIcon from "@/assets/analyst/targets-icon.webp";
import targets from "@/assets/analyst/targets.webp";
import whyIcon from "@/assets/analyst/why-icon.webp";
import why from "@/assets/analyst/why.webp";

type Line = {
  before: string;
  highlight: string;
  after: string;
  tone: string;
  /** Character, badge and backdrop shown alongside this line. */
  person: StaticImageData;
  icon: StaticImageData;
  backdrop: string;
  ring: string;
};

const LINES: Line[] = [
  {
    before: "IntraTrade knows when to ",
    highlight: "buy CE",
    after: ".",
    tone: "text-success",
    person: buyCe,
    icon: buyCeIcon,
    backdrop: "bg-gradient-to-br from-[#14532d] to-[#0b2a1c] light:from-[#dcfce7] light:to-[#86efac]",
    ring: "#22c55e",
  },
  {
    before: "It knows when to ",
    highlight: "buy PE",
    after: ".",
    tone: "text-danger",
    person: buyPe,
    icon: buyPeIcon,
    backdrop: "bg-gradient-to-br from-[#7f1d1d] to-[#2a0d14] light:from-[#ffe4e6] light:to-[#fda4af]",
    ring: "#f43f5e",
  },
  {
    before: "It picks the ",
    highlight: "right strike",
    after: ".",
    tone: "text-primary",
    person: strike,
    icon: strikeIcon,
    backdrop: "bg-gradient-to-br from-[#4c1d95] to-[#1a1038] light:from-[#ede9fe] light:to-[#c4b5fd]",
    ring: "#8b5cf6",
  },
  {
    before: "It knows when to ",
    highlight: "stay out",
    after: ".",
    tone: "text-amber-400 light:text-amber-600",
    person: stayOut,
    icon: stayOutIcon,
    backdrop: "bg-gradient-to-br from-[#78350f] to-[#2a1608] light:from-[#fef3c7] light:to-[#fcd34d]",
    ring: "#f59e0b",
  },
  {
    before: "It sets ",
    highlight: "entry, targets and exit",
    after: ".",
    tone: "text-sky-400 light:text-sky-600",
    person: targets,
    icon: targetsIcon,
    backdrop: "bg-gradient-to-br from-[#0c4a6e] to-[#0a1a2e] light:from-[#e0f2fe] light:to-[#7dd3fc]",
    ring: "#0ea5e9",
  },
  {
    before: "And it explains ",
    highlight: "why",
    after: ", with data.",
    tone: "text-violet-400 light:text-violet-600",
    person: why,
    icon: whyIcon,
    backdrop: "bg-gradient-to-br from-[#701a75] to-[#240c33] light:from-[#fae8ff] light:to-[#e9a8f5]",
    ring: "#c026d3",
  },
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
        <div
          className="absolute -inset-[3px] animate-spin rounded-full [animation-duration:5s] motion-reduce:animate-none"
          style={{ background: `conic-gradient(from 0deg, ${line.ring}, ${line.ring}33, ${line.ring}, ${line.ring}66, ${line.ring})` }}
        />
        <div
          className="absolute -inset-3 rounded-full opacity-25 blur-xl transition-colors duration-500"
          style={{ backgroundColor: line.ring }}
        />
        <div className="relative size-full overflow-hidden rounded-full bg-background">
          {LINES.map((item, i) => (
            <div
              key={item.highlight}
              data-analyst={i}
              data-active={i === index}
              className={`absolute inset-0 transition-[opacity,scale] duration-500 ease-out motion-reduce:transition-none ${item.backdrop} ${
                i === index ? "scale-100 opacity-100" : "scale-90 opacity-0"
              }`}
            >
              <Image src={item.person} alt="" fill sizes="96px" loading="eager" className="object-cover" />
            </div>
          ))}
        </div>
        {LINES.map((item, i) => (
          <Image
            key={item.highlight}
            src={item.icon}
            alt=""
            width={36}
            height={36}
            loading="eager"
            className={`absolute -bottom-1.5 -right-1.5 size-7 drop-shadow-md transition-[opacity,scale] duration-500 ease-out motion-reduce:transition-none sm:size-9 ${
              i === index ? "scale-100 opacity-100" : "scale-50 opacity-0"
            }`}
          />
        ))}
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
