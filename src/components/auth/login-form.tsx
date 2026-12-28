"use client";

import Link from "next/link";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { ErrorAlert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, PasswordField } from "@/components/ui/field";
import { apiFieldErrors, errorMessage, zodFieldErrors, type FieldErrors } from "@/lib/form";
import { loginSchema } from "@/lib/validation";
import { useAuth } from "./auth-provider";

type LoginField = "email" | "password";

export function LoginForm() {
  const { login } = useAuth();
  const [values, setValues] = useState({ email: "", password: "", rememberMe: false });
  const [errors, setErrors] = useState<FieldErrors<LoginField>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (field: LoginField) => (event: ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [field]: event.target.value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(zodFieldErrors<LoginField>(parsed.error));
      return;
    }

    setSubmitting(true);
    try {
      await login({ ...parsed.data, rememberMe: values.rememberMe });
      // GuestOnly redirects once the session is set.
    } catch (err) {
      setErrors(apiFieldErrors<LoginField>(err));
      setFormError(errorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {formError && <ErrorAlert message={formError} />}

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
        autoFocus
      />

      <PasswordField
        label="Password"
        name="password"
        autoComplete="current-password"
        placeholder="Enter your password"
        value={values.password}
        onChange={update("password")}
        error={errors.password}
      />

      <label className="flex cursor-pointer items-center gap-2.5 text-sm text-muted select-none">
        <input
          type="checkbox"
          checked={values.rememberMe}
          onChange={(e) => setValues((v) => ({ ...v, rememberMe: e.target.checked }))}
          className="size-4 rounded border-border accent-primary"
        />
        Keep me signed in for 30 days
      </label>

      <Button type="submit" loading={submitting} className="w-full">
        {submitting ? "Signing in…" : "Sign in"}
      </Button>

      <p className="text-center text-sm text-muted">
        New here?{" "}
        <Link href="/register" className="font-medium text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}
