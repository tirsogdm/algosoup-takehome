/**
 * Host commands that don't move Tickets: post an Update, pause or resume joining, Close the Queue.
 * (Ticket state changes live in `commands.ts`.) Each takes the Host link's token.
 */
import { and, eq, inArray, ne } from "drizzle-orm";
import { db } from "@/db";
import { queues, tickets, updates, type Ticket } from "@/db/schema";

const MAX_UPDATE = 280;

/** Post an Update to everyone waiting. */
export async function postUpdate(hostToken: string, body: string): Promise<{ ok: boolean; reason?: string }> {
  const text = body.trim().slice(0, MAX_UPDATE);
  if (!text) return { ok: false, reason: "empty" };
  const [q] = await db.select({ id: queues.id, state: queues.state }).from(queues).where(eq(queues.hostToken, hostToken));
  if (!q) return { ok: false, reason: "queue_not_found" };
  if (q.state === "closed") return { ok: false, reason: "queue_closed" };
  await db.insert(updates).values({ queueId: q.id, kind: "host", body: text });
  return { ok: true };
}

/** Pause joining (people in line keep their place) or resume it. A Closed Queue stays closed. */
export async function setPaused(hostToken: string, paused: boolean): Promise<{ ok: boolean }> {
  const rows = await db
    .update(queues)
    .set({ state: paused ? "paused" : "active" })
    .where(and(eq(queues.hostToken, hostToken), ne(queues.state, "closed")))
    .returning({ id: queues.id });
  return { ok: rows.length > 0 };
}

/** Close the Queue for good. Returns the Tickets still in line, so the caller can tell them. */
export async function closeQueue(hostToken: string): Promise<{ ok: boolean; queueName: string; stillInLine: Ticket[] }> {
  return db.transaction(async (tx) => {
    const [q] = await tx
      .update(queues)
      .set({ state: "closed" })
      .where(and(eq(queues.hostToken, hostToken), ne(queues.state, "closed")))
      .returning({ id: queues.id, name: queues.name });
    if (!q) return { ok: false, queueName: "", stillInLine: [] };
    const stillInLine = await tx
      .select()
      .from(tickets)
      .where(and(eq(tickets.queueId, q.id), inArray(tickets.status, ["waiting", "called"])));
    return { ok: true, queueName: q.name, stillInLine };
  });
}
