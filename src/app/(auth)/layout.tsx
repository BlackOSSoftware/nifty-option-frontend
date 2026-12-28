import { ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { Brand } from "@/components/brand";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <aside className="hidden flex-col justify-between border-r border-border bg-surface p-10 lg:flex xl:p-14">
        <Brand />
        <div className="max-w-md space-y-4">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight xl:text-4xl">
            Institutional-style NIFTY options analysis
          </h2>
          <p className="text-muted">
            Option chain OI, futures buildup, Greeks and global cues in one place, updated every 5 minutes.
          </p>
        </div>
        <p className="flex items-center gap-2 text-sm text-muted">
          <ShieldCheck className="size-4 text-success" aria-hidden />
          Your session is encrypted and protected.
        </p>
      </aside>

      <main className="flex flex-col items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-sm">
          <Brand className="mb-8 justify-center lg:hidden" />
          {children}
        </div>
      </main>
    </div>
  );
}
