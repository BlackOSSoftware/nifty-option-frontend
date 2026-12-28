import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/guards";
import { SignalsSection } from "@/components/market/signals-section";

export const metadata: Metadata = { title: "Trade signal" };

export default function SignalsPage() {
  return (
    <RequireAuth>
      <SignalsSection />
    </RequireAuth>
  );
}
