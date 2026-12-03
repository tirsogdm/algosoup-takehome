import type { Queue } from "@/db/schema";
import { addDays, londonNow, minutesToTime, timeToMinutes } from "@/lib/london";

export type Hours = Pick<Queue, "state" | "openDays" | "opensAt" | "closesAt" | "lastDay">;

export type Availability =
  | { kind: "open"; closesAt: string }
  | { kind: "paused" }
  | { kind: "opens"; at: string; day: "today" | "tomorrow" | string }
  | { kind: "finished" };

const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/**
 * Where a Queue stands right now, from its state and Opening hours (Europe/London).
 * Finished means Closed, or no opening left before its Last day passes.
 */
export function availability(q: Hours, now: Date): Availability {
  if (q.state === "closed") return { kind: "finished" };
  const today = londonNow(now);
  if (q.lastDay && today.date > q.lastDay) return { kind: "finished" };

  const opens = timeToMinutes(q.opensAt);
  const closes = timeToMinutes(q.closesAt);
  const openToday = q.openDays.includes(today.weekday);

  const next = nextOpening(q, today, openToday && today.minutes < opens);
  if (q.state === "paused") return { kind: "paused" };
  if (openToday && today.minutes >= opens && today.minutes < closes) {
    return { kind: "open", closesAt: minutesToTime(closes) };
  }
  return next ?? { kind: "finished" };
}

function nextOpening(
  q: Hours,
  today: ReturnType<typeof londonNow>,
  laterToday: boolean,
): Extract<Availability, { kind: "opens" }> | null {
  const at = minutesToTime(timeToMinutes(q.opensAt));
  if (laterToday) return { kind: "opens", at, day: "today" };
  for (let ahead = 1; ahead <= 7; ahead++) {
    const date = addDays(today.date, ahead);
    if (q.lastDay && date > q.lastDay) return null;
    const weekday = (today.weekday + ahead) % 7;
    if (q.openDays.includes(weekday)) {
      return { kind: "opens", at, day: ahead === 1 ? "tomorrow" : DAY_NAMES[weekday] };
    }
  }
  return null;
}

/** "Opens 10:00", "Opens 10:00 tomorrow", "Opens 10:00 Saturday". */
export function opensLabel(a: Extract<Availability, { kind: "opens" }>): string {
  return a.day === "today" ? `Opens ${a.at}` : `Opens ${a.at} ${a.day}`;
}
