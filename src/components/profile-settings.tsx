"use client";

import { Calendar, Check, KeyRound, Mail, Pencil, Phone, UserRound, X, type LucideIcon } from "lucide-react";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { ErrorAlert, SuccessAlert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, PasswordField } from "@/components/ui/field";
import { ApiError, changePassword, type User } from "@/lib/api";
import { apiFieldErrors, errorMessage, zodFieldErrors, type FieldErrors } from "@/lib/form";
import { changePasswordSchema, PASSWORD_RULES, profileSchema } from "@/lib/validation";

const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });

const formatPhone = (phone: string) => `+91 ${phone.slice(0, 5)} ${phone.slice(5)}`;

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function Detail({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string | null }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-surface-2/70 px-3 py-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/12 text-primary">
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0">
        <dt className="text-xs text-muted">{label}</dt>
        <dd className={`truncate text-sm ${value ? "font-medium" : "text-muted"}`} title={value ?? undefined}>
          {value ?? "Not added"}
        </dd>
      </div>
    </div>
  );
}

type ProfileField = "name" | "phone";

function EditProfileForm({ user, onDone }: { user: User; onDone: (saved: boolean) => void }) {
  const { updateProfile } = useAuth();
  const [values, setValues] = useState({ name: user.name, phone: user.phone ?? "" });
  const [errors, setErrors] = useState<FieldErrors<ProfileField>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (field: ProfileField) => (event: ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [field]: event.target.value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const parsed = profileSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(zodFieldErrors<ProfileField>(parsed.error));
      return;
    }
    setSubmitting(true);
    try {
      await updateProfile(parsed.data);
      onDone(true);
    } catch (err) {
      setErrors(apiFieldErrors<ProfileField>(err));
      setFormError(errorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {formError && <ErrorAlert message={formError} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Full name"
          name="name"
          autoComplete="name"
          placeholder="Your name"
          maxLength={80}
          value={values.name}
          onChange={update("name")}
          error={errors.name}
          autoFocus
        />
        <Field
          label="Mobile number"
          labelAside={<span className="text-xs text-muted">Optional</span>}
          type="tel"
          name="phone"
          autoComplete="tel-national"
          inputMode="tel"
          placeholder="10-digit mobile number"
          maxLength={20}
          value={values.phone}
          onChange={update("phone")}
          error={errors.phone}
        />
        <Field
          label="Email"
          labelAside={<span className="text-xs text-muted">Cannot be changed</span>}
          type="email"
          name="email"
          value={user.email}
          disabled
          className="cursor-not-allowed opacity-60"
        />
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={() => onDone(false)} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          {submitting ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}

function PersonalDetails({ user }: { user: User }) {
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-surface">
      <div aria-hidden className="h-20 bg-gradient-to-r from-[#6d28d9] via-[#a21caf] to-[#2563eb]" />
      <div className="space-y-5 px-5 pb-5 sm:px-6 sm:pb-6">
        <div className="flex flex-wrap items-end justify-between gap-3 pt-3">
          <div className="flex min-w-0 items-end gap-4">
            <span
              aria-hidden
              className="-mt-12 grid size-20 shrink-0 place-items-center rounded-2xl border-4 border-surface bg-gradient-to-br from-violet-500 to-fuchsia-500 text-2xl font-bold text-white shadow-lg shadow-violet-500/30"
            >
              {initials(user.name)}
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold leading-tight">{user.name}</h2>
              <p className="text-sm text-muted">Personal details</p>
            </div>
          </div>
          {!editing && (
            <Button
              onClick={() => {
                setSaved(false);
                setEditing(true);
              }}
            >
              <Pencil className="size-4" aria-hidden />
              Edit profile
            </Button>
          )}
        </div>

        {saved && <SuccessAlert message="Profile updated successfully." />}

        {editing ? (
          <EditProfileForm
            user={user}
            onDone={(didSave) => {
              setEditing(false);
              setSaved(didSave);
            }}
          />
        ) : (
          <dl className="grid gap-3 sm:grid-cols-2">
            <Detail icon={UserRound} label="Full name" value={user.name} />
            <Detail icon={Phone} label="Mobile number" value={user.phone ? formatPhone(user.phone) : null} />
            <Detail icon={Mail} label="Email" value={user.email} />
            <Detail icon={Calendar} label="Member since" value={dateFormat.format(new Date(user.createdAt))} />
          </dl>
        )}
      </div>
    </section>
  );
}

type PasswordFieldName = "currentPassword" | "newPassword" | "confirmPassword";
const EMPTY_PASSWORDS = { currentPassword: "", newPassword: "", confirmPassword: "" };

function ChangePasswordForm({ email, onDone }: { email: string; onDone: (changed: boolean) => void }) {
  const [values, setValues] = useState(EMPTY_PASSWORDS);
  const [errors, setErrors] = useState<FieldErrors<PasswordFieldName>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (field: PasswordFieldName) => (event: ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [field]: event.target.value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const parsed = changePasswordSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(zodFieldErrors<PasswordFieldName>(parsed.error));
      return;
    }
    setSubmitting(true);
    try {
      const { currentPassword, newPassword } = parsed.data;
      await changePassword({ currentPassword, newPassword });
      onDone(true);
    } catch (err) {
      if (err instanceof ApiError && err.code === "INVALID_CURRENT_PASSWORD") {
        setErrors({ currentPassword: err.message });
      } else {
        setErrors(apiFieldErrors<PasswordFieldName>(err));
        setFormError(errorMessage(err));
      }
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mt-5 max-w-md space-y-4">
      {formError && <ErrorAlert message={formError} />}
      {/* Lets password managers associate the new password with this account. */}
      <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
      <PasswordField
        label="Current password"
        name="currentPassword"
        autoComplete="current-password"
        placeholder="Enter your current password"
        value={values.currentPassword}
        onChange={update("currentPassword")}
        error={errors.currentPassword}
        autoFocus
      />
      <div className="space-y-2.5">
        <PasswordField
          label="New password"
          name="newPassword"
          autoComplete="new-password"
          placeholder="Create a strong password"
          value={values.newPassword}
          onChange={update("newPassword")}
          error={errors.newPassword}
        />
        <ul className="grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-2" aria-label="Password requirements">
          {PASSWORD_RULES.map((rule) => {
            const met = rule.test(values.newPassword);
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
        label="Confirm new password"
        name="confirmPassword"
        autoComplete="new-password"
        placeholder="Re-enter your new password"
        value={values.confirmPassword}
        onChange={update("confirmPassword")}
        error={errors.confirmPassword}
      />
      <p className="text-xs text-muted">You will stay signed in here and be signed out on all other devices.</p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={submitting}>
          {submitting ? "Updating…" : "Update password"}
        </Button>
        <Button variant="outline" onClick={() => onDone(false)} disabled={submitting}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function PasswordSettings({ email }: { email: string }) {
  const [open, setOpen] = useState(false);
  const [changed, setChanged] = useState(false);

  return (
    <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-semibold">Password</h2>
          <p className="text-sm text-muted">Change the password you use to sign in.</p>
        </div>
        {!open && (
          <Button
            variant="outline"
            onClick={() => {
              setChanged(false);
              setOpen(true);
            }}
          >
            <KeyRound className="size-4" aria-hidden />
            Change password
          </Button>
        )}
      </div>
      {changed && (
        <div className="mt-4">
          <SuccessAlert message="Password changed successfully." />
        </div>
      )}
      {open && (
        <ChangePasswordForm
          email={email}
          onDone={(didChange) => {
            setOpen(false);
            setChanged(didChange);
          }}
        />
      )}
    </section>
  );
}

export function ProfileSettings() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <>
      <PersonalDetails user={user} />
      <PasswordSettings email={user.email} />
    </>
  );
}
