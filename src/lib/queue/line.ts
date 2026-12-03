/**
 * Ticket state changes, as pure decisions. Each `plan*` function takes a snapshot of a Queue and
 * its live Tickets (waiting + Called) and returns what should change (ticket patches, Updates to
 * post, emails to send) or a typed reason it isn't allowed. `commands.ts` applies the plan.
 *
 * Line order is `lineKey` ascending over waiting Tickets; at most one Ticket is Called.
 */
import type { Answers, Question } from "@/db/schema";
import { ordinal } from "@/lib/format";

export type QueueSnapshot = {
  state: "active" | "paused" | "closed";
  maxParty: number;
  arriveMinutes: number;
  questions: Question[];
};

export type LiveTicket = {
  id: string;
  status: "waiting" | "called";
  lineKey: number;
  email: string;
};

export type LineSnapshot = { queue: QueueSnapshot; tickets: LiveTicket[] };

export type TicketPatch = {
  ticketId: string;
  status?: "waiting" | "called" | "served" | "no_show" | "left" | "removed";
  lineKey?: number;
  calledAt?: Date | null;
  endedAt?: Date;
};

export type PlannedUpdate = {
  ticketId: string;
  kind: "joined" | "moved" | "went_back" | "called";
  body: string;
};

export type Notify = { kind: "youre_in" | "youre_up"; ticketId: string };

export type Plan = { patches: TicketPatch[]; updates: PlannedUpdate[]; notify: Notify[] };

export type JoinInput = { name: string; email: string; partySize: number; answers: Answers };

export type NewTicket = {
  id: string;
  token: string;
  name: string;
  email: string;
  partySize: number;
  answers: Answers;
  status: "waiting";
  joinedAt: Date;
};

export type JoinFailure =
  | "queue_paused"
  | "queue_closed"
  | "invalid_email"
  | "missing_name"
  | "invalid_party_size";

export type Failure<R extends string> = { ok: false; reason: R };

export type AnswerFailure = {
  ok: false;
  reason: "missing_answer" | "invalid_answer" | "unknown_question";
  questionId: string;
};

export type JoinPlan =
  | Failure<JoinFailure>
  | AnswerFailure
  | ({ ok: true; existing: false; insert: NewTicket } & Plan)
  | ({ ok: true; existing: true; ticketId: string } & Plan);

function normalEmail(email: string): string {
  return email.trim().toLowerCase();
}

function waitingInOrder(tickets: LiveTicket[]): LiveTicket[] {
  return tickets.filter((t) => t.status === "waiting").sort((a, b) => a.lineKey - b.lineKey);
}

/** The answers trimmed, blank ones dropped, or why they can't be accepted. */
function checkAnswers(questions: Question[], given: Answers): { ok: true; answers: Answers } | AnswerFailure {
  for (const questionId of Object.keys(given)) {
    if (!questions.some((q) => q.id === questionId)) return { ok: false, reason: "unknown_question", questionId };
  }
  const answers: Answers = {};
  for (const q of questions) {
    const answer = given[q.id]?.trim();
    if (!answer) {
      if (q.required) return { ok: false, reason: "missing_answer", questionId: q.id };
      continue;
    }
    if (q.kind === "pick_one" && !q.options.includes(answer)) {
      return { ok: false, reason: "invalid_answer", questionId: q.id };
    }
    answers[q.id] = answer;
  }
  return { ok: true, answers };
}

/**
 * Customer: join the back of the line. Someone whose email already has a live Ticket here gets
 * that Ticket back (`existing: true`) so the caller can resend their link.
 */
export function planJoin(
  line: LineSnapshot,
  input: JoinInput,
  fresh: { ticketId: string; token: string },
  now: Date,
): JoinPlan {
  if (line.queue.state === "closed") return { ok: false, reason: "queue_closed" };
  const email = normalEmail(input.email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, reason: "invalid_email" };
  const mine = line.tickets.find((t) => normalEmail(t.email) === email);
  if (mine) {
    return {
      ok: true,
      existing: true,
      ticketId: mine.id,
      patches: [],
      updates: [],
      notify: [{ kind: "youre_in", ticketId: mine.id }],
    };
  }

  if (line.queue.state === "paused") return { ok: false, reason: "queue_paused" };
  if (!input.name.trim()) return { ok: false, reason: "missing_name" };
  const { partySize } = input;
  if (!Number.isInteger(partySize) || partySize < 1 || partySize > line.queue.maxParty) {
    return { ok: false, reason: "invalid_party_size" };
  }
  const checked = checkAnswers(line.queue.questions, input.answers);
  if (!checked.ok) return checked;

  const place = waitingInOrder(line.tickets).length + 1;
  return {
    ok: true,
    existing: false,
    insert: {
      id: fresh.ticketId,
      token: fresh.token,
      name: input.name.trim(),
      email: input.email.trim(),
      partySize,
      answers: checked.answers,
      status: "waiting",
      joinedAt: now,
    },
    patches: [],
    updates: [{ ticketId: fresh.ticketId, kind: "joined", body: `You joined, ${ordinal(place)} in line` }],
    notify: [{ kind: "youre_in", ticketId: fresh.ticketId }],
  };
}

export type Outcome<R extends string> = ({ ok: true } & Plan) | Failure<R>;

export type LeaveFailure = "not_in_line";
export type RemoveFailure = "queue_closed" | "not_in_line" | "not_waiting";
export type CallNextFailure = "queue_closed" | "line_empty";
export type MarkFailure = "queue_closed" | "not_called";
export type GoBackFailure = "queue_closed" | "not_in_line" | "nobody_behind";

