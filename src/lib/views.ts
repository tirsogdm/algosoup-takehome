/**
 * Read models for the Queue page and the Ticket page. These read live data: call them only
 * from request-time code (after `connection()`), never from a cached scope.
 */
import { and, asc, desc, eq, gte, inArray, isNotNull, isNull, or } from "drizzle-orm";
import { db } from "@/db";
import { queues, tickets, updates, type Queue, type Ticket } from "@/db/schema";
import { clock, londonNow } from "./london";
import { availability, type Availability } from "./queue/availability";
import { position } from "./queue/position";
import { estimateWait } from "./queue/wait-estimate";

type Line = { waiting: Ticket[]; called: Ticket | null; waitFor: (slotsAhead: number) => number };

async function loadLine(queue: Queue, now: Date): Promise<Line> {
  const since = new Date(now.getTime() - 26 * 60 * 60_000);
  const [live, calls] = await Promise.all([
    db
      .select()
      .from(tickets)
      .where(and(eq(tickets.queueId, queue.id), inArray(tickets.status, ["waiting", "called"])))
      .orderBy(asc(tickets.lineKey)),
    db
      .select({ calledAt: tickets.calledAt })
      .from(tickets)
      .where(and(eq(tickets.queueId, queue.id), isNotNull(tickets.calledAt), gte(tickets.calledAt, since))),
  ]);
  const callTimes = calls.map((c) => c.calledAt!);
  return {
    waiting: live.filter((t) => t.status === "waiting"),
    called: live.find((t) => t.status === "called") ?? null,
    waitFor: (slotsAhead) =>
      estimateWait({ slotsAhead, minutesPerTicket: queue.minutesPerTicket, callTimes, now }).minutes,
  };
}

/** What the Customer-facing screens may know about a Queue. */
export type PublicQueue = Pick<
  Queue,
  "id" | "slug" | "name" | "type" | "description" | "address" | "lat" | "lng" | "photoUrl" | "maxParty" | "arriveMinutes" | "questions"
> & { todayOnly: boolean };

function publicQueue(q: Queue, now: Date): PublicQueue {
  return {
    id: q.id,
    slug: q.slug,
    name: q.name,
    type: q.type,
    description: q.description,
    address: q.address,
    lat: q.lat,
    lng: q.lng,
    photoUrl: q.photoUrl,
    maxParty: q.maxParty,
    arriveMinutes: q.arriveMinutes,
    questions: q.questions,
    todayOnly: q.lastDay === londonNow(now).date,
  };
}

export type QueueView = {
  queue: PublicQueue;
  availability: Availability;
  waiting: number;
  called: boolean;
  /** Wait estimate for someone joining now, and its wall-clock time. */
  waitMinutes: number;
  around: string;
};

export async function getQueueView(slug: string, now = new Date()): Promise<QueueView | null> {
  const [q] = await db.select().from(queues).where(eq(queues.slug, slug));
  if (!q) return null;
  const line = await loadLine(q, now);
  const slots = line.waiting.length + (line.called ? 1 : 0);
  const waitMinutes = line.waitFor(slots);
  return {
    queue: publicQueue(q, now),
    availability: availability(q, now),
    waiting: line.waiting.length,
    called: Boolean(line.called),
    waitMinutes,
    around: clock(new Date(now.getTime() + waitMinutes * 60_000)),
  };
}

export type FeedRow = { id: string; kind: "host" | "joined" | "moved" | "went_back" | "called"; body: string; at: string };

export type TicketView = {
  queue: PublicQueue & { state: Queue["state"] };
  availability: Availability;
  ticket: { id: string; name: string; status: Ticket["status"]; partySize: number; calledAt: string | null };
  /** Set while waiting. */
  line: { place: number; ahead: number; behind: number; waitMinutes: number; around: string } | null;
  /** Waiting Tickets in the whole Queue (a Called Ticket can only go back if someone's waiting). */
  waitingCount: number;
  updates: FeedRow[];
  now: string;
};

