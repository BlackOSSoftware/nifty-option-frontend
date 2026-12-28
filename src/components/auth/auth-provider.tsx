"use client";

import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import * as api from "@/lib/api";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

type AuthState = {
  status: AuthStatus;
  user: api.User | null;
  expiresIn: number;
  issuedAt: number;
};

type AuthContextValue = {
  status: AuthStatus;
  user: api.User | null;
  login: (input: api.LoginInput) => Promise<void>;
  register: (input: api.RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const SIGNED_OUT: AuthState = { status: "unauthenticated", user: null, expiresIn: 0, issuedAt: 0 };
const TAB_CHANNEL = "nifty-auth";
const REFRESH_LEAD_SECONDS = 60;
const RETRY_AFTER_NETWORK_ERROR_MS = 30_000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ ...SIGNED_OUT, status: "loading" });
  const channelRef = useRef<BroadcastChannel | null>(null);

  const applySession = useCallback((session: api.Session | null) => {
    setState(
      session
        ? { status: "authenticated", user: session.user, expiresIn: session.expiresIn, issuedAt: Date.now() }
        : SIGNED_OUT,
    );
  }, []);

  const restoreSession = useCallback(async () => {
    try {
      applySession(await api.refreshSession());
    } catch {
      applySession(null);
    }
  }, [applySession]);

  useEffect(() => {
    let cancelled = false;
    api.refreshSession().then(
      (session) => !cancelled && applySession(session),
      () => !cancelled && applySession(null),
    );
    return () => {
      cancelled = true;
    };
  }, [applySession]);

  // Renew the access token shortly before it expires.
  useEffect(() => {
    if (state.status !== "authenticated") return;
    const dueIn = Math.max(5_000, (state.expiresIn - REFRESH_LEAD_SECONDS) * 1000);
    const timer = window.setTimeout(async () => {
      try {
        applySession(await api.refreshSession());
      } catch {
        window.setTimeout(() => void restoreSession(), RETRY_AFTER_NETWORK_ERROR_MS);
      }
    }, dueIn);
    return () => window.clearTimeout(timer);
  }, [state.status, state.expiresIn, state.issuedAt, applySession, restoreSession]);

  // Keep login/logout in sync across browser tabs.
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel(TAB_CHANNEL);
    channelRef.current = channel;
    channel.onmessage = (event: MessageEvent<"login" | "logout">) => {
      if (event.data === "logout") {
        api.clearSession();
        applySession(null);
      } else if (event.data === "login") {
        void restoreSession();
      }
    };
    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, [applySession, restoreSession]);

  const login = useCallback(
    async (input: api.LoginInput) => {
      applySession(await api.login(input));
      channelRef.current?.postMessage("login");
    },
    [applySession],
  );

  const register = useCallback(
    async (input: api.RegisterInput) => {
      applySession(await api.register(input));
      channelRef.current?.postMessage("login");
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    await api.logout();
    applySession(null);
    channelRef.current?.postMessage("logout");
  }, [applySession]);

  return (
    <AuthContext value={{ status: state.status, user: state.user, login, register, logout }}>
      {children}
    </AuthContext>
  );
}

export function useAuth(): AuthContextValue {
  const value = use(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>");
  return value;
}
