"use client";

import { CircleCheck, CircleAlert, Plug, Unplug } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { ErrorAlert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import * as api from "@/lib/api";

const expiryFormat = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Kolkata",
});

const errorMessage = (err: unknown) => (err instanceof api.ApiError ? err.message : "Something went wrong");

export function UpstoxSettings() {
  const { user } = useAuth();
  const [status, setStatus] = useState<api.UpstoxStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"connect" | "disconnect" | null>(null);

  useEffect(() => {
    let cancelled = false;
    api.getUpstoxStatus().then(
      (value) => !cancelled && setStatus(value),
      (err: unknown) => !cancelled && setError(errorMessage(err)),
    );
    return () => {
      cancelled = true;
    };
  }, []);

  async function connect() {
    setBusy("connect");
    setError(null);
    try {
      const { url } = await api.startUpstoxConnect();
      window.location.assign(url);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(null);
    }
  }

  async function disconnect() {
    setBusy("disconnect");
    setError(null);
    try {
      await api.disconnectUpstox();
      setStatus(await api.getUpstoxStatus());
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  const isAdmin = user?.isAdmin ?? false;
  const envTokenLasting = status ? !(status.canReconnect ?? status.source !== "analytics_token") : false;

  return (
    <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
      <div className="mb-5 space-y-1">
        <h2 className="font-semibold">Market data</h2>
        <p className="text-sm text-muted">Live NIFTY data is fetched from Upstox by the server for all users.</p>
      </div>

      <div className="space-y-4">
        <Suspense fallback={null}>
          <CallbackNotice />
        </Suspense>
        {error && <ErrorAlert message={error} />}

        {!status ? (
          <div className="h-16 animate-pulse rounded-lg bg-surface-2" aria-label="Loading Upstox status" />
        ) : (
          <div className="flex flex-col gap-4 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
            <ConnectionSummary status={status} />
            {isAdmin && !envTokenLasting && (
              <div className="flex shrink-0 gap-2">
                {status.source === "oauth" && (
                  <Button variant="outline" onClick={disconnect} loading={busy === "disconnect"} disabled={busy !== null}>
                    <Unplug className="size-4" aria-hidden />
                    Disconnect
                  </Button>
                )}
                <Button onClick={connect} loading={busy === "connect"} disabled={busy !== null || !status.oauthConfigured}>
                  {busy !== "connect" && <Plug className="size-4" aria-hidden />}
                  {status.source ? "Reconnect" : "Connect Upstox"}
                </Button>
              </div>
            )}
          </div>
        )}

        {status && isAdmin && !status.oauthConfigured && !envTokenLasting && (
          <p className="text-xs text-muted">
            Add <code className="rounded bg-surface-2 px-1 py-0.5">UPSTOX_API_KEY</code>,{" "}
            <code className="rounded bg-surface-2 px-1 py-0.5">UPSTOX_API_SECRET</code> and{" "}
            <code className="rounded bg-surface-2 px-1 py-0.5">UPSTOX_REDIRECT_URI</code> to the backend{" "}
            <code className="rounded bg-surface-2 px-1 py-0.5">.env</code>, or set{" "}
            <code className="rounded bg-surface-2 px-1 py-0.5">UPSTOX_ANALYTICS_TOKEN</code>, then restart the backend.
          </p>
        )}
        {status && !status.connected && status.demoData && (
          <p className="text-xs text-amber-500 light:text-amber-600">
            Demo data is on: the dashboard shows sample numbers until Upstox is connected.
          </p>
        )}
      </div>
    </section>
  );
}

function ConnectionSummary({ status }: { status: api.UpstoxStatus }) {
  if (status.connected) {
    const detail =
      status.source === "analytics_token"
        ? `Using the Upstox token from the server configuration${
            status.expiresAt ? ` · expires ${expiryFormat.format(new Date(status.expiresAt))}` : ""
          }.`
        : `${status.accountName ? `${status.accountName} · ` : ""}expires ${status.expiresAt ? expiryFormat.format(new Date(status.expiresAt)) : "soon"}`;
    return (
      <div className="flex items-start gap-3">
        <CircleCheck className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />
        <div>
          <p className="text-sm font-medium">Upstox connected</p>
          <p className="text-xs text-muted">{detail}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="flex items-start gap-3">
      <CircleAlert className={`mt-0.5 size-5 shrink-0 ${status.expired ? "text-danger" : "text-muted"}`} aria-hidden />
      <div>
        <p className="text-sm font-medium">{status.expired ? "Upstox session expired" : "Upstox not connected"}</p>
        <p className="text-xs text-muted">
          {status.expired
            ? "Upstox tokens expire daily at 3:30 AM IST. Reconnect before market open."
            : "Connect an Upstox account to start receiving live market data."}
        </p>
      </div>
    </div>
  );
}

function CallbackNotice() {
  const result = useSearchParams().get("upstox");
  if (result === "connected") {
    return (
      <p role="status" className="rounded-lg border border-success/40 bg-success/10 px-3 py-2.5 text-sm text-success">
        Upstox connected successfully.
      </p>
    );
  }
  if (result === "error") return <ErrorAlert message="Upstox connection failed. Please try again." />;
  return null;
}
