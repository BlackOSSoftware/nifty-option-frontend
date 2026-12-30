"use client";

import { motion } from "framer-motion";
import { Check, KeyRound, Mail, UserRound } from "lucide-react";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { apiFieldErrors, errorMessage, zodFieldErrors, type FieldErrors } from "@/lib/form";
import { PASSWORD_RULES, registerSchema } from "@/lib/validation";
import { useAuth } from "./auth-provider";
import { AuthField, AuthFooter, AuthForm, AuthItem, AuthPasswordField, AuthSubmit, EASE, useAuthSwitch } from "./auth-ui";

type RegisterField = "name" | "email" | "password" | "confirmPassword";

const STRENGTH = ["bg-danger", "bg-danger", "bg-amber-500", "bg-amber-500", "bg-success"];

function PasswordStrength({ password }: { password: string }) {
  const met = PASSWORD_RULES.map((rule) => rule.test(password));
  const score = met.filter(Boolean).length;

  return (
    <div className="mt-2.5 space-y-2">
      <div className="grid grid-cols-4 gap-1.5" aria-hidden>
        {PASSWORD_RULES.map((rule, i) => (
          <span key={rule.label} className="h-1 overflow-hidden rounded-full bg-border">
            <motion.span
              initial={false}
              animate={{ scaleX: i < score ? 1 : 0 }}
              transition={{ duration: 0.35, ease: EASE }}
              className={`block h-full origin-left rounded-full transition-colors ${STRENGTH[score]}`}
            />
          </span>
        ))}
      </div>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs" aria-label="Password requirements">
        {PASSWORD_RULES.map((rule, i) => (
          <li key={rule.label} className={`flex items-center gap-1.5 transition-colors ${met[i] ? "text-success" : "text-muted"}`}>
            <motion.span
              initial={false}
              animate={{ scale: met[i] ? [1, 1.3, 1] : 1 }}
              transition={{ duration: 0.3 }}
              className={`grid size-3.5 shrink-0 place-items-center rounded-full border transition-colors ${met[i] ? "border-success bg-success/15" : "border-muted/40"}`}
            >
              {met[i] && <Check className="size-2.5" strokeWidth={3} aria-hidden />}
            </motion.span>
            {rule.label}
            <span className="sr-only">{met[i] ? "(met)" : "(not met)"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RegisterForm() {
  const { register } = useAuth();
  const { email, setEmail } = useAuthSwitch();
  const [values, setValues] = useState({ name: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState<FieldErrors<RegisterField>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [shake, setShake] = useState(0);

  const update = (field: RegisterField) => (event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target;
    if (field === "email") setEmail(value);
    else setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = registerSchema.safeParse({ ...values, email });
    if (!parsed.success) {
      setErrors(zodFieldErrors<RegisterField>(parsed.error));
      setShake((n) => n + 1);
      return;
    }

    setSubmitting(true);
    try {
      const { name, email, password } = parsed.data;
      await register({ name, email, password });
    } catch (err) {
      setErrors(apiFieldErrors<RegisterField>(err));
      setFormError(errorMessage(err));
      setSubmitting(false);
      setShake((n) => n + 1);
    }
  }

  return (
    <AuthForm onSubmit={onSubmit} error={formError} shake={shake} className="space-y-3.5">
      <AuthItem className="grid items-start gap-3.5 sm:grid-cols-2">
        <AuthField label="Full name" icon={UserRound} name="name" autoComplete="name" placeholder="Your name" value={values.name} onChange={update("name")} error={errors.name} />
        <AuthField
          label="Email"
          icon={Mail}
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          value={email}
          onChange={update("email")}
          error={errors.email}
        />
      </AuthItem>

      <AuthItem>
        <AuthPasswordField
          label="Password"
          name="password"
          autoComplete="new-password"
          placeholder="Create a strong password"
          value={values.password}
          onChange={update("password")}
          error={errors.password}
        />
        <PasswordStrength password={values.password} />
      </AuthItem>

      <AuthItem>
        <AuthPasswordField
          label="Confirm password"
          icon={KeyRound}
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          value={values.confirmPassword}
          onChange={update("confirmPassword")}
          error={errors.confirmPassword}
        />
      </AuthItem>

      <AuthItem className="pt-1">
        <AuthSubmit loading={submitting} loadingText="Creating account…">
          Create account
        </AuthSubmit>
      </AuthItem>

      <AuthItem>
        <AuthFooter text="Already have an account?" to="login" cta="Sign in" />
      </AuthItem>
    </AuthForm>
  );
}
