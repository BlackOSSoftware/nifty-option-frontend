"use client";

import type { ReactNode } from "react";
import { formatSigned } from "@/lib/format";
import type { GlobalIndicator } from "@/lib/market";
import { delay } from "./motion";

/** Land mask on a 1.5° grid from 78°N and 180°W. Each hex digit covers a 2×2 block of dots. */
const LAND = [
  "000000000000000000003cc840c40c2371000333fffffffffffff500000000002300000000000008c4000000000cccfccc00000000cc",
  "000000000000000000af4c44c0c4c0ccc00000000bffffffffff7000000000000000000000000861000c000ccfffffffdcccccc00084",
  "300008ceccccc000cc050ffffc44f03b33ffc40000efffffffff100000000000008cccc00000023040afaffffffffffffffffffcffffffdcc0008cc2",
  "f4c023ffffffffffffffffccfccfefde500afdc400efffff73000000000000008ffffffff42dcfefffdf9fffffffffffffffffffffffffffffffffff",
  "021023bfffffffffffffffffffffff3e8433fd60002fff5000002f310000000cff78effdcefffffffffffffffffffffffffffffffffffffffffffff7",
  "00000fffff7fffffffffffffffff700010fdc3000002b70000000000000008ffff0fffffffffffffffffffffffffffffffffffffffffffff339ff33",
  "0000003b9000023bffffffffffffd00000bffcf4000000000000000000400033f700ffffffffffffffffffffffffffffffffffffff7301218e1",
  "0000042000000000bffffffffffffffc48effffdc00000000000000008b40025398ffffffffffffffffffffffffffffffffffffff3000000ff1",
  "00000000000000020bffffffffffffffdafffffff10000000000000003af4afffffffffffffffffffffffffffffffffffffffffffff5000071",
  "000000000000000002fffffffffffffffffffb438c0000000000000000b8efffffffffffffffffffffffffffffffffffffffffffff72",
  "000000000000000000afffffffffffffffffffdc0010000000000000000bffffffffff37bfffffffffffffffffffffffffffffffff1",
  "000000000000000000afffffffffffffffff701000000000000000000ccef33b43fff50003ffffffffffffffffffffffffffffff318f",
  "000000000000000000affffffffffffffff7000000000000000000000fff100025a73defdeffffffffffffffffffffffffffbb700084",
  "0000000000000000000bffffffffffffff700000000000000000000003f704c401030ffffffffffffffffffffffffffffffd42f008e",
  "00000000000000000002bfffffffffffff100000000000000000000008fefff500003001ffffffffffffffffffffffffffff0030f73",
  "000000000000000000000bbffffffffff000000000000000000000000ffffffffcadccceffffffffffffffffffffffffffff5002",
  "000000000000000000000a6ffff71200a00000000000000000000008effffffffffffff3ffff4bffffffffffffffffffffff5",
  "0000000000000000000000a2fff5000021100000000000000000000ffffffffffffffff5bfffd0e333bffffffffffffffff7",
  "0000000000000000000000002ff500000800000000000000000000afffffffffffffffff4ffffffd000ffffff7bffffff7301",
  "0000000000000000000000000bfd08f00031c00000000000000000afffffffffffffffff5afffff10000afff300bfff5c",
  "000000000000000000000000002b3fdc0000000000000000000000affffffffffffffffff0fff7100000aff1000abffd00007",
  "0000000000000000000000000000023f1000000000000000000000afffffffffffffffffffe3100000000f5000002fff500014",
  "00000000000000000000000000000002400eacc4000000000000000bffffffffffffffffffdcf00000000a5000000027000022",
  "0000000000000000000000000000000020ffffff4000000000000002ffffffffffffffffffff5000000000a00000290000000b",
  "0000000000000000000000000000000000bfffffffd00000000000000333023fffffffffffff0000000000000000da5000e1",
  "0000000000000000000000000000000008fffffffff40000000000000000000fffffffffff7100000000000000002d508ff5c48",
  "000000000000000000000000000000000fffffffffffd000000000000000000ffffffffff70000000000000000000ad0aff84020984",
  "000000000000000000000000000000000ffffffffffffffc0000000000000002fffffffff100000000000000000000b50010201023ff4",
  "000000000000000000000000000000000bffffffffffffff5000000000000000bffffffff000000000000000000000030d40000020ffb40014",
  "0000000000000000000000000000000000fffffffffffff70000000000000000affffffff5000000000000000000000000000100000003",
  "0000000000000000000000000000000000affffffffffff10000000000000000effffffff500400000000000000000000000004ef50e",
  "000000000000000000000000000000000003fffffffffff00000000000000000ffffffff718e7000000000000000000000000efffd4f5",
  "000000000000000000000000000000000000afffffffff700000000000000000bffffff7002f100000000000000000000008effffffff400008",
  "000000000000000000000000000000000000affffffff71000000000000000002fffffff00af0000000000000000000000efffffffffff400001",
  "000000000000000000000000000000000000afffffff000000000000000000000ffffff100210000000000000000000000fffffffffffff",
  "000000000000000000000000000000000000effffff7000000000000000000000bffff7000000000000000000000000000bffffffffffff",
  "000000000000000000000000000000000000ffffff700000000000000000000000fff70000000000000000000000000000afff73bffffff",
  "000000000000000000000000000000000000fffff30000000000000000000000003310000000000000000000000000000023310001ffff10000008",
  "00000000000000000000000000000000000affff7000000000000000000000000000000000000000000000000000000000000000002fb300000000d4",
  "00000000000000000000000000000000000aff710000000000000000000000000000000000000000000000000000000000000000000084000000007",
  "00000000000000000000000000000000000eff100000000000000000000000000000000000000000000000000000000000000000000021000000c3",
  "00000000000000000000000000000000000ffd0000000000000000000000000000000000000000000000000000000000000000000000000000023",
  "00000000000000000000000000000000000ff1",
  "00000000000000000000000000000000000bf4021",
  "000000000000000000000000000000000000331",
  "",
];

