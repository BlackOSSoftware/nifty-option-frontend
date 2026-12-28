"use client";

import { Check, X } from "lucide-react";
import Link from "next/link";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { ErrorAlert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, PasswordField } from "@/components/ui/field";
import { apiFieldErrors, errorMessage, zodFieldErrors, type FieldErrors } from "@/lib/form";
import { PASSWORD_RULES, registerSchema } from "@/lib/validation";
import { useAuth } from "./auth-provider";

type RegisterField = "name" | "email" | "password" | "confirmPassword";

export function RegisterForm() {
  const { register } = useAuth();
  const [values, setValues] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState<FieldErrors<RegisterField>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (field: RegisterField) => (event: ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [field]: event.target.value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = registerSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(zodFieldErrors<RegisterField>(parsed.error));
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
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {formError && <ErrorAlert message={formError} />}

      <Field
        label="Full name"
        name="name"
        autoComplete="name"
        placeholder="Your name"
        value={values.name}
        onChange={update("name")}
        error={errors.name}
        autoFocus
      />

      <Field
        label="Email"
        type="email"
        name="email"
        autoComplete="email"
        inputMode="email"
        placeholder="you@example.com"
        value={values.email}
        onChange={update("email")}
        error={errors.email}
      />

      <div className="space-y-2.5">
        <PasswordField
          label="Password"
          name="password"
          autoComplete="new-password"
          placeholder="Create a strong password"
          value={values.password}
          onChange={update("password")}
          error={errors.password}
        />
        <ul className="grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-2" aria-label="Password requirements">
          {PASSWORD_RULES.map((rule) => {
            const met = rule.test(values.password);
            return (
              <li key={rule.label} className={`flex items-center gap-1.5 ${met ? "text-success" : "text-muted"}`}>
                {met ? <Check className="size-3.5" aria-hidden /> : <X className="size-3.5" aria-hidden />}
                {rule.label}
              </li>
            );
          })}
        </ul>
      </div>

      <PasswordField
        label="Confirm password"
        name="confirmPassword"
        autoComplete="new-password"
        placeholder="Re-enter your password"
        value={values.confirmPassword}
        onChange={update("confirmPassword")}
        error={errors.confirmPassword}
      />

      <Button type="submit" loading={submitting} className="w-full">
        {submitting ? "Creating account…" : "Create account"}
      </Button>

      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
