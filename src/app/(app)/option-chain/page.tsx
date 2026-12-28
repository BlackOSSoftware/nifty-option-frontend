import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/guards";
import { OptionChainSection } from "@/components/market/option-chain-section";

export const metadata: Metadata = { title: "Option chain OI" };

export default function OptionChainPage() {
  return (
    <RequireAuth>
      <OptionChainSection />
    </RequireAuth>
  );
}
