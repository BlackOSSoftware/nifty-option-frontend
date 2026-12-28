"use client";

import { ArrowRight, Calendar, Mail, User } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import dashboardBannerLight from "@/assets/dashboard-banner-light.jpg";
import dashboardBanner from "@/assets/dashboard-banner.jpg";
import { useAuth } from "@/components/auth/auth-provider";
// import { ConstituentsSection } from "@/components/market/constituents-section";
import { ANALYSIS_SECTIONS } from "@/components/market/sections";
import { ObjectiveHighlight } from "@/components/objective-highlight";

const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });
const BANNER_SIZES = "(min-width: 1280px) 1088px, (min-width: 1024px) calc(100vw - 20rem), 100vw";

function DetailRow({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 py-3.5">
      <span className="mt-0.5 text-muted">{icon}</span>
      <div className="min-w-0">
        <dt className="text-xs text-muted">{label}</dt>
        <dd className="truncate text-sm font-medium">{value}</dd>
      </div>
    </div>
  );
}

export function DashboardView() {
  const { user } = useAuth();
  if (!user) return null;

  const firstName = user.name.split(/\s+/)[0];

  return (
    <div className="space-y-6">
      <section className="relative isolate overflow-hidden rounded-2xl border border-border bg-[#0b0f17] light:bg-[#f3f6fb]">
        {/* Both variants are in the DOM so the banner follows the theme switch without a flash. */}
        <div className="absolute inset-0 -z-10 light:hidden">
          <Image
            src={dashboardBanner}
            alt=""
            loading="eager"
            placeholder="blur"
            sizes={BANNER_SIZES}
            className="absolute inset-0 size-full object-cover object-[70%_center]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0b0f17] via-[#0b0f17]/75 to-transparent sm:via-[#0b0f17]/50" />
        </div>
        <div className="absolute inset-0 -z-10 hidden light:block">
          <Image
            src={dashboardBannerLight}
            alt=""
            loading="eager"
            placeholder="blur"
            sizes={BANNER_SIZES}
            className="absolute inset-0 size-full object-cover object-[85%_center] opacity-45 sm:left-auto sm:opacity-100 sm:w-auto sm:max-w-none sm:[mask-image:linear-gradient(to_right,transparent,black_35%)]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#f3f6fb] via-[#f3f6fb]/85 to-transparent sm:via-[#f3f6fb]/40" />
        </div>

        <div className="flex min-h-44 max-w-md flex-col justify-center gap-2 p-6 sm:min-h-56 sm:p-8 lg:min-h-64 lg:p-10">
          <p className="text-shine text-xs font-medium uppercase tracking-wider [--shine-base:#c4b5fd] [--shine-highlight:#ffffff] light:[--shine-base:#7c3aed] light:[--shine-highlight:#c4b5fd]">
            Options analysis
          </p>
          <h1 className="text-shine pb-1 text-2xl font-semibold tracking-tight drop-shadow-[0_0_18px_rgba(139,92,246,0.4)] [--shine-base:#ece9f5] [--shine-highlight:#a78bfa] light:drop-shadow-none light:[--shine-base:#151129] light:[--shine-highlight:#8b5cf6] sm:text-3xl lg:text-4xl">
            Welcome, {firstName}
          </h1>
          <p className="text-shine text-sm [animation-delay:0.6s] [--shine-base:#94a3b8] [--shine-highlight:#ffffff] light:[--shine-base:#4b4565] light:[--shine-highlight:#7c3aed] sm:text-base">
            Option chain OI, futures buildup and Greeks for NIFTY, in one place.
          </p>
        </div>
      </section>

      <ObjectiveHighlight />

      {/* <ConstituentsSection /> */}

      <div className="grid gap-4 md:grid-cols-5">
        <section className="rounded-xl border border-border bg-surface p-5 md:col-span-2">
          <h2 className="text-sm font-semibold">Your account</h2>
          <dl className="mt-1 divide-y divide-border">
            <DetailRow icon={<User className="size-4" aria-hidden />} label="Name" value={user.name} />
            <DetailRow icon={<Mail className="size-4" aria-hidden />} label="Email" value={user.email} />
            <DetailRow
              icon={<Calendar className="size-4" aria-hidden />}
              label="Member since"
              value={dateFormat.format(new Date(user.createdAt))}
            />
          </dl>
        </section>

        <section className="rounded-xl border border-border bg-surface p-5 md:col-span-3">
          <h2 className="text-sm font-semibold">Analysis sections</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {ANALYSIS_SECTIONS.map(({ href, label, icon: Icon, description }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="group flex h-full items-start gap-3 rounded-lg border border-border p-3 transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1 text-sm font-medium">
                      {label}
                      <ArrowRight className="size-3.5 text-muted opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
                    </span>
                    <span className="block text-xs text-muted">{description}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
