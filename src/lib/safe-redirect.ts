const DEFAULT_AFTER_LOGIN = "/dashboard";
const AUTH_PAGES = ["/login", "/register"];

/** Only allows same-site relative paths, so `?next=` can't be used as an open redirect. */
export function safeNextPath(raw: string | null | undefined, fallback = DEFAULT_AFTER_LOGIN): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
  if (AUTH_PAGES.some((page) => raw === page || raw.startsWith(`${page}?`) || raw.startsWith(`${page}/`))) {
    return fallback;
  }
  return raw;
}

export function nextPathFromLocation(): string {
  if (typeof window === "undefined") return DEFAULT_AFTER_LOGIN;
  return safeNextPath(new URLSearchParams(window.location.search).get("next"));
}
