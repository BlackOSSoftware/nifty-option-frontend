import type { z } from "zod";
import { ApiError } from "./api";

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

export function zodFieldErrors<K extends string>(error: z.ZodError): FieldErrors<K> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !(key in out)) out[key] = issue.message;
  }
  return out as FieldErrors<K>;
}

export function apiFieldErrors<K extends string>(err: unknown): FieldErrors<K> {
  if (!(err instanceof ApiError) || !err.fields) return {};
  const out: Record<string, string> = {};
  for (const [key, messages] of Object.entries(err.fields)) {
    if (messages?.[0]) out[key] = messages[0];
  }
  return out as FieldErrors<K>;
}

export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  return "Something went wrong. Please try again.";
}
