import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/guards";
import { GlobalSection } from "@/components/market/global-section";

export const metadata: Metadata = { title: "Global indicators" };

export default function GlobalPage() {
  return (
    <RequireAuth>
      <GlobalSection />
    </RequireAuth>
  );
}
