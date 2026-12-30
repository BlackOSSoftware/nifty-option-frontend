"use client";

import { AnimatePresence, motion, useAnimate, useReducedMotion, type Variants } from "framer-motion";
import { ArrowRight, Check, Eye, EyeOff, LockKeyhole, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { createContext, use, useEffect, useId, useState, type ChangeEvent, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";
import { ErrorAlert } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";

export type AuthMode = "login" | "register";

export const EASE = [0.22, 1, 0.36, 1] as const;
export const SWAP = { duration: 0.8, ease: [0.65, 0, 0.25, 1] as const };
export const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60";

export const AuthSwitchContext = createContext<{
  switchTo: (mode: AuthMode) => void;
  email: string;
  setEmail: (email: string) => void;
}>({ switchTo: () => {}, email: "", setEmail: () => {} });

export const useAuthSwitch = () => use(AuthSwitchContext);

export const riseItem: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};

export function AuthLink({ to, className, children, current }: { to: AuthMode; className?: string; children: ReactNode; current?: boolean }) {
  const { switchTo } = useAuthSwitch();
  return (
    <Link
      href={`/${to}`}
      prefetch={false}
      aria-current={current ? "page" : undefined}
      onNavigate={(event) => {
        event.preventDefault();
        switchTo(to);
      }}
      className={`${focusRing} ${className ?? ""}`}
    >
      {children}
    </Link>
  );
}

/** Form shell that staggers its fields in and shakes gently on a failed submit. */
export function AuthForm({
  onSubmit,
  error,
  shake,
  className = "space-y-4",
  children,
}: {
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  error: string | null;
  shake: number;
  className?: string;
  children: ReactNode;
}) {
  const [scope, animate] = useAnimate<HTMLFormElement>();
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!shake || reduced || !scope.current) return;
    void animate(scope.current, { x: [0, -8, 7, -5, 3, 0] }, { duration: 0.4 });
  }, [shake, reduced, animate, scope]);

  return (
    <form ref={scope} onSubmit={onSubmit} noValidate>
      <AnimatePresence initial={false}>
        {error && (
          <motion.div
            key="error"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="pb-4">
              <ErrorAlert message={error} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className={className}>{children}</div>
    </form>
  );
}

export function AuthItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div variants={riseItem} className={className}>
      {children}
    </motion.div>
  );
}

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  label: string;
  icon: LucideIcon;
  error?: string;
  trailing?: ReactNode;
};

export function AuthField({ label, icon: Icon, error, trailing, ...props }: FieldProps) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-foreground/90">
        {label}
      </label>
      <div className="group relative">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`auth-input peer h-11 w-full rounded-xl border bg-surface-2/60 pl-10 text-base text-foreground outline-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-muted/60 focus:bg-surface focus:ring-4 sm:text-sm ${
            error ? "border-danger/70 focus:ring-danger/15" : "border-border hover:border-primary/40 focus:border-primary focus:ring-primary/15"
          } ${trailing ? "pr-11" : "pr-3"}`}
          {...props}
        />
        <Icon
          className={`pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 transition-colors duration-200 ${
            error ? "text-danger" : "text-muted peer-focus:text-primary"
          }`}
          aria-hidden
        />
        {trailing && <div className="absolute inset-y-0 right-0 flex items-center pr-1">{trailing}</div>}
      </div>
      <AnimatePresence initial={false}>
        {error && (
          <motion.p
            key="error"
            id={errorId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="overflow-hidden text-xs text-danger"
          >
            <span className="block pt-1.5">{error}</span>
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

export function AuthPasswordField({ icon = LockKeyhole, ...props }: Omit<FieldProps, "type" | "trailing" | "icon"> & { icon?: LucideIcon }) {
  const [visible, setVisible] = useState(false);
  return (
    <AuthField
      {...props}
      icon={icon}
      type={visible ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className={`grid size-9 place-items-center rounded-lg text-muted transition-colors hover:text-foreground ${focusRing}`}
          aria-label={visible ? "Hide password" : "Show password"}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={visible ? "hide" : "show"}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{ duration: 0.12 }}
            >
              {visible ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
            </motion.span>
          </AnimatePresence>
        </button>
      }
    />
  );
}

export function AuthCheckbox({ checked, onChange, children }: { checked: boolean; onChange: (event: ChangeEvent<HTMLInputElement>) => void; children: ReactNode }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-muted select-none hover:text-foreground">
      <span className="relative grid size-[18px] place-items-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          className={`peer absolute inset-0 size-full cursor-pointer appearance-none rounded-md border border-muted/50 bg-surface-2 transition-colors checked:border-primary checked:bg-primary ${focusRing}`}
        />
        <motion.span initial={false} animate={{ scale: checked ? 1 : 0, opacity: checked ? 1 : 0 }} transition={{ type: "spring", stiffness: 500, damping: 25 }} className="pointer-events-none relative text-white">
          <Check className="size-3" strokeWidth={3} aria-hidden />
        </motion.span>
      </span>
      {children}
    </label>
  );
}

export function AuthSubmit({ loading, loadingText, children }: { loading: boolean; loadingText: string; children: ReactNode }) {
  return (
    <motion.button
      type="submit"
      disabled={loading}
      aria-busy={loading || undefined}
      whileHover={loading ? undefined : "hover"}
      whileTap={loading ? undefined : { scale: 0.98 }}
      className="group relative isolate flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-violet-600 via-violet-600 to-indigo-600 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 ring-1 ring-inset ring-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-70"
    >
      <motion.span
        aria-hidden
        initial={{ x: "-120%" }}
        variants={{ hover: { x: "120%", transition: { duration: 0.8, ease: "easeInOut" } } }}
        className="absolute inset-0 -z-10 bg-gradient-to-r from-transparent via-white/20 to-transparent"
      />
      {loading && <Spinner />}
      {loading ? loadingText : children}
      {!loading && (
        <motion.span variants={{ hover: { x: 4 } }} transition={{ type: "spring", stiffness: 400, damping: 20 }}>
          <ArrowRight className="size-4" aria-hidden />
        </motion.span>
      )}
    </motion.button>
  );
}

export function AuthFooter({ text, to, cta }: { text: string; to: AuthMode; cta: string }) {
  return (
    <p className="text-center text-sm text-muted">
      {text}{" "}
      <AuthLink to={to} className="rounded font-semibold text-primary underline-offset-4 hover:underline">
        {cta}
      </AuthLink>
    </p>
  );
}
