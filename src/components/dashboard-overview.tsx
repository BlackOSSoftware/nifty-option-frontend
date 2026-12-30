import { ArrowRight, ArrowUpRight, Calendar, LayoutGrid, Mail, ShieldCheck, UserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import { ANALYSIS_SECTIONS } from "@/components/market/sections";
import type { User } from "@/lib/api";

const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** Gradient start and end for each analysis card. */
const ACCENTS: Record<string, [string, string]> = {
  "/signals": ["#7c3aed", "#c026d3"],
  "/constituents": ["#0ea5e9", "#2563eb"],
  "/option-chain": ["#10b981", "#0d9488"],
  "/futures": ["#f59e0b", "#ea580c"],
  "/greeks": ["#6366f1", "#8b5cf6"],
  "/highest-oi": ["#f43f5e", "#db2777"],
  "/global": ["#06b6d4", "#0891b2"],
};

const accentStyle = (href: string) => {
  const [from, to] = ACCENTS[href] ?? ACCENTS["/signals"];
  return { "--from": from, "--to": to } as CSSProperties;
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function DetailRow({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-surface-2/70 px-3 py-2.5 xl:py-3.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/12 text-primary">
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0">
        <dt className="text-xs text-muted">{label}</dt>
        <dd className="truncate text-sm font-medium" title={value}>
          {value}
        </dd>
      </div>
    </div>
  );
}

function AccountCard({ user }: { user: User }) {
  return (
    <section className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm xl:col-span-4">
      <div className="relative h-24 shrink-0 overflow-hidden bg-gradient-to-br from-[#6d28d9] via-[#a21caf] to-[#2563eb]">
        <div aria-hidden className="absolute -right-8 -top-12 size-40 rounded-full bg-white/15" />
        <div aria-hidden className="absolute -bottom-16 right-16 size-32 rounded-full bg-white/10" />
        <h2 className="relative px-5 pt-4 text-sm font-semibold text-white">Your account</h2>
      </div>

      <div className="flex flex-1 flex-col gap-4 px-5 pb-5">
        <div className="relative -mt-9 flex items-end justify-between gap-3">
          <span
            aria-hidden
            className="grid size-[4.5rem] place-items-center rounded-2xl border-4 border-surface bg-gradient-to-br from-violet-500 to-fuchsia-500 text-xl font-bold text-white shadow-lg shadow-violet-500/30"
          >
            {initials(user.name)}
          </span>
          <span className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-success/12 px-2.5 py-1 text-xs font-medium text-success">
            {user.isAdmin ? (
              <>
                <ShieldCheck className="size-3.5" aria-hidden />
                Admin
              </>
            ) : (
              <>
                <span aria-hidden className="size-1.5 rounded-full bg-success" />
                Active
              </>
            )}
          </span>
        </div>

        <dl className="grid gap-2 sm:grid-cols-[auto_minmax(0,1fr)_auto] xl:grid-cols-1 xl:gap-3">
          <DetailRow icon={UserRound} label="Name" value={user.name} />
          <DetailRow icon={Mail} label="Email" value={user.email} />
          <DetailRow icon={Calendar} label="Member since" value={dateFormat.format(new Date(user.createdAt))} />
        </dl>

        <Link
          href="/settings"
          className="group mt-auto flex items-center justify-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-4 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
        >
          Manage profile
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden />
        </Link>
      </div>
    </section>
  );
}

function AnalysisCards() {
  const [featured, ...rest] = ANALYSIS_SECTIONS;
  const FeaturedIcon = featured.icon;

  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm xl:col-span-8">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-md shadow-violet-500/30">
            <LayoutGrid className="size-4" aria-hidden />
          </span>
          <div>
            <h2 className="text-base font-semibold leading-tight">Analysis sections</h2>
            <p className="text-xs text-muted">Pick a view to dig into the market</p>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-medium text-muted">
          {ANALYSIS_SECTIONS.length} tools
        </span>
      </div>

      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        <li className="sm:col-span-2">
          <Link
            href={featured.href}
            className="group relative isolate flex items-center gap-4 overflow-hidden rounded-xl bg-gradient-to-r from-[#6d28d9] via-[#7e22ce] to-[#a21caf] p-4 text-white shadow-lg shadow-violet-600/25 transition-[translate,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-violet-600/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface motion-reduce:transition-none"
          >
            <svg
              aria-hidden
              viewBox="0 0 200 60"
              preserveAspectRatio="none"
              className="absolute inset-y-0 right-0 -z-10 h-full w-2/3 opacity-20"
            >
              <path d="M0 52 L30 40 L55 46 L85 26 L110 34 L140 16 L165 22 L200 4 V60 H0Z" fill="white" fillOpacity="0.5" />
              <path d="M0 52 L30 40 L55 46 L85 26 L110 34 L140 16 L165 22 L200 4" fill="none" stroke="white" strokeWidth="2" />
            </svg>
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white/20 ring-1 ring-white/30">
              <FeaturedIcon className="size-6" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-base font-semibold">{featured.label}</span>
              <span className="block text-sm text-white/85">{featured.description}</span>
            </span>
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-violet-700 transition-transform group-hover:translate-x-1 motion-reduce:transition-none">
              <ArrowRight className="size-4" aria-hidden />
            </span>
          </Link>
        </li>

        {rest.map(({ href, label, icon: Icon, description }) => (
          <li key={href} style={accentStyle(href)}>
            <Link
              href={href}
              className="group relative isolate flex h-full items-center gap-3.5 overflow-hidden rounded-xl border border-border bg-background/40 p-3.5 transition-[translate,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[var(--from)] hover:shadow-[0_10px_24px_-14px_var(--from)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--from)] motion-reduce:transition-none"
            >
              <span
                aria-hidden
                className="absolute -right-8 -top-8 -z-10 size-24 rounded-full bg-[var(--from)] opacity-10 blur-xl transition-opacity group-hover:opacity-30"
              />
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[var(--from)] to-[var(--to)] text-white shadow-[0_6px_14px_-6px_var(--to)] transition-transform group-hover:scale-105 motion-reduce:transition-none">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{label}</span>
                <span className="mt-0.5 block text-xs leading-snug text-muted">{description}</span>
              </span>
              <ArrowUpRight
                className="size-4 shrink-0 text-muted transition-[translate,color] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--from)] motion-reduce:transition-none"
                aria-hidden
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function DashboardOverview({ user }: { user: User }) {
  return (
    <div className="grid gap-5 xl:grid-cols-12">
      <AccountCard user={user} />
      <AnalysisCards />
    </div>
  );
}
