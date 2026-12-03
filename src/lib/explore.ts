import { and, count, eq, gte, isNull, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { queues, tickets, type QueueType } from "@/db/schema";
import { londonNow } from "./london";

export type ExploreQueue = {
  id: string;
  slug: string;
  name: string;
  type: QueueType;
  lat: number;
  lng: number;
  photoUrl: string | null;
  state: "active" | "paused" | "closed";
  waiting: number;
};

/** Every Queue that isn't Finished (Closed, or past its Last day), with how many are waiting. */
export async function listExploreQueues(): Promise<ExploreQueue[]> {
  const today = londonNow().date;
  const waiting = db
    .select({ queueId: tickets.queueId, n: count().as("n") })
    .from(tickets)
    .where(eq(tickets.status, "waiting"))
    .groupBy(tickets.queueId)
    .as("waiting");

  const rows = await db
    .select({
      id: queues.id,
      slug: queues.slug,
      name: queues.name,
      type: queues.type,
      lat: queues.lat,
      lng: queues.lng,
      photoUrl: queues.photoUrl,
      state: queues.state,
      waiting: sql<number>`coalesce(${waiting.n}, 0)::int`,
    })
    .from(queues)
    .leftJoin(waiting, eq(waiting.queueId, queues.id))
    .where(and(ne(queues.state, "closed"), or(isNull(queues.lastDay), gte(queues.lastDay, today))));

  return rows;
}
