"use client";

import { AnimatePresence, motion, MotionConfig, stagger, type Variants } from "framer-motion";
import { Moon, Sun } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Brand } from "@/components/brand";
import { setTheme, useTheme } from "@/lib/theme";
import { AuthShowcase } from "./auth-showcase";
import { AuthLink, AuthSwitchContext, EASE, focusRing, riseItem, SWAP, type AuthMode } from "./auth-ui";
import { LoginForm } from "./login-form";
import { RegisterForm } from "./register-form";

const MODES: Record<AuthMode, { tab: string; title: string; subtitle: string }> = {
  login: { tab: "Sign in", title: "Welcome back", subtitle: "Sign in to your account to continue." },
  register: { tab: "Create account", title: "Create your account", subtitle: "It only takes a minute." },
};

const DESKTOP = "(min-width: 64rem)";
const subscribeDesktop = (cb: () => void) => {
  const mq = window.matchMedia(DESKTOP);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const useIsDesktop = () => useSyncExternalStore(subscribeDesktop, () => window.matchMedia(DESKTOP).matches, () => true);

type PanelMotion = { dir: number; delay: number };

const panel: Variants = {
  hidden: ({ dir }: PanelMotion) => ({ opacity: 0, x: dir * 48, filter: "blur(8px)" }),
  show: ({ delay }: PanelMotion) => ({
    opacity: 1,
    x: 0,
    filter: "blur(0px)",
    transition: { duration: 0.6, ease: EASE, delay, delayChildren: stagger(0.06, { startDelay: delay }) },
    transitionEnd: { filter: "none" },
  }),
  exit: ({ dir }: PanelMotion) => ({ opacity: 0, x: dir * -48, filter: "blur(8px)", transition: { duration: 0.3, ease: "easeIn" } }),
};

function ThemeToggle() {
  const theme = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={`Switch to ${next} theme`}
      className={`grid size-10 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-surface-2/60 text-muted transition-colors hover:text-foreground ${focusRing}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={theme} initial={{ rotate: -90, opacity: 0, scale: 0.5 }} animate={{ rotate: 0, opacity: 1, scale: 1 }} exit={{ rotate: 90, opacity: 0, scale: 0.5 }} transition={{ duration: 0.2 }}>
          {theme === "dark" ? <Sun className="size-4" aria-hidden /> : <Moon className="size-4" aria-hidden />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

function ModeSwitch({ mode }: { mode: AuthMode }) {
  return (
    <nav aria-label="Account access" className="relative grid flex-1 grid-cols-2 rounded-full border border-border bg-surface-2/60 p-1">
      <motion.span
        aria-hidden
        initial={false}
        animate={{ x: mode === "register" ? "100%" : "0%" }}
        transition={{ type: "spring", stiffness: 320, damping: 30 }}
        className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 shadow-sm"
      />
      {(Object.keys(MODES) as AuthMode[]).map((m) => (
        <AuthLink
          key={m}
          to={m}
          current={m === mode}
          className={`relative grid h-8 place-items-center rounded-full text-sm font-medium transition-colors duration-300 ${m === mode ? "text-white" : "text-muted hover:text-foreground"}`}
        >
          {MODES[m].tab}
        </AuthLink>
      ))}
    </nav>
  );
}

/** Tracks the active form's height so the card resizes smoothly on small screens. */
function AutoHeight({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");

  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return;
    const observer = new ResizeObserver(() => setHeight(el.offsetHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, [enabled]);

  return (
    <motion.div initial={false} animate={{ height: enabled ? height : "auto" }} transition={{ duration: 0.45, ease: EASE }}>
      <div ref={ref} className="relative">
        {children}
      </div>
    </motion.div>
  );
}

export function AuthShell() {
  const pathname = usePathname();
  const desktop = useIsDesktop();
  const [email, setEmail] = useState("");
  const [switched, setSwitched] = useState(false);
  const mode: AuthMode = pathname === "/register" ? "register" : "login";
  const [prevMode, setPrevMode] = useState(mode);
  if (prevMode !== mode) {
    setPrevMode(mode);
    setSwitched(true);
  }

  const switchTo = useCallback((to: AuthMode) => {
    const path = `/${to}`;
    if (window.location.pathname === path) return;
    // Shallow navigation keeps this shell mounted and starts the transition immediately.
    window.history.pushState(null, "", path + window.location.search);
  }, []);

  useEffect(() => {
    document.title = `${MODES[mode].tab} · IntraTrade`;
  }, [mode]);

  const ctx = useMemo(() => ({ switchTo, email, setEmail }), [switchTo, email]);
  const swapped = desktop && mode === "register";
  const dir = mode === "register" ? 1 : -1;
  const custom: PanelMotion = { dir, delay: switched && desktop ? 0.3 : 0.05 };
  const copy = MODES[mode];

  return (
    <MotionConfig reducedMotion="user">
      <AuthSwitchContext value={ctx}>
        <div className="relative isolate flex min-h-dvh items-center justify-center overflow-hidden px-4 py-6 sm:p-6 lg:p-8">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="auth-grid absolute inset-0" />
            <div className="absolute -left-40 -top-40 size-[36rem] rounded-full bg-primary/15 blur-3xl" />
            <div className="absolute -bottom-48 -right-40 size-[36rem] rounded-full bg-indigo-500/10 blur-3xl" />
          </div>

          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.7, ease: EASE }}
            className="relative w-full max-w-lg overflow-hidden rounded-[28px] border border-border bg-surface shadow-2xl shadow-black/30 light:shadow-violet-900/10 lg:grid lg:min-h-[clamp(640px,calc(100dvh-4rem),720px)] lg:max-w-6xl lg:grid-cols-2"
          >
            <motion.main
              initial={false}
              animate={{ x: swapped ? "-100%" : "0%" }}
              transition={SWAP}
              className="flex w-full flex-col justify-center px-5 py-7 sm:px-10 sm:py-9 lg:col-start-2 lg:row-start-1 lg:px-12 xl:px-16"
            >
              <div className="mx-auto w-full max-w-md">
                <Brand className="mb-6 justify-center lg:hidden" />
                <div className="mb-7 flex items-center gap-3">
                  <ModeSwitch mode={mode} />
                  <ThemeToggle />
                </div>
                <AutoHeight enabled={!desktop}>
                  <AnimatePresence mode="popLayout" custom={custom}>
                    <motion.div
                      key={mode}
                      custom={custom}
                      variants={panel}
                      initial="hidden"
                      animate="show"
                      exit="exit"
                      onAnimationComplete={(def) => {
                        if (def !== "show" || !window.matchMedia("(pointer: fine)").matches) return;
                        const form = document.getElementById(`auth-${mode}`);
                        if (form && !form.contains(document.activeElement)) form.querySelector("input")?.focus({ preventScroll: true });
                      }}
                      id={`auth-${mode}`}
                    >
                      <motion.div variants={riseItem} className="mb-6 space-y-1.5">
                        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{copy.title}</h1>
                        <p className="text-sm text-muted">{copy.subtitle}</p>
                      </motion.div>
                      {mode === "login" ? <LoginForm /> : <RegisterForm />}
                    </motion.div>
                  </AnimatePresence>
                </AutoHeight>
              </div>
            </motion.main>

            {desktop && (
              <motion.aside initial={false} animate={{ x: swapped ? "100%" : "0%" }} transition={SWAP} className="relative z-10 col-start-1 row-start-1 hidden p-2.5 lg:block">
                <AuthShowcase mode={mode} />
              </motion.aside>
            )}
          </motion.div>
        </div>
      </AuthSwitchContext>
    </MotionConfig>
  );
}
