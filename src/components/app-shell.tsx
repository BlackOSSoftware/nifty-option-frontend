"use client";

import { LayoutDashboard, LogOut, UserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { BottomNav } from "@/components/bottom-nav";
import { Brand } from "@/components/brand";
import { ANALYSIS_SECTIONS } from "@/components/market/sections";
import { Spinner } from "@/components/ui/spinner";

type NavItem = { href: string; label: string; icon: LucideIcon };

const NAV_GROUPS: { label?: string; items: NavItem[] }[] = [
  { items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }] },
  { label: "Analysis", items: ANALYSIS_SECTIONS },
  { label: "Account", items: [{ href: "/settings", label: "Profile", icon: UserRound }] },
];

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="space-y-5">
      {NAV_GROUPS.map((group, gi) => (
        <div key={group.label ?? gi}>
          {group.label && (
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted/80">{group.label}</p>
          )}
          <ul className="space-y-1">
            {group.items.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={`flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
                      active ? "bg-primary/10 text-primary" : "text-muted hover:bg-surface-2 hover:text-foreground"
                    }`}
                  >
                    <Icon className="size-[18px] shrink-0" aria-hidden />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function UserInfo({ name, email }: { name: string; email: string }) {
  return (
    <>
      <span
        className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/15 text-sm font-semibold text-primary"
        aria-hidden
      >
        {initials(name)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{name}</p>
        <p className="truncate text-xs text-muted">{email}</p>
      </div>
    </>
  );
}

function UserCard({ onProfile }: { onProfile?: () => void }) {
  const { user, logout } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  if (!user) return null;

  async function onLogout() {
    setSigningOut(true);
    await logout();
  }

  return (
    <div className="border-t border-border p-3">
      <div className="flex items-center gap-3 rounded-lg p-2">
        {onProfile ? (
          <Link
            href="/settings"
            onClick={onProfile}
            aria-label={`Open profile for ${user.name}`}
            className="-m-1 flex min-w-0 flex-1 items-center gap-3 rounded-lg p-1 transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
          >
            <UserInfo name={user.name} email={user.email} />
          </Link>
        ) : (
          <UserInfo name={user.name} email={user.email} />
        )}
        <button
          type="button"
          onClick={onLogout}
          disabled={signingOut}
          aria-label="Sign out"
          title="Sign out"
          className="grid size-9 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 disabled:opacity-60"
        >
          {signingOut ? <Spinner /> : <LogOut className="size-4" aria-hidden />}
        </button>
      </div>
    </div>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center px-5">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
        >
          <Brand />
        </Link>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <NavLinks onNavigate={onNavigate} />
      </div>
      <UserCard />
    </div>
  );
}

function ProfileLink() {
  const { user } = useAuth();
  const active = usePathname() === "/settings";
  if (!user) return null;
  return (
    <Link
      href="/settings"
      aria-label="Profile"
      aria-current={active ? "page" : undefined}
      className={`grid size-9 place-items-center rounded-full text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
        active ? "bg-primary text-primary-foreground" : "bg-primary/15 text-primary"
      }`}
    >
      {initials(user.name)}
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-surface lg:block">
        <SidebarContent />
      </aside>

      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-background/85 px-4 backdrop-blur sm:px-6 lg:hidden">
        <Link href="/dashboard" className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60">
          <Brand />
        </Link>
        <ProfileLink />
      </header>

      <div className="lg:pl-64">
        <main className="mx-auto w-full max-w-6xl px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-6 sm:px-6 lg:px-8 lg:pb-32 lg:pt-10">{children}</main>
      </div>

      <BottomNav renderFooter={(close) => <UserCard onProfile={close} />} />
    </div>
  );
}
