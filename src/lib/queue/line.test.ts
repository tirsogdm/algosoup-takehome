import { describe, expect, test } from "vitest";
import type { Question } from "@/db/schema";
import { planCallNext, planGoBack, planJoin, planLeave, planNoShow, planRemove, planServed, type LineSnapshot, type LiveTicket, type QueueSnapshot } from "./line";

const NOW = new Date("2026-12-03T12:00:00Z");

function queue(overrides: Partial<QueueSnapshot> = {}): QueueSnapshot {
  return { state: "active", maxParty: 4, arriveMinutes: 10, questions: [], ...overrides };
}

function waiting(id: string, lineKey: number, email = `${id}@example.com`): LiveTicket {
  return { id, status: "waiting", lineKey, email };
}

function called(id: string, lineKey: number, email = `${id}@example.com`): LiveTicket {
  return { id, status: "called", lineKey, email };
}

function line(tickets: LiveTicket[], q: Partial<QueueSnapshot> = {}): LineSnapshot {
  return { queue: queue(q), tickets };
}

const joiner = { name: "Ada Lovelace", email: "ada@example.com", partySize: 2, answers: {} };
const fresh = { ticketId: "new", token: "tok-new" };

describe("Join", () => {
  test("a Customer joining an empty Queue is 1st in line and gets a you're in email", () => {
    const result = planJoin(line([]), joiner, fresh, NOW);

    expect(result).toEqual({
      ok: true,
      existing: false,
      insert: {
        id: "new",
        token: "tok-new",
        name: "Ada Lovelace",
        email: "ada@example.com",
        partySize: 2,
        answers: {},
        status: "waiting",
        joinedAt: NOW,
      },
      patches: [],
      updates: [{ ticketId: "new", kind: "joined", body: "You joined, 1st in line" }],
      notify: [{ kind: "youre_in", ticketId: "new" }],
    });
  });

  test("place in line counts the waiting Tickets ahead but not the Called one", () => {
    const result = planJoin(line([called("c", 1), waiting("a", 2), waiting("b", 3)]), joiner, fresh, NOW);

    expect(result).toMatchObject({
      ok: true,
      updates: [{ ticketId: "new", kind: "joined", body: "You joined, 3rd in line" }],
    });
  });

  test("joining again with the same email returns the existing Ticket and resends you're in", () => {
    const result = planJoin(
      line([waiting("a", 1), waiting("ada", 2, "ada@example.com")]),
      { ...joiner, email: "  ADA@Example.com " },
      fresh,
      NOW,
    );

    expect(result).toEqual({
      ok: true,
      existing: true,
      ticketId: "ada",
      patches: [],
      updates: [],
      notify: [{ kind: "youre_in", ticketId: "ada" }],
    });
  });

  test("a Called Ticket with the same email also counts as already in the Queue", () => {
    const result = planJoin(line([called("ada", 1, "ada@example.com")]), joiner, fresh, NOW);

    expect(result).toMatchObject({ ok: true, existing: true, ticketId: "ada" });
  });

  test("a Paused Queue turns away new Customers", () => {
    expect(planJoin(line([], { state: "paused" }), joiner, fresh, NOW)).toEqual({ ok: false, reason: "queue_paused" });
  });

  test("a Closed Queue turns away new Customers", () => {
    expect(planJoin(line([], { state: "closed" }), joiner, fresh, NOW)).toEqual({ ok: false, reason: "queue_closed" });
  });

  test("a Customer already in a Paused Queue still gets their existing Ticket back", () => {
    const result = planJoin(line([waiting("ada", 1, "ada@example.com")], { state: "paused" }), joiner, fresh, NOW);

    expect(result).toMatchObject({ ok: true, existing: true, ticketId: "ada" });
  });
});

