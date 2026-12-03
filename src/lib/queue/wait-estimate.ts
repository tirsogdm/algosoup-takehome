import { londonNow } from "@/lib/london";

/** Calls today needed before the Queue's own pace replaces the Host's Time per ticket. */
const MIN_CALLS_FOR_HISTORY = 3;
/** How many of the most recent calls today set the pace. */
const PACE_WINDOW = 5;

export type WaitEstimate = {
  minutes: number;
  /** Where the per-Ticket rate came from. */
  basis: "time_per_ticket" | "history";
};

/**
 * Wait estimate: slots ahead × a per-Ticket rate. The rate is the Host's Time per ticket
 * until the Queue has 3 or more calls today (London calendar), then the average gap
 * between its last 5 calls.
 */
export function estimateWait({
  slotsAhead,
  minutesPerTicket,
  callTimes,
  now,
}: {
  /** Tickets to be dealt with before this one (waiting ahead, plus the Called Ticket if any). */
  slotsAhead: number;
  minutesPerTicket: number;
  /** When Tickets in this Queue were Called, any order. */
  callTimes: Date[];
  now: Date;
}): WaitEstimate {
  const today = londonNow(now).date;
  const recent = callTimes
    .filter((t) => londonNow(t).date === today)
    .map((t) => t.getTime())
    .sort((a, b) => a - b)
    .slice(-PACE_WINDOW);

  if (recent.length >= MIN_CALLS_FOR_HISTORY) {
    const pace = (recent[recent.length - 1] - recent[0]) / 60_000 / (recent.length - 1);
    return { minutes: Math.round(slotsAhead * pace), basis: "history" };
  }
  return { minutes: Math.round(slotsAhead * minutesPerTicket), basis: "time_per_ticket" };
}
