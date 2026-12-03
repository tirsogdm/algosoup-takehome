/**
 * Ticket state changes against the database. Each command runs in one transaction that locks the
 * Queue row (`FOR UPDATE`), so commands on the same Queue run one at a time; it loads the live
 * line, asks the pure core in `line.ts` what to do, and applies that plan.
 *
 * Expected business failures come back as `{ ok: false, reason }`, never as thrown errors.
 * Emails are not sent here: `notify` lists who the caller should email.
 */
import { randomUUID } from "node:crypto";
import { and, eq, inArray, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { queues, tickets, updates, type Ticket } from "@/db/schema";
import { newToken } from "@/lib/tokens";
import { availability } from "./availability";
import {
  planCallNext,
  planGoBack,
  planJoin,
  planLeave,
  planNoShow,
  planRemove,
  planServed,
  type AnswerFailure,
  type CallNextFailure,
  type Failure,
  type GoBackFailure,
  type JoinFailure,
  type JoinInput,
  type LeaveFailure,
  type LineSnapshot,
  type MarkFailure,
  type Notify,
  type Plan,
  type RemoveFailure,
} from "./line";

export type { Notify } from "./line";

export type JoinResult =
  | { ok: true; existing: boolean; ticket: Ticket; notify: Notify[] }
  | Failure<"queue_not_found" | "queue_not_open" | JoinFailure>
  | AnswerFailure;
export type LeaveResult = { ok: true; ticket: Ticket; notify: Notify[] } | Failure<"ticket_not_found" | LeaveFailure>;
export type RemoveResult = { ok: true; ticket: Ticket; notify: Notify[] } | Failure<"queue_not_found" | RemoveFailure>;
export type CallNextResult =
  | { ok: true; served: Ticket | null; called: Ticket | null; notify: Notify[] }
  | Failure<"queue_not_found" | CallNextFailure>;
export type MarkResult = { ok: true; ticket: Ticket; notify: Notify[] } | Failure<"queue_not_found" | MarkFailure>;
export type GoBackResult =
  | { ok: true; ticket: Ticket; called: Ticket | null; notify: Notify[] }
  | Failure<"ticket_not_found" | GoBackFailure>;

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Lock one Queue row for the rest of the transaction and load its live line. */
async function lockLine(tx: Tx, where: SQL): Promise<{ queueId: string; line: LineSnapshot } | null> {
  const [queue] = await tx
    .select({
      id: queues.id,
      state: queues.state,
      maxParty: queues.maxParty,
      arriveMinutes: queues.arriveMinutes,
      questions: queues.questions,
    })
    .from(queues)
    .where(where)
    .for("update");
  if (!queue) return null;

  const live = await tx
    .select({ id: tickets.id, status: tickets.status, lineKey: tickets.lineKey, email: tickets.email })
    .from(tickets)
    .where(and(eq(tickets.queueId, queue.id), inArray(tickets.status, ["waiting", "called"])));

  const { id: queueId, ...snapshot } = queue;
  return {
    queueId,
    line: {
      queue: snapshot,
      tickets: live.map((t) => ({ ...t, status: t.status as "waiting" | "called" })),
    },
  };
}

/** Write a plan's ticket patches and Updates; returns the patched Tickets by id. */
async function apply(tx: Tx, queueId: string, plan: Plan, now: Date): Promise<Map<string, Ticket>> {
  const patched = new Map<string, Ticket>();
  for (const { ticketId, ...set } of plan.patches) {
    const [row] = await tx
      .update(tickets)
      .set(set)
      .where(and(eq(tickets.id, ticketId), eq(tickets.queueId, queueId)))
      .returning();
    patched.set(row.id, row);
  }
  if (plan.updates.length > 0) {
    await tx.insert(updates).values(plan.updates.map((u) => ({ ...u, queueId, createdAt: now })));
  }
  return patched;
}

/** Lock the Queue a Customer's Ticket belongs to, by the Ticket link's token. */
async function lockLineForTicket(tx: Tx, token: string) {
  const [found] = await tx
    .select({ id: tickets.id, queueId: tickets.queueId })
    .from(tickets)
    .where(eq(tickets.token, token));
  if (!found) return null;
  const locked = await lockLine(tx, eq(queues.id, found.queueId));
  return locked && { ...locked, ticketId: found.id };
}

async function getTicket(tx: Tx, id: string): Promise<Ticket> {
  const [row] = await tx.select().from(tickets).where(eq(tickets.id, id));
  return row;
}

/** Customer joins the Queue at `slug`. Returns their existing Ticket if their email is already in line. */
export function joinQueue(slug: string, input: JoinInput): Promise<JoinResult> {
  return db.transaction(async (tx) => {
    const locked = await lockLine(tx, eq(queues.slug, slug));
    if (!locked) return { ok: false, reason: "queue_not_found" };
    const now = new Date();
    const plan = planJoin(locked.line, input, { ticketId: randomUUID(), token: newToken() }, now);
    if (!plan.ok) return plan;
    if (plan.existing) {
      return { ok: true, existing: true, ticket: await getTicket(tx, plan.ticketId), notify: plan.notify };
    }
    // New Tickets only while the Queue is open: not Paused, Closed, outside Opening hours or Finished.
    const [hours] = await tx
      .select({
        state: queues.state,
        openDays: queues.openDays,
        opensAt: queues.opensAt,
        closesAt: queues.closesAt,
        lastDay: queues.lastDay,
      })
      .from(queues)
      .where(eq(queues.id, locked.queueId));
    const open = availability(hours, now);
    if (open.kind !== "open") {
      const reason = open.kind === "paused" ? "queue_paused" : open.kind === "finished" ? "queue_closed" : "queue_not_open";
      return { ok: false, reason };
    }
    // lineKey is left to the identity default, which is larger than any key already in use.
    const [ticket] = await tx
      .insert(tickets)
      .values({ ...plan.insert, queueId: locked.queueId })
      .returning();
    await apply(tx, locked.queueId, plan, now);
    return { ok: true, existing: false, ticket, notify: plan.notify };
  });
}

/** Customer gives up their waiting or Called Ticket. */
export function leaveQueue(ticketToken: string): Promise<LeaveResult> {
  return db.transaction(async (tx) => {
    const locked = await lockLineForTicket(tx, ticketToken);
    if (!locked) return { ok: false, reason: "ticket_not_found" };
    const now = new Date();
    const plan = planLeave(locked.line, locked.ticketId, now);
    if (!plan.ok) return plan;
    const patched = await apply(tx, locked.queueId, plan, now);
    return { ok: true, ticket: patched.get(locked.ticketId)!, notify: plan.notify };
  });
}

/** Customer swaps places with the Ticket behind; if they were Called, the next Ticket is Called instead. */
export function goBackOnePlace(ticketToken: string): Promise<GoBackResult> {
  return db.transaction(async (tx) => {
    const locked = await lockLineForTicket(tx, ticketToken);
    if (!locked) return { ok: false, reason: "ticket_not_found" };
    const now = new Date();
    const plan = planGoBack(locked.line, locked.ticketId, now);
    if (!plan.ok) return plan;
    const patched = await apply(tx, locked.queueId, plan, now);
    const called = [...patched.values()].find((t) => t.status === "called") ?? null;
    return { ok: true, ticket: patched.get(locked.ticketId)!, called, notify: plan.notify };
  });
}

/** Host takes a waiting Ticket out of the line. */
export function removeTicket(hostToken: string, ticketId: string): Promise<RemoveResult> {
  return db.transaction(async (tx) => {
    const locked = await lockLine(tx, eq(queues.hostToken, hostToken));
    if (!locked) return { ok: false, reason: "queue_not_found" };
    const now = new Date();
    const plan = planRemove(locked.line, ticketId, now);
    if (!plan.ok) return plan;
    const patched = await apply(tx, locked.queueId, plan, now);
    return { ok: true, ticket: patched.get(ticketId)!, notify: plan.notify };
  });
}

/** Host serves whoever is Called (if anyone) and Calls the front Ticket (if anyone is waiting). */
export function callNext(hostToken: string): Promise<CallNextResult> {
  return db.transaction(async (tx) => {
    const locked = await lockLine(tx, eq(queues.hostToken, hostToken));
    if (!locked) return { ok: false, reason: "queue_not_found" };
    const now = new Date();
    const plan = planCallNext(locked.line, now);
    if (!plan.ok) return plan;
    const rows = [...(await apply(tx, locked.queueId, plan, now)).values()];
    return {
      ok: true,
      served: rows.find((t) => t.status === "served") ?? null,
      called: rows.find((t) => t.status === "called") ?? null,
      notify: plan.notify,
    };
  });
}

function markCalled(hostToken: string, ticketId: string, mark: typeof planServed): Promise<MarkResult> {
  return db.transaction(async (tx) => {
    const locked = await lockLine(tx, eq(queues.hostToken, hostToken));
    if (!locked) return { ok: false, reason: "queue_not_found" };
    const now = new Date();
    const plan = mark(locked.line, ticketId, now);
    if (!plan.ok) return plan;
    const patched = await apply(tx, locked.queueId, plan, now);
    return { ok: true, ticket: patched.get(ticketId)!, notify: plan.notify };
  });
}

/** Host marks the Called Ticket Served. Nobody is auto-called. */
export function markServed(hostToken: string, ticketId: string): Promise<MarkResult> {
  return markCalled(hostToken, ticketId, planServed);
}

/** Host marks the Called Ticket a No-show. Nobody is auto-called. */
export function markNoShow(hostToken: string, ticketId: string): Promise<MarkResult> {
  return markCalled(hostToken, ticketId, planNoShow);
}
