import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/guards";
import { FuturesSection } from "@/components/market/futures-section";

export const metadata: Metadata = { title: "NIFTY futures" };

export default function FuturesPage() {
  return (
    <RequireAuth>
      <FuturesSection />
    </RequireAuth>
  );
}
