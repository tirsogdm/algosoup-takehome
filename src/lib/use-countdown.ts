"use client";

import { useEffect, useState } from "react";

/** "4:32" left to arrive since `calledAt`, ticking every second; corrects for device clock skew via `serverNow`. */
export function useArrivalCountdown(calledAt: string, arriveMinutes: number, serverNow: string): string {
  const [skew] = useState(() => new Date(serverNow).getTime() - Date.now());
  const [now, setNow] = useState(() => Date.now() + skew);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now() + skew), 1000);
    return () => clearInterval(id);
  }, [skew]);
  const left = Math.max(0, Math.round((new Date(calledAt).getTime() + arriveMinutes * 60_000 - now) / 1000));
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
}
