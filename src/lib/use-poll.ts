"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Polls a JSON endpoint every few seconds (live data, fetched with `no-store`).
 * `reconnecting` turns on after a failed poll and off at the next good one.
 */
export function usePoll<T>(url: string, initial: T, everyMs = 5000) {
  const [data, setData] = useState<T>(initial);
  const [reconnecting, setReconnecting] = useState(false);
  const live = useRef(true);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const next = (await res.json()) as T;
      if (live.current) {
        setData(next);
        setReconnecting(false);
      }
    } catch {
      if (live.current) setReconnecting(true);
    }
  }, [url]);

  useEffect(() => {
    live.current = true;
    const id = setInterval(refresh, everyMs);
    const onFocus = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      live.current = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [refresh, everyMs]);

  return { data, reconnecting, refresh };
}
