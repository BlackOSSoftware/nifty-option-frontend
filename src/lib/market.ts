import { authedRequest } from "./api";

export type MarketWindow = "open" | "90m";
export type OptionSide = "ce" | "pe";
export type OptionActivity = "writing" | "buying" | "short_covering" | "long_unwinding" | "neutral";
export type FuturesBuildup = "long_buildup" | "short_buildup" | "short_covering" | "long_unwinding" | "neutral";

type Meta = { source: "live" | "demo"; date: string; asOf: string; marketOpen: boolean };

export type OptionMover = {
  strike: number;
  ltp: number;
  priceChange: number;
  priceChangePct: number;
  oi: number;
  oiChange: number;
  oiChangePct: number;
  interpretation: OptionActivity;
  series: { time: string; ltp: number; oi: number }[];
};

export type OptionChainData = Meta & {
  window: MarketWindow;
  baseTime: string;
  spot: number;
  atm: number;
  expiry: string;
  totals: { ceOi: number; peOi: number; pcr: number };
  ce: { gainers: OptionMover[]; losers: OptionMover[] };
  pe: { gainers: OptionMover[]; losers: OptionMover[] };
  strikes: { strike: number; ceOi: number; peOi: number; ceOiChange: number; peOiChange: number }[];
  trend: { time: string; ceOi: number; peOi: number }[];
  premiumVsOi: { strike: number; series: { time: string; ceLtp: number; ceOi: number; peLtp: number; peOi: number }[] };
};

export type FuturesData = Meta & {
  window: MarketWindow;
  baseTime: string;
  expiry?: string | null;
  spot: number;
  latest: { price: number; oi: number; dayVolume: number; basis: number };
  change: { price: number; pricePct: number; oi: number; oiPct: number; volume: number; buildup: FuturesBuildup };
  counts: Record<FuturesBuildup, number>;
  series: {
    time: string;
    price: number;
    oi: number;
    volume: number;
    priceChange: number;
    oiChange: number;
    buildup: FuturesBuildup;
  }[];
};

export type GreekStrike = {
  side: OptionSide;
  strike: number;
  moneyness: "ITM" | "ATM" | "OTM";
  premium: number;
  premiumChange: number;
  delta: number;
  gamma: number;
  iv: number;
  oi: number;
  oiChange: number;
  volume: number;
  series: { time: string; premium: number; delta: number; gamma: number; oi: number; volume: number }[];
};

export type GreeksData = Meta & { window: MarketWindow; spot: number; atm: number; expiry: string; strikes: GreekStrike[] };

export type HighestOiSide = {
  strike: number;
  premium: number;
  premiumChange: number;
  oi: number;
  oiChange: number;
  oiChangePct: number;
  delta: number;
  gamma: number;
  volume: number;
  interpretation: OptionActivity;
  lastInterval: OptionActivity;
  shifts: { time: string; strike: number }[];
  series: {
    time: string;
    premium: number;
    oi: number;
    oiChange: number;
    delta: number;
    gamma: number;
    volume: number;
    interpretation: OptionActivity;
  }[];
};

export type HighestOiData = Meta & { window: MarketWindow; spot: number; expiry: string; ce: HighestOiSide; pe: HighestOiSide };

export type GlobalIndicator = {
  symbol: string;
  name: string;
  provider?: string | null;
  kind: "price" | "value";
  bias: 1 | -1;
  value: number;
  change: number;
  changePct: number;
  indiaOpen: { value: number; change: number; changePct: number };
  trend: "up" | "down" | "flat";
  effect: "supportive" | "negative" | "neutral";
  series: { time: string; value: number }[];
};

export type GlobalData = Meta & {
  window: MarketWindow;
  indiaOpenTime: string;
  asOfTime: string;
  score: number;
  sentiment: "positive" | "negative" | "mixed";
  impact: string;
  indicators: GlobalIndicator[];
  unavailable?: string[];
};

export type Decision = "BUY_CE" | "BUY_PE" | "NO_TRADE";

export type Condition = { id: string; label: string; points: number; max: number; met: boolean; required: boolean; detail: string };

export type TradePlan = {
  side: OptionSide;
  strike: number;
  instrument: string;
  premium: number;
  delta: number;
  entry: number;
  stopLoss: number;
  target1: number;
  target2: number;
  rewardRisk: number;
  invalidation: number;
  trailing: string;
  exits: string[];
};

export type SignalsData = Meta & {
  asOfTime: string;
  spot: number;
  futures: number;
  expiry: string;
  decision: Decision;
  scores: { bull: number; bear: number; max: number; buyAt: number };
  conditions: { bull: Condition[]; bear: Condition[] };
  plan: TradePlan | null;
  reasons: string[];
  timeline: { time: string; decision: Decision; bullScore: number; bearScore: number }[];
};

const get =
  <T>(path: string) =>
  (window: MarketWindow) =>
    authedRequest<T>(`/api/market/${path}?window=${window}`);

export const getOptionChain = get<OptionChainData>("option-chain");
export const getFutures = get<FuturesData>("futures");
export const getGreeks = get<GreeksData>("greeks");
export const getHighestOi = get<HighestOiData>("highest-oi");
export const getGlobal = get<GlobalData>("global");
export const getSignals = get<SignalsData>("signals");
