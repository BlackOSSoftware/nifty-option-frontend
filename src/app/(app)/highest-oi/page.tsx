import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/guards";
import { HighestOiSection } from "@/components/market/highest-oi-section";

export const metadata: Metadata = { title: "Highest OI strikes" };

export default function HighestOiPage() {
  return (
    <RequireAuth>
      <HighestOiSection />
    </RequireAuth>
  );
}
