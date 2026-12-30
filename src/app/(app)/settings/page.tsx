import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/guards";
import { SettingsView } from "@/components/settings-view";

export const metadata: Metadata = { title: "Profile" };

export default function SettingsPage() {
  return (
    <RequireAuth>
      <SettingsView />
    </RequireAuth>
  );
}
