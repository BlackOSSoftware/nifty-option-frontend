import type { Metadata } from "next";
import { GuestOnly } from "@/components/auth/guards";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <GuestOnly>
      <div className="mb-7 space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
        <p className="text-sm text-muted">Sign in to your account to continue.</p>
      </div>
      <LoginForm />
    </GuestOnly>
  );
}
