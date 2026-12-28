import type { Metadata } from "next";
import { GuestOnly } from "@/components/auth/guards";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <GuestOnly>
      <div className="mb-7 space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
        <p className="text-sm text-muted">It only takes a minute.</p>
      </div>
      <RegisterForm />
    </GuestOnly>
  );
}
