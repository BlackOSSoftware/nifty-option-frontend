"use client";

import { Check, Moon, Sun, type LucideIcon } from "lucide-react";
import { UpstoxSettings } from "@/components/market/upstox-settings";
import { setTheme, useTheme, type Theme } from "@/lib/theme";

type ThemeOption = {
  value: Theme;
  label: string;
  description: string;
  icon: LucideIcon;
  preview: { background: string; surface: string; line: string; accent: string };
};

const THEME_OPTIONS: ThemeOption[] = [
  {
    value: "dark",
    label: "Dark",
    description: "Easy on the eyes during long market hours.",
    icon: Moon,
    preview: { background: "#0c0a14", surface: "#14111f", line: "#2b2545", accent: "#8b5cf6" },
  },
  {
    value: "light",
    label: "Light",
    description: "Bright and clear, good for daytime use.",
    icon: Sun,
    preview: { background: "#f7f5fc", surface: "#ffffff", line: "#e5dff2", accent: "#7c3aed" },
  },
];

function ThemePreview({ colors }: { colors: ThemeOption["preview"] }) {
  return (
    <div
      className="flex h-24 overflow-hidden rounded-md border"
      style={{ background: colors.background, borderColor: colors.line }}
      aria-hidden
    >
      <div className="w-1/4 space-y-1.5 border-r p-2" style={{ background: colors.surface, borderColor: colors.line }}>
        <div className="h-1.5 w-3/4 rounded-full" style={{ background: colors.accent }} />
        <div className="h-1.5 w-full rounded-full" style={{ background: colors.line }} />
        <div className="h-1.5 w-2/3 rounded-full" style={{ background: colors.line }} />
      </div>
      <div className="flex-1 space-y-2 p-2.5">
        <div className="h-2 w-1/2 rounded-full" style={{ background: colors.line }} />
        <div className="grid grid-cols-2 gap-2">
          <div className="h-10 rounded border" style={{ background: colors.surface, borderColor: colors.line }} />
          <div className="h-10 rounded border" style={{ background: colors.surface, borderColor: colors.line }} />
        </div>
      </div>
    </div>
  );
}

export function SettingsView() {
  const theme = useTheme();

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Settings</h1>
        <p className="text-sm text-muted">Manage your preferences and data connection.</p>
      </div>

      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <div className="mb-5 space-y-1">
          <h2 className="font-semibold">Appearance</h2>
          <p className="text-sm text-muted">Choose how IntraTrade looks on this device.</p>
        </div>

        <fieldset>
          <legend className="sr-only">Theme</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {THEME_OPTIONS.map((option) => {
              const selected = theme === option.value;
              const Icon = option.icon;
              return (
                <label
                  key={option.value}
                  className={`relative cursor-pointer rounded-xl border p-3 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-primary/60 ${
                    selected ? "border-primary bg-primary/5" : "border-border hover:border-muted/50"
                  }`}
                >
                  <input
                    type="radio"
                    name="theme"
                    value={option.value}
                    checked={selected}
                    onChange={() => setTheme(option.value)}
                    className="sr-only"
                  />
                  <ThemePreview colors={option.preview} />
                  <div className="mt-3 flex items-start gap-2.5">
                    <Icon className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{option.label}</p>
                      <p className="text-xs text-muted">{option.description}</p>
                    </div>
                    <span
                      className={`grid size-5 shrink-0 place-items-center rounded-full border ${
                        selected ? "border-primary bg-primary text-primary-foreground" : "border-border"
                      }`}
                      aria-hidden
                    >
                      {selected && <Check className="size-3" />}
                    </span>
                  </div>
                </label>
              );
            })}
          </div>
        </fieldset>
      </section>

      <UpstoxSettings />
    </div>
  );
}
