"use client";

import { Mail } from "lucide-react";
import { useState, type FormEvent } from "react";
import { apiFieldErrors, errorMessage, zodFieldErrors, type FieldErrors } from "@/lib/form";
import { loginSchema } from "@/lib/validation";
import { useAuth } from "./auth-provider";
import { AuthCheckbox, AuthField, AuthFooter, AuthForm, AuthItem, AuthPasswordField, AuthSubmit, useAuthSwitch } from "./auth-ui";

type LoginField = "email" | "password";

export function LoginForm() {
  const { login } = useAuth();
  const { email, setEmail } = useAuthSwitch();
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState<FieldErrors<LoginField>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [shake, setShake] = useState(0);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrors(zodFieldErrors<LoginField>(parsed.error));
      setShake((n) => n + 1);
      return;
    }

    setSubmitting(true);
    try {
      await login({ ...parsed.data, rememberMe });
      // GuestOnly redirects once the session is set.
    } catch (err) {
      setErrors(apiFieldErrors<LoginField>(err));
      setFormError(errorMessage(err));
      setSubmitting(false);
      setShake((n) => n + 1);
    }
  }

  return (
    <AuthForm onSubmit={onSubmit} error={formError} shake={shake} className="space-y-5">
      <AuthItem>
        <AuthField
          label="Email"
          icon={Mail}
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setErrors((prev) => ({ ...prev, email: undefined }));
          }}
          error={errors.email}
        />
      </AuthItem>

      <AuthItem>
        <AuthPasswordField
          label="Password"
          name="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setErrors((prev) => ({ ...prev, password: undefined }));
          }}
          error={errors.password}
        />
      </AuthItem>

      <AuthItem>
        <AuthCheckbox checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)}>
          Keep me signed in for 30 days
        </AuthCheckbox>
      </AuthItem>

      <AuthItem>
        <AuthSubmit loading={submitting} loadingText="Signing in…">
          Sign in
        </AuthSubmit>
      </AuthItem>

      <AuthItem>
        <AuthFooter text="New here?" to="register" cta="Create an account" />
      </AuthItem>
    </AuthForm>
  );
}
