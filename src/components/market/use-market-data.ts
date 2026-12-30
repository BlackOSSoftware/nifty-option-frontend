"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/lib/api";
import type { MarketWindow } from "@/lib/market";

const OPEN_MARKET_POLL_MS = 15_000;
const CLOSED_MARKET_POLL_MS = 120_000;
const ERROR_RETRY_MS = 30_000;
const LOADING_RETRY_MS = 3_000;

type State<T> = { data: T | null; error: ApiError | null; refreshing: boolean };

const toApiError = (err: unknown) =>
  err instanceof ApiError ? err : new ApiError(0, "Could not load market data", "UNKNOWN");

/** Polls a market endpoint for the chosen window; pauses while the tab is hidden. */
export function useMarketData<T extends { marketOpen: boolean }>(fetcher: (window: MarketWindow) => Promise<T>) {
  const [window, setWindow] = useState<MarketWindow>("open");
  const [state, setState] = useState<State<T>>({ data: null, error: null, refreshing: false });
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
      fetcher(window).then(
        (data) => {
          if (cancelled) return;
          setState({ data, error: null, refreshing: false });
          schedule(data.marketOpen ? OPEN_MARKET_POLL_MS : CLOSED_MARKET_POLL_MS);
        },
        (err: unknown) => {
          if (cancelled) return;
          const error = toApiError(err);
          if (error.code === "MARKET_DATA_LOADING") {
            schedule(LOADING_RETRY_MS);
            return;
          }
          setState((prev) => ({ data: prev.data, error, refreshing: false }));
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
  }, [fetcher, window, reloadKey]);

  const refresh = useCallback(() => {
    setState((prev) => ({ ...prev, refreshing: true }));
    setReloadKey((key) => key + 1);
  }, []);

  const changeWindow = useCallback((next: MarketWindow) => {
    setState((prev) => ({ ...prev, refreshing: true }));
    setWindow(next);
  }, []);

  return { ...state, window, setWindow: changeWindow, refresh };
}