/** The Ticket link's view: the Customer's place, wait and Updates feed (theirs and the Host's from today). */
export async function getTicketView(token: string, now = new Date()): Promise<TicketView | null> {
  const [row] = await db
    .select({ ticket: tickets, queue: queues })
    .from(tickets)
    .innerJoin(queues, eq(queues.id, tickets.queueId))
    .where(eq(tickets.token, token));
  if (!row) return null;
  const { ticket: t, queue: q } = row;

  const startOfToday = new Date(now.getTime() - 24 * 60 * 60_000);
  const [line, feed] = await Promise.all([
    loadLine(q, now),
    db
      .select({ id: updates.id, kind: updates.kind, body: updates.body, at: updates.createdAt })
      .from(updates)
      .where(
        and(
          eq(updates.queueId, q.id),
          or(eq(updates.ticketId, t.id), and(isNull(updates.ticketId), gte(updates.createdAt, startOfToday))),
        ),
      )
      .orderBy(desc(updates.createdAt))
      .limit(40),
  ]);

  let lineInfo: TicketView["line"] = null;
  const pos = t.status === "waiting" ? position(line.waiting, t.id) : null;
  if (pos) {
    const waitMinutes = line.waitFor(pos.ahead + (line.called ? 1 : 0));
    lineInfo = { ...pos, waitMinutes, around: clock(new Date(now.getTime() + waitMinutes * 60_000)) };
  }

  const today = londonNow(now).date;
  return {
    queue: { ...publicQueue(q, now), state: q.state },
    availability: availability(q, now),
    ticket: {
      id: t.id,
      name: t.name,
      status: t.status,
      partySize: t.partySize,
      calledAt: t.calledAt?.toISOString() ?? null,
    },
    line: lineInfo,
    waitingCount: line.waiting.length,
    updates: feed
      .filter((u) => u.kind !== "host" || londonNow(u.at).date === today)
      .map((u) => ({ id: u.id, kind: u.kind, body: u.body, at: u.at.toISOString() })),
    now: now.toISOString(),
  };
}

/** The live Ticket (waiting or Called) behind a token, if it belongs to this Queue. */
export async function liveTicketToken(queueId: string, token: string | undefined): Promise<string | null> {
  if (!token) return null;
  const [t] = await db
    .select({ token: tickets.token })
    .from(tickets)
    .where(and(eq(tickets.token, token), eq(tickets.queueId, queueId), inArray(tickets.status, ["waiting", "called"])));
  return t?.token ?? null;
}

export type HostTicket = {
  id: string;
  name: string;
  partySize: number;
  /** Answers by Question id. */
  answers: Record<string, string>;
  joinedAt: string;
  calledAt: string | null;
};

export type HostView = {
  queue: PublicQueue & { state: Queue["state"] };
  availability: Availability;
  called: HostTicket | null;
  waiting: HostTicket[];
  /** The Host's own Updates from today, newest first. */
  updates: FeedRow[];
  now: string;
};

const hostTicket = (t: Ticket): HostTicket => ({
  id: t.id,
  name: t.name,
  partySize: t.partySize,
  answers: t.answers,
  joinedAt: t.joinedAt.toISOString(),
  calledAt: t.calledAt?.toISOString() ?? null,
});

/** The host console's view, by Host link token. */
export async function getHostView(hostToken: string, now = new Date()): Promise<HostView | null> {
  const [q] = await db.select().from(queues).where(eq(queues.hostToken, hostToken));
  if (!q) return null;
  const startOfToday = new Date(now.getTime() - 24 * 60 * 60_000);
  const [line, feed] = await Promise.all([
    loadLine(q, now),
    db
      .select({ id: updates.id, kind: updates.kind, body: updates.body, at: updates.createdAt })
      .from(updates)
      .where(and(eq(updates.queueId, q.id), eq(updates.kind, "host"), gte(updates.createdAt, startOfToday)))
      .orderBy(desc(updates.createdAt))
      .limit(30),
  ]);
  const today = londonNow(now).date;
  return {
    queue: { ...publicQueue(q, now), state: q.state },
    availability: availability(q, now),
    called: line.called && hostTicket(line.called),
    waiting: line.waiting.map(hostTicket),
    updates: feed
      .filter((u) => londonNow(u.at).date === today)
      .map((u) => ({ id: u.id, kind: u.kind, body: u.body, at: u.at.toISOString() })),
    now: now.toISOString(),
  };
}
