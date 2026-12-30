"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

export const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as CSSProperties;

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Eases from `from` to `value` on mount, then between later values. */
function useTween(value: number, from: number, duration: number) {
  const [shown, setShown] = useState(from);
  const current = useRef(from);

  useEffect(() => {
    const start = current.current;
    const ms = reducedMotion() ? 0 : duration;
    const began = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const t = ms === 0 ? 1 : Math.min(1, Math.max(0, (now - began) / ms));
      current.current = t === 1 ? value : start + (value - start) * (1 - (1 - t) ** 3);
      setShown(current.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [value, duration]);

  return shown;
}

/** Direction of the latest change, for a brief highlight. */
function useFlash(value: number) {
  const [state, setState] = useState({ value, dir: "", n: 0 });
  if (state.value !== value) setState({ value, dir: value > state.value ? "flash-up" : "flash-down", n: state.n + 1 });
  return state;
}

export function AnimatedNumber({
  value,
  format,
  from = 0,
  duration = 1100,
}: {
  value: number;
  format: (v: number) => string;
  from?: number;
  duration?: number;
}) {
  const shown = useTween(value, from, duration);
  const flash = useFlash(value);
  return (
    <span key={flash.n} className={`rounded tabular-nums ${flash.dir}`}>
      {format(shown)}
    </span>
  );
}

/** Plain value that flashes green or red whenever it changes. */
export function FlashValue({ value, format }: { value: number; format: (v: number) => string }) {
  const flash = useFlash(value);
  return (
    <span key={flash.n} className={`-mx-1 rounded px-1 tabular-nums ${flash.dir}`}>
      {format(value)}
    </span>
  );
}

/** Types `text` out once per `id`; later edits to the same message apply instantly. */
export function useTypewriter(text: string, id: number) {
  const [state, setState] = useState({ id, count: 0 });
  const count = state.id === id ? state.count : 0;
  const done = count >= text.length;

  useEffect(() => {
    if (done) return;
    const timer = window.setTimeout(
      () => setState({ id, count: reducedMotion() ? Infinity : count + 1 }),
      reducedMotion() ? 0 : 22,
    );
    return () => window.clearTimeout(timer);
  }, [id, count, done]);

  return { shown: text.slice(0, count), done };
}
