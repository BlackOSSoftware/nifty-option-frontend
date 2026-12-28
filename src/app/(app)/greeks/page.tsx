import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/guards";
import { GreeksSection } from "@/components/market/greeks-section";

export const metadata: Metadata = { title: "Option Greeks" };

export default function GreeksPage() {
  return (
    <RequireAuth>
      <GreeksSection />
    </RequireAuth>
  );
}