describe("Join validation", () => {
  test.each([0, -1, 5, 2.5, Number.NaN])("a Party of %s is refused when max party is 4", (partySize) => {
    expect(planJoin(line([], { maxParty: 4 }), { ...joiner, partySize }, fresh, NOW)).toEqual({
      ok: false,
      reason: "invalid_party_size",
    });
  });

  test("a Party exactly the max party size can join", () => {
    expect(planJoin(line([], { maxParty: 4 }), { ...joiner, partySize: 4 }, fresh, NOW)).toMatchObject({
      ok: true,
      insert: { partySize: 4 },
    });
  });

  const size: Question = { id: "size", label: "Shoe size", kind: "pick_one", options: ["6", "7", "8"], required: true };
  const note: Question = { id: "note", label: "Anything else?", kind: "short_text", options: [], required: false };
  const handle: Question = { id: "handle", label: "Instagram", kind: "short_text", options: [], required: true };

  test("leaving a required Question unanswered is refused, naming the Question", () => {
    expect(planJoin(line([], { questions: [size, note] }), { ...joiner, answers: {} }, fresh, NOW)).toEqual({
      ok: false,
      reason: "missing_answer",
      questionId: "size",
    });
  });

  test("a blank answer to a required short text Question counts as unanswered", () => {
    expect(planJoin(line([], { questions: [handle] }), { ...joiner, answers: { handle: "   " } }, fresh, NOW)).toEqual({
      ok: false,
      reason: "missing_answer",
      questionId: "handle",
    });
  });

  test("optional Questions can be skipped", () => {
    const result = planJoin(line([], { questions: [size, note] }), { ...joiner, answers: { size: "7" } }, fresh, NOW);

    expect(result).toMatchObject({ ok: true, insert: { answers: { size: "7" } } });
  });

  test("a pick one answer that isn't one of the options is refused", () => {
    expect(planJoin(line([], { questions: [size] }), { ...joiner, answers: { size: "12" } }, fresh, NOW)).toEqual({
      ok: false,
      reason: "invalid_answer",
      questionId: "size",
    });
  });

  test("an answer to a Question the Queue doesn't ask is refused", () => {
    expect(
      planJoin(line([], { questions: [size] }), { ...joiner, answers: { size: "7", colour: "red" } }, fresh, NOW),
    ).toEqual({ ok: false, reason: "unknown_question", questionId: "colour" });
  });

  test("name, email and answers are stored trimmed, and blank optional answers are dropped", () => {
    const result = planJoin(
      line([], { questions: [size, note] }),
      { name: "  Ada  ", email: " Ada@Example.com ", partySize: 1, answers: { size: " 8 ", note: "  " } },
      fresh,
      NOW,
    );

    expect(result).toMatchObject({
      ok: true,
      insert: { name: "Ada", email: "Ada@Example.com", answers: { size: "8" } },
    });
  });

  test("a blank name is refused", () => {
    expect(planJoin(line([]), { ...joiner, name: "  " }, fresh, NOW)).toEqual({ ok: false, reason: "missing_name" });
  });

  test.each(["", "ada", "ada@", "@example.com", "ada @example.com"])("the email %j is refused", (email) => {
    expect(planJoin(line([]), { ...joiner, email }, fresh, NOW)).toEqual({ ok: false, reason: "invalid_email" });
  });
});

describe("Leave", () => {
  test("a waiting Customer who leaves has their Ticket marked Left", () => {
    expect(planLeave(line([waiting("a", 1), waiting("b", 2)]), "a", NOW)).toEqual({
      ok: true,
      patches: [{ ticketId: "a", status: "left", endedAt: NOW }],
      updates: [],
      notify: [],
    });
  });

  test("when the Called Customer leaves, nobody else is called", () => {
    expect(planLeave(line([called("c", 1), waiting("a", 2)]), "c", NOW)).toEqual({
      ok: true,
      patches: [{ ticketId: "c", status: "left", endedAt: NOW }],
      updates: [],
      notify: [],
    });
  });

  test("a Ticket that's no longer in line can't leave", () => {
    expect(planLeave(line([waiting("a", 1)]), "served-earlier", NOW)).toEqual({ ok: false, reason: "not_in_line" });
  });
});

describe("Remove", () => {
  test("the Host can take a waiting Ticket out of the line", () => {
    expect(planRemove(line([waiting("a", 1), waiting("b", 2)]), "b", NOW)).toEqual({
      ok: true,
      patches: [{ ticketId: "b", status: "removed", endedAt: NOW }],
      updates: [],
      notify: [],
    });
  });

  test("the Called Ticket can't be removed; it's Served or a No-show instead", () => {
    expect(planRemove(line([called("c", 1)]), "c", NOW)).toEqual({ ok: false, reason: "not_waiting" });
  });

  test("a Ticket that's no longer in line can't be removed", () => {
    expect(planRemove(line([]), "gone", NOW)).toEqual({ ok: false, reason: "not_in_line" });
  });

  test("nothing can be removed from a Closed Queue", () => {
    expect(planRemove(line([waiting("a", 1)], { state: "closed" }), "a", NOW)).toEqual({
      ok: false,
      reason: "queue_closed",
    });
  });
});

describe("Call next", () => {
  test("the Called Ticket is Served, the front Ticket is Called, and everyone waiting moves up", () => {
    const tickets = [waiting("third", 40), called("prev", 5), waiting("front", 12), waiting("second", 31)];

    expect(planCallNext(line(tickets, { arriveMinutes: 10 }), NOW)).toEqual({
      ok: true,
      patches: [
        { ticketId: "prev", status: "served", endedAt: NOW },
        { ticketId: "front", status: "called", calledAt: NOW },
      ],
      updates: [
        { ticketId: "front", kind: "called", body: "We've emailed you. You have 10 minutes to get here." },
        { ticketId: "second", kind: "moved", body: "You moved up to 1st" },
        { ticketId: "third", kind: "moved", body: "You moved up to 2nd" },
      ],
      notify: [{ kind: "youre_up", ticketId: "front" }],
    });
  });

  test("with nobody Called, the front Ticket is simply Called", () => {
    const result = planCallNext(line([waiting("front", 1)], { arriveMinutes: 5 }), NOW);

    expect(result).toEqual({
      ok: true,
      patches: [{ ticketId: "front", status: "called", calledAt: NOW }],
      updates: [{ ticketId: "front", kind: "called", body: "We've emailed you. You have 5 minutes to get here." }],
      notify: [{ kind: "youre_up", ticketId: "front" }],
    });
  });

  test("with nobody waiting, the Called Ticket is still Served and nothing else happens", () => {
    expect(planCallNext(line([called("prev", 1)]), NOW)).toEqual({
      ok: true,
      patches: [{ ticketId: "prev", status: "served", endedAt: NOW }],
      updates: [],
      notify: [],
    });
  });

  test("with nobody in line at all, there's nobody to call", () => {
    expect(planCallNext(line([]), NOW)).toEqual({ ok: false, reason: "line_empty" });
  });

  test("a Closed Queue can't Call next", () => {
    expect(planCallNext(line([waiting("a", 1)], { state: "closed" }), NOW)).toEqual({
      ok: false,
      reason: "queue_closed",
    });
  });

  test("a Paused Queue still serves the people already in line", () => {
    expect(planCallNext(line([waiting("a", 1)], { state: "paused" }), NOW)).toMatchObject({
      ok: true,
      notify: [{ kind: "youre_up", ticketId: "a" }],
    });
  });
});

