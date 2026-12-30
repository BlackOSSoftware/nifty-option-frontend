"use client";

import { House, LayoutGrid, UserRound, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ANALYSIS_SECTIONS } from "@/components/market/sections";

type Item = { href: string; label: string; icon: LucideIcon };

const section = (href: string, label?: string): Item => {
  const s = ANALYSIS_SECTIONS.find((x) => x.href === href)!;
  return { href, label: label ?? s.label, icon: s.icon };
};

const LEFT: Item[] = [{ href: "/dashboard", label: "Home", icon: House }, section("/option-chain", "Options")];
const CENTER = section("/signals");
const RIGHT: Item[] = [section("/futures")];
const PINNED = new Set([...LEFT, CENTER, ...RIGHT].map((i) => i.href));
const MORE = ANALYSIS_SECTIONS.filter((s) => !PINNED.has(s.href));

// Desktop has room for every page, so it skips the More sheet.
const DESKTOP_LEFT: Item[] = [LEFT[0], section("/constituents"), LEFT[1], section("/futures")];
const DESKTOP_RIGHT: Item[] = [section("/greeks"), section("/highest-oi"), section("/global"), { href: "/settings", label: "Profile", icon: UserRound }];

const focus = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/60";
const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

function Tab({ icon: Icon, label, active }: { icon: LucideIcon; label: string; active: boolean }) {
  return (
    <>
      <span className={`grid h-7 w-12 place-items-center rounded-full transition-colors duration-200 ${active ? "bg-primary/15" : ""}`}>
        <Icon className={`size-5 transition-transform duration-200 ${active ? "scale-110" : ""}`} aria-hidden />
      </span>
      <span className="max-w-full truncate px-0.5 text-[11px] font-medium">{label}</span>
    </>
  );
}

const tabClass = (active: boolean) =>
  `flex h-16 w-full flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${focus} ${active ? "text-primary" : "text-muted hover:text-foreground"}`;

function CenterTab({ active, desktop }: { active: boolean; desktop?: boolean }) {
  const Icon = CENTER.icon;
  return (
    <li>
      <Link
        href={CENTER.href}
        aria-current={active ? "page" : undefined}
        className={`group relative flex h-16 flex-col items-center justify-end rounded-xl pb-[9px] ${focus} ${active ? "text-primary" : "text-muted hover:text-foreground"}`}
      >
        <span
          className={`absolute -top-5 grid size-13 place-items-center rounded-full border-4 bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-md shadow-violet-500/20 transition-transform group-hover:-translate-y-0.5 group-active:scale-95 motion-reduce:transition-none ${
            desktop ? "border-surface" : "border-background"
          }`}
        >
          <Icon className={`size-5 ${active ? "fill-current" : ""}`} aria-hidden />
        </span>
        <span className="text-[11px] font-medium">{CENTER.label}</span>
      </Link>
    </li>
  );
}

/** Bottom navigation: a full dock on desktop, five tabs plus a More sheet below lg. `renderFooter` fills the bottom of that sheet. */
export function BottomNav({ renderFooter }: { renderFooter: (close: () => void) => ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const moreRef = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);
  const current = MORE.find((i) => isActive(pathname, i.href));

  useEffect(() => {
    if (!open) return;
    const trigger = moreRef.current;
    closeRef.current?.focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const desktop = window.matchMedia("(min-width: 64rem)");
    const onResize = () => desktop.matches && setOpen(false);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    desktop.addEventListener("change", onResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      desktop.removeEventListener("change", onResize);
      trigger?.focus({ preventScroll: true });
    };
  }, [open]);

  const link = ({ href, label, icon }: Item) => {
    const active = isActive(pathname, href);
    return (
      <li key={href} className="min-w-0">
        <Link href={href} aria-current={active ? "page" : undefined} className={tabClass(active)}>
          <Tab icon={icon} label={label} active={active} />
        </Link>
      </li>
    );
  };

  const centerActive = isActive(pathname, CENTER.href);

  return (
    <>
      <nav aria-label="Bottom navigation" className="pointer-events-none fixed bottom-4 left-64 right-0 z-30 hidden px-4 lg:block">
        <ul className="pointer-events-auto mx-auto grid max-w-3xl grid-cols-9 rounded-2xl border border-border bg-surface/95 px-2 shadow-lg shadow-black/20 backdrop-blur">
          {DESKTOP_LEFT.map(link)}
          <CenterTab active={centerActive} desktop />
          {DESKTOP_RIGHT.map(link)}
        </ul>
      </nav>

      <nav
        aria-label="Bottom navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.35)] backdrop-blur lg:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-5 px-1">
          {LEFT.map(link)}
          <CenterTab active={centerActive} />
          {RIGHT.map(link)}
          <li className="min-w-0">
            <button
              ref={moreRef}
              type="button"
              onClick={() => setOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-controls="more-sheet"
              aria-label={current ? `More, currently on ${current.label}` : "More"}
              className={tabClass(Boolean(current))}
            >
              <Tab icon={current?.icon ?? LayoutGrid} label={current?.label ?? "More"} active={Boolean(current)} />
            </button>
          </li>
        </ul>
      </nav>

      <div className={`fixed inset-0 z-40 overflow-hidden lg:hidden ${open ? "" : "pointer-events-none"}`} inert={!open}>
        <div className={`absolute inset-0 bg-black/50 transition-opacity motion-reduce:transition-none ${open ? "opacity-100" : "opacity-0"}`} onClick={close} aria-hidden />
        <div
          id="more-sheet"
          role="dialog"
          aria-modal="true"
          aria-label="More pages"
          className={`absolute inset-x-0 bottom-0 mx-auto max-h-[85dvh] max-w-lg overflow-y-auto rounded-t-3xl border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] shadow-xl transition-transform duration-300 ease-out motion-reduce:transition-none ${
            open ? "translate-y-0" : "translate-y-full"
          }`}
        >
          <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-border" aria-hidden />
          <div className="flex items-center justify-between px-5 pb-2 pt-2">
            <h2 className="text-base font-semibold">More</h2>
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              aria-label="Close menu"
              className={`grid size-9 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-foreground ${focus}`}
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <ul className="grid grid-cols-2 gap-2.5 px-4 pb-5 pt-1">
            {MORE.map(({ href, label, icon: Icon, description }) => {
              const active = isActive(pathname, href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={close}
                    aria-current={active ? "page" : undefined}
                    className={`flex h-full flex-col gap-2.5 rounded-2xl border p-3.5 transition-colors ${focus} ${
                      active ? "border-primary/50 bg-primary/10" : "border-border bg-surface-2/40 hover:bg-surface-2"
                    }`}
                  >
                    <span className="grid size-9 place-items-center rounded-xl bg-primary/12 text-primary">
                      <Icon className="size-[18px]" aria-hidden />
                    </span>
                    <span>
                      <span className={`block text-sm font-semibold ${active ? "text-primary" : ""}`}>{label}</span>
                      <span className="mt-0.5 block text-xs leading-snug text-muted">{description}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {renderFooter(close)}
        </div>
      </div>
    </>
  );
}
