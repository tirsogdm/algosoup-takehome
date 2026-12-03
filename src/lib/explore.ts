import { and, gte, inArray, isNotNull, isNull, ne, or } from "drizzle-orm";
import { db } from "@/db";
import { queues, tickets, type QueueType } from "@/db/schema";
import { londonNow } from "./london";
import { availability, type Availability } from "./queue/availability";
import { estimateWait } from "./queue/wait-estimate";

export type ExploreQueue = {
  id: string;
  slug: string;
  name: string;
  type: QueueType;
  lat: number;
  lng: number;
  photoUrl: string | null;
  availability: Exclude<Availability, { kind: "finished" }>;
  waiting: number;
  /** Wait estimate for someone joining now. */
  waitMinutes: number;
};

/** Every Queue that isn't Finished, with its line and wait as of `now`. Reads live data: never cache. */
export async function listExploreQueues(now = new Date()): Promise<ExploreQueue[]> {
  const today = londonNow(now).date;
  const candidates = await db
    .select()
    .from(queues)
    .where(and(ne(queues.state, "closed"), or(isNull(queues.lastDay), gte(queues.lastDay, today))));
  if (candidates.length === 0) return [];

  const ids = candidates.map((q) => q.id);
  const since = new Date(now.getTime() - 26 * 60 * 60_000);
  const [live, calls] = await Promise.all([
    db
      .select({ queueId: tickets.queueId, status: tickets.status })
      .from(tickets)
      .where(and(inArray(tickets.queueId, ids), inArray(tickets.status, ["waiting", "called"]))),
    db
      .select({ queueId: tickets.queueId, calledAt: tickets.calledAt })
      .from(tickets)
      .where(and(inArray(tickets.queueId, ids), isNotNull(tickets.calledAt), gte(tickets.calledAt, since))),
  ]);

  return candidates.flatMap((q) => {
    const a = availability(q, now);
    if (a.kind === "finished") return [];
    const mine = live.filter((t) => t.queueId === q.id);
    const waiting = mine.filter((t) => t.status === "waiting").length;
    const called = mine.length - waiting;
    const wait = estimateWait({
      slotsAhead: waiting + called,
      minutesPerTicket: q.minutesPerTicket,
      callTimes: calls.filter((c) => c.queueId === q.id).map((c) => c.calledAt!),
      now,
    });
    return [
      {
        id: q.id,
        slug: q.slug,
        name: q.name,
        type: q.type,
        lat: q.lat,
        lng: q.lng,
        photoUrl: q.photoUrl,
        availability: a,
        waiting,
        waitMinutes: wait.minutes,
      },
    ];
  });
}
