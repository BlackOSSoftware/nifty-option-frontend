import type { ReactNode } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { GuestOnly } from "@/components/auth/guards";

// The shell lives in the layout so it stays mounted while switching between /login and /register.
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <GuestOnly>
        <AuthShell />
      </GuestOnly>
      {children}
    </>
  );
}