const DOTS = LAND.flatMap((row, r) =>
  [...row].flatMap((ch, c) => {
    const bits = parseInt(ch, 16);
    if (!bits) return [];
    return [0, 1, 2, 3]
      .filter((b) => bits & (1 << b))
      .map((b) => `M${c * 3 + (b % 2) * 1.5 + 0.75} ${r * 3 + (b >> 1) * 1.5 + 0.75}h0`);
  }),
).join("");

const at = (lat: number, lon: number) => ({ x: lon + 180, y: 78 - lat });
const MUMBAI = { name: "Mumbai", ...at(19.1, 72.9), dx: 0, dy: 9, anchor: "middle" as const };
const HUBS = [
  { name: "New York", ...at(40.7, -74), dx: 2, dy: 8, anchor: "start" as const },
  { name: "London", ...at(51.5, -0.1), dx: -4, dy: 2, anchor: "end" as const },
  { name: "Dubai", ...at(25.2, 55.3), dx: -4, dy: 6, anchor: "end" as const },
  { name: "Singapore", ...at(1.35, 103.8), dx: 4, dy: 5, anchor: "start" as const },
  { name: "Tokyo", ...at(35.7, 139.7), dx: 3, dy: 7, anchor: "start" as const },
];

function arc(from: { x: number; y: number }) {
  const dist = Math.hypot(MUMBAI.x - from.x, MUMBAI.y - from.y);
  const cx = (from.x + MUMBAI.x) / 2;
  const cy = Math.min(from.y, MUMBAI.y) - Math.min(30, dist * 0.35);
  return `M${from.x} ${from.y} Q${cx} ${cy} ${MUMBAI.x} ${MUMBAI.y}`;
}

