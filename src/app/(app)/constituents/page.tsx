import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/guards";
import { ConstituentsSection } from "@/components/market/constituents-section";

export const metadata: Metadata = { title: "NIFTY 50 constituents" };

export default function ConstituentsPage() {
  return (
    <RequireAuth>
      <ConstituentsSection />
    </RequireAuth>
  );
}
