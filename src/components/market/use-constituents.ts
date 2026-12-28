"use client";

import { useCallback, useEffect, useState } from "react";
import * as api from "@/lib/api";

const OPEN_MARKET_POLL_MS = 15_000;
const CLOSED_MARKET_POLL_MS = 120_000;
const ERROR_RETRY_MS = 30_000;

type State = {
  data: api.ConstituentsSnapshot | null;
  error: api.ApiError | null;
  refreshing: boolean;
};

const toApiError = (err: unknown) =>
  err instanceof api.ApiError ? err : new api.ApiError(0, "Could not load market data", "UNKNOWN");

/** Polls the constituents snapshot; pauses while the tab is hidden. */
export function useConstituents() {
  const [state, setState] = useState<State>({ data: null, error: null, refreshing: false });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const schedule = (ms: number) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (document.visibilityState === "visible") load();
        else schedule(ms);
      }, ms);
    };

    const load = () => {
      api.getConstituents().then(
        (data) => {
          if (cancelled) return;
          setState({ data, error: null, refreshing: false });
          schedule(data.marketOpen ? OPEN_MARKET_POLL_MS : CLOSED_MARKET_POLL_MS);
        },
        (err: unknown) => {
          if (cancelled) return;
          setState((prev) => ({ data: prev.data, error: toApiError(err), refreshing: false }));
          schedule(ERROR_RETRY_MS);
        },
      );
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") load();
    };

    load();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [reloadKey]);

  const refresh = useCallback(() => {
    setState((prev) => ({ ...prev, refreshing: true }));
    setReloadKey((key) => key + 1);
  }, []);

  return { ...state, refresh };
}