function WorldMap() {
  return (
    <svg viewBox="70 8 275 108" preserveAspectRatio="xMidYMid meet" className="block size-full lg:absolute lg:inset-0" aria-hidden>
      <defs>
        <linearGradient id="gm-land" gradientUnits="userSpaceOnUse" x1="70" y1="0" x2="340" y2="0">
          <stop offset="0%" stopColor="#818cf8" />
          <stop offset="60%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
        <radialGradient id="gm-glow">
          <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#a78bfa" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={MUMBAI.x} cy={MUMBAI.y} r="45" fill="url(#gm-glow)" />
      <path d={DOTS} stroke="url(#gm-land)" strokeOpacity="0.55" strokeWidth="0.95" strokeLinecap="round" fill="none" />
      {HUBS.map((h, i) => {
        const d = arc(h);
        return (
          <g key={h.name}>
            <path d={d} fill="none" stroke="#c4b5fd" strokeOpacity="0.3" strokeWidth="0.45" />
            <path d={d} pathLength={100} fill="none" stroke="#7dd3fc" strokeWidth="1" strokeLinecap="round" className="map-flow" style={delay(i * 650)} />
          </g>
        );
      })}
      {[...HUBS, MUMBAI].map((h, i) => {
        const home = h === MUMBAI;
        const color = home ? "#fbbf24" : "#e0e7ff";
        return (
          <g key={h.name}>
            <circle cx={h.x} cy={h.y} r={home ? 2.4 : 1.5} fill={color} className="map-ping" style={delay(i * 400)} />
            <circle cx={h.x} cy={h.y} r={home ? 2.2 : 1.4} fill={color} />
            <text
              x={h.x + h.dx}
              y={h.y + h.dy}
              textAnchor={h.anchor}
              fontSize={home ? 5.6 : 4.8}
              fontWeight={home ? 700 : 500}
              fill={color}
              stroke="#0d0b24"
              strokeWidth="1.6"
              paintOrder="stroke"
              strokeLinejoin="round"
            >
              {h.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function GlobalBanner({ indicators, children }: { indicators: GlobalIndicator[]; children: ReactNode }) {
  return (
    <div className="rise-in relative isolate overflow-hidden rounded-2xl border border-indigo-400/25 bg-[#0d0b24] text-white">
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_75%_40%,#312e81_0%,transparent_60%),radial-gradient(ellipse_at_0%_100%,#4c1d95_0%,transparent_55%)] opacity-80" />
      <div className="relative grid grid-cols-1 lg:min-h-80 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <div className="relative z-10 p-5 sm:p-7">{children}</div>
        <div className="aspect-[275/108] overflow-hidden lg:absolute lg:inset-y-0 lg:left-[22rem] lg:right-2 lg:aspect-auto lg:[mask-image:linear-gradient(to_right,transparent,black_6%)]">
          <WorldMap />
        </div>
      </div>
      {indicators.length > 0 && (
        <div className="ticker relative overflow-hidden border-t border-white/10 bg-[#0a0920] py-2.5">
          <div className="ticker-track flex w-max [animation-duration:45s]!">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0" aria-hidden={copy === 1}>
                {[0, 1, 2].flatMap((rep) =>
                  indicators.map((ind) => (
                    <span key={`${rep}${ind.symbol}`} aria-hidden={rep > 0} className="flex items-center gap-2 whitespace-nowrap px-6 text-xs tabular-nums">
                      <span className="font-medium text-white/80">{ind.name}</span>
                      <span className={`font-semibold ${ind.indiaOpen.changePct > 0 ? "text-emerald-400" : ind.indiaOpen.changePct < 0 ? "text-rose-400" : "text-white/60"}`}>
                        {ind.indiaOpen.changePct > 0 ? "▲" : ind.indiaOpen.changePct < 0 ? "▼" : ""} {formatSigned(ind.indiaOpen.changePct, "%")}
                      </span>
                    </span>
                  )),
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
