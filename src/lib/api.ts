const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/+$/, "");

export type User = {
  id: string;
  name: string;
  email: string;
  /** 10-digit mobile number without the +91 prefix. */
  phone?: string | null;
  isAdmin: boolean;
  createdAt: string;
};

export type Session = {
  user: User;
  accessToken: string;
  expiresIn: number;
};

export type LoginInput = { email: string; password: string; rememberMe: boolean };
export type RegisterInput = { name: string; email: string; password: string };

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code: string,
    readonly fields?: Record<string, string[] | undefined>,
  ) {
    super(message);
  }
}

// Access token lives only in memory; the refresh token is an HttpOnly cookie set by the backend.
let accessToken: string | null = null;
let refreshInFlight: Promise<Session | null> | null = null;

type RequestOptions = { method?: "GET" | "POST" | "PATCH" | "DELETE"; body?: unknown; auth?: boolean };

async function request<T>(path: string, { method = "GET", body, auth = false }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { "X-Requested-With": "nifty" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;

  let res: Response;
  try {
    // Auth goes through the same-origin rewrite in next.config.ts so the refresh cookie is kept.
    const base = path.startsWith("/api/auth/") ? "" : API_URL;
    res = await fetch(`${base}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "include",
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Please check your connection.", "NETWORK_ERROR");
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const error = data?.error;
    throw new ApiError(res.status, error?.message ?? "Request failed", error?.code ?? "ERROR", error?.fields);
  }
  return data as T;
}

function applySession(session: Session): Session {
  accessToken = session.accessToken;
  return session;
}

export function clearSession() {
  accessToken = null;
}

export async function login(input: LoginInput): Promise<Session> {
  return applySession(await request<Session>("/api/auth/login", { method: "POST", body: input }));
}

export async function register(input: RegisterInput): Promise<Session> {
  return applySession(await request<Session>("/api/auth/register", { method: "POST", body: input }));
}

/** Resolves to null when there is no valid session. Concurrent callers share one request. */
export function refreshSession(): Promise<Session | null> {
  refreshInFlight ??= (async () => {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return applySession(await request<Session>("/api/auth/refresh", { method: "POST" }));
      } catch (err) {
        if (err instanceof ApiError && err.code === "REFRESH_RACE" && attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 500));
          continue;
        }
        if (err instanceof ApiError && err.status === 401) {
          clearSession();
          return null;
        }
        throw err;
      }
    }
    clearSession();
    return null;
  })().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

export async function logout(): Promise<void> {
  try {
    await request("/api/auth/logout", { method: "POST" });
  } catch {
    // The local session is cleared regardless; the server-side token expires on its own.
  } finally {
    clearSession();
  }
}

/** Authenticated request that refreshes the access token once on 401. */
export async function authedRequest<T>(path: string, options: Omit<RequestOptions, "auth"> = {}): Promise<T> {
  try {
    return await request<T>(path, { ...options, auth: true });
  } catch (err) {
    if (!(err instanceof ApiError) || err.status !== 401) throw err;
    const session = await refreshSession();
    if (!session) throw err;
    return request<T>(path, { ...options, auth: true });
  }
}

export const getMe = () => authedRequest<{ user: User }>("/api/auth/me");

export type UpdateProfileInput = { name: string; phone: string };
export type ChangePasswordInput = { currentPassword: string; newPassword: string };

export const updateProfile = (input: UpdateProfileInput) =>
  authedRequest<{ user: User }>("/api/auth/me", { method: "PATCH", body: input });

export const changePassword = (input: ChangePasswordInput) =>
  authedRequest<void>("/api/auth/change-password", { method: "POST", body: input });

export type ConstituentRow = {
  symbol: string;
  name: string;
  weight: number;
  ltp: number;
  prevClose: number;
  change: number;
  changePct: number;
  volume: number;
  contribution: number;
};

export type ConstituentsSnapshot = {
  source: "live" | "demo";
  asOf: string;
  marketOpen: boolean;
  weightsAsOf: string;
  index: { ltp: number; prevClose: number; change: number; changePct: number };
  breadth: { advances: number; declines: number; unchanged: number; advanceWeight: number; declineWeight: number };
  netContribution: number;
  bias: "bullish" | "bearish" | "neutral";
  gainers: ConstituentRow[];
  losers: ConstituentRow[];
  stocks: ConstituentRow[];
  missing: string[];
};

export type UpstoxStatus = {
  connected: boolean;
  source: "analytics_token" | "oauth" | null;
  accountName: string | null;
  expiresAt: string | null;
  expired: boolean;
  oauthConfigured: boolean;
  demoData: boolean;
  canReconnect?: boolean;
};

export const getConstituents = () => authedRequest<ConstituentsSnapshot>("/api/market/constituents");

export const getUpstoxStatus = () => authedRequest<UpstoxStatus>("/api/upstox/status");

export const startUpstoxConnect = () => authedRequest<{ url: string }>("/api/upstox/connect", { method: "POST" });

export const disconnectUpstox = () => authedRequest<void>("/api/upstox/connection", { method: "DELETE" });