describe("Served and No-show", () => {
  test("the Host marks the Called Ticket Served and nobody is auto-called", () => {
    expect(planServed(line([called("c", 1), waiting("a", 2)]), "c", NOW)).toEqual({
      ok: true,
      patches: [{ ticketId: "c", status: "served", endedAt: NOW }],
      updates: [],
      notify: [],
    });
  });

  test("the Host marks the Called Ticket a No-show and nobody is auto-called", () => {
    expect(planNoShow(line([called("c", 1), waiting("a", 2)]), "c", NOW)).toEqual({
      ok: true,
      patches: [{ ticketId: "c", status: "no_show", endedAt: NOW }],
      updates: [],
      notify: [],
    });
  });

  test.each([
    ["a waiting Ticket", "a"],
    ["a Ticket no longer in line", "gone"],
  ])("%s can't be marked Served or a No-show", (_, ticketId) => {
    const snapshot = line([called("c", 1), waiting("a", 2)]);
    expect(planServed(snapshot, ticketId, NOW)).toEqual({ ok: false, reason: "not_called" });
    expect(planNoShow(snapshot, ticketId, NOW)).toEqual({ ok: false, reason: "not_called" });
  });

  test("nothing can be marked on a Closed Queue", () => {
    const snapshot = line([called("c", 1)], { state: "closed" });
    expect(planServed(snapshot, "c", NOW)).toEqual({ ok: false, reason: "queue_closed" });
    expect(planNoShow(snapshot, "c", NOW)).toEqual({ ok: false, reason: "queue_closed" });
  });
});

describe("Go back one place, while waiting", () => {
  test("the Customer swaps places with the Ticket directly behind them", () => {
    const tickets = [waiting("behind", 30), called("c", 1), waiting("me", 20), waiting("last", 40), waiting("front", 10)];

    expect(planGoBack(line(tickets), "me", NOW)).toEqual({
      ok: true,
      patches: [
        { ticketId: "me", lineKey: 30 },
        { ticketId: "behind", lineKey: 20 },
      ],
      updates: [
        { ticketId: "me", kind: "went_back", body: "You went back one place, now 3rd" },
        { ticketId: "behind", kind: "moved", body: "You moved up to 2nd" },
      ],
      notify: [],
    });
  });

  test("the last Ticket in line can't go back", () => {
    expect(planGoBack(line([waiting("a", 1), waiting("me", 2)]), "me", NOW)).toEqual({
      ok: false,
      reason: "nobody_behind",
    });
  });

  test("a Ticket that's no longer in line can't go back", () => {
    expect(planGoBack(line([waiting("a", 1)]), "gone", NOW)).toEqual({ ok: false, reason: "not_in_line" });
  });

  test("nobody can go back in a Closed Queue", () => {
    expect(planGoBack(line([waiting("me", 1), waiting("b", 2)], { state: "closed" }), "me", NOW)).toEqual({
      ok: false,
      reason: "queue_closed",
    });
  });
});

describe("Go back one place, while Called", () => {
  test("the front Ticket is Called instead and the Customer becomes 1st in line", () => {
    const tickets = [waiting("second", 31), called("me", 50), waiting("front", 12)];

    expect(planGoBack(line(tickets, { arriveMinutes: 15 }), "me", NOW)).toEqual({
      ok: true,
      patches: [
        { ticketId: "me", status: "waiting", calledAt: null, lineKey: 12 },
        { ticketId: "front", status: "called", calledAt: NOW, lineKey: 50 },
      ],
      updates: [
        { ticketId: "front", kind: "called", body: "We've emailed you. You have 15 minutes to get here." },
        { ticketId: "me", kind: "went_back", body: "You went back one place, now 1st" },
      ],
      notify: [{ kind: "youre_up", ticketId: "front" }],
    });
  });

  test("the Called Customer can't go back when nobody is waiting", () => {
    expect(planGoBack(line([called("me", 1)]), "me", NOW)).toEqual({ ok: false, reason: "nobody_behind" });
  });
});