/** Customer: give up a waiting or Called Ticket. If the Called one leaves, nobody is auto-called. */
export function planLeave(line: LineSnapshot, ticketId: string, now: Date): Outcome<LeaveFailure> {
  const ticket = line.tickets.find((t) => t.id === ticketId);
  if (!ticket) return { ok: false, reason: "not_in_line" };
  return { ok: true, patches: [{ ticketId, status: "left", endedAt: now }], updates: [], notify: [] };
}

/** Host: take a waiting Ticket out of the line. */
export function planRemove(
  line: LineSnapshot,
  ticketId: string,
  now: Date,
): Outcome<RemoveFailure> {
  if (line.queue.state === "closed") return { ok: false, reason: "queue_closed" };
  const ticket = line.tickets.find((t) => t.id === ticketId);
  if (!ticket) return { ok: false, reason: "not_in_line" };
  if (ticket.status !== "waiting") return { ok: false, reason: "not_waiting" };
  return { ok: true, patches: [{ ticketId, status: "removed", endedAt: now }], updates: [], notify: [] };
}

function calledTicket(line: LineSnapshot): LiveTicket | undefined {
  return line.tickets.find((t) => t.status === "called");
}

function calledUpdate(line: LineSnapshot, ticketId: string): PlannedUpdate {
  return {
    ticketId,
    kind: "called",
    body: `We've emailed you. You have ${line.queue.arriveMinutes} minutes to get here.`,
  };
}

/** Host: the Called Ticket (if any) is Served, then the front waiting Ticket is Called. */
export function planCallNext(line: LineSnapshot, now: Date): Outcome<CallNextFailure> {
  if (line.queue.state === "closed") return { ok: false, reason: "queue_closed" };
  if (line.tickets.length === 0) return { ok: false, reason: "line_empty" };
  const plan: Plan = { patches: [], updates: [], notify: [] };
  const previous = calledTicket(line);
  if (previous) plan.patches.push({ ticketId: previous.id, status: "served", endedAt: now });

  const [front, ...rest] = waitingInOrder(line.tickets);
  if (front) {
    plan.patches.push({ ticketId: front.id, status: "called", calledAt: now });
    plan.updates.push(calledUpdate(line, front.id));
    plan.notify.push({ kind: "youre_up", ticketId: front.id });
    rest.forEach((t, i) => {
      plan.updates.push({ ticketId: t.id, kind: "moved", body: `You moved up to ${ordinal(i + 1)}` });
    });
  }
  return { ok: true, ...plan };
}

function endCalled(
  line: LineSnapshot,
  ticketId: string,
  status: "served" | "no_show",
  now: Date,
): Outcome<MarkFailure> {
  if (line.queue.state === "closed") return { ok: false, reason: "queue_closed" };
  if (calledTicket(line)?.id !== ticketId) return { ok: false, reason: "not_called" };
  return { ok: true, patches: [{ ticketId, status, endedAt: now }], updates: [], notify: [] };
}

/** Host: the Called Ticket has been dealt with. Nobody is auto-called. */
export function planServed(line: LineSnapshot, ticketId: string, now: Date): Outcome<MarkFailure> {
  return endCalled(line, ticketId, "served", now);
}

/** Host: the Called Customer didn't arrive. Nobody is auto-called. */
export function planNoShow(line: LineSnapshot, ticketId: string, now: Date): Outcome<MarkFailure> {
  return endCalled(line, ticketId, "no_show", now);
}

/**
 * Customer: swap places with the Ticket behind. If they were Called, the front waiting Ticket is
 * Called instead and they become 1st in line (the two swap line keys, so the mover takes the
 * lowest waiting key).
 */
export function planGoBack(
  line: LineSnapshot,
  ticketId: string,
  now: Date,
): Outcome<GoBackFailure> {
  if (line.queue.state === "closed") return { ok: false, reason: "queue_closed" };
  const ticket = line.tickets.find((t) => t.id === ticketId);
  if (!ticket) return { ok: false, reason: "not_in_line" };

  const inLine = waitingInOrder(line.tickets);
  if (ticket.status === "called") {
    const [front] = inLine;
    if (!front) return { ok: false, reason: "nobody_behind" };
    return {
      ok: true,
      patches: [
        { ticketId: ticket.id, status: "waiting", calledAt: null, lineKey: front.lineKey },
        { ticketId: front.id, status: "called", calledAt: now, lineKey: ticket.lineKey },
      ],
      updates: [
        calledUpdate(line, front.id),
        { ticketId: ticket.id, kind: "went_back", body: "You went back one place, now 1st" },
      ],
      notify: [{ kind: "youre_up", ticketId: front.id }],
    };
  }

  const index = inLine.indexOf(ticket);
  const behind = inLine[index + 1];
  if (!behind) return { ok: false, reason: "nobody_behind" };
  return {
    ok: true,
    patches: [
      { ticketId: ticket.id, lineKey: behind.lineKey },
      { ticketId: behind.id, lineKey: ticket.lineKey },
    ],
    updates: [
      { ticketId: ticket.id, kind: "went_back", body: `You went back one place, now ${ordinal(index + 2)}` },
      { ticketId: behind.id, kind: "moved", body: `You moved up to ${ordinal(index + 1)}` },
    ],
    notify: [],
  };
}
