import { ChartColumnBig, ChartLine, Crosshair, Globe, Layers, Sigma, Zap, type LucideIcon } from "lucide-react";

export type AnalysisSection = { href: string; label: string; icon: LucideIcon; description: string };

export const ANALYSIS_SECTIONS: AnalysisSection[] = [
  { href: "/signals", label: "Signals", icon: Zap, description: "BUY CE, BUY PE or NO TRADE with a full trade plan" },
  { href: "/constituents", label: "Constituents", icon: ChartColumnBig, description: "NIFTY 50 movers, breadth and index impact" },
  { href: "/option-chain", label: "Option chain", icon: Layers, description: "Call and put OI build-up, writing and unwinding" },
  { href: "/futures", label: "Futures", icon: ChartLine, description: "Price against OI: long or short buildup" },
  { href: "/greeks", label: "Greeks", icon: Sigma, description: "Delta and gamma around the ATM strike" },
  { href: "/highest-oi", label: "Highest OI", icon: Crosshair, description: "Today's support and resistance from OI" },
  { href: "/global", label: "Global", icon: Globe, description: "US markets, VIX, crude and the dollar" },
];
