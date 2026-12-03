import {
  bigint,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  smallint,
  text,
  time,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const queueType = pgEnum("queue_type", [
  "pop_up",
  "drop",
  "signing",
  "meet_greet",
  "food",
  "talk",
]);

export const queueState = pgEnum("queue_state", ["active", "paused", "closed"]);

export const ticketStatus = pgEnum("ticket_status", [
  "waiting",
  "called",
  "served",
  "no_show",
  "left",
  "removed",
]);

export const updateKind = pgEnum("update_kind", [
  "host",
  "joined",
  "moved",
  "went_back",
  "called",
]);

/** A Question the Queue asks each Customer when they join (see GLOSSARY.md). */
export type Question = {
  id: string;
  label: string;
  kind: "pick_one" | "short_text";
  options: string[];
  required: boolean;
};

/** Answers keyed by Question id. */
export type Answers = Record<string, string>;

export const queues = pgTable("queues", {
  id: uuid().primaryKey().defaultRandom(),
  slug: text().notNull().unique(),
  name: text().notNull(),
  type: queueType().notNull(),
  description: text(),
  address: text().notNull(),
  lat: doublePrecision().notNull(),
  lng: doublePrecision().notNull(),
  photoUrl: text(),
  maxParty: integer().notNull(),
  arriveMinutes: integer().notNull(),
  /** Time per ticket: the Host's estimate, used until there's call history. */
  minutesPerTicket: integer().notNull(),
  questions: jsonb().$type<Question[]>().notNull().default([]),
  /** Opening days, 0 = Monday … 6 = Sunday. */
  openDays: smallint().array().notNull(),
  opensAt: time().notNull(),
  closesAt: time().notNull(),
  lastDay: date({ mode: "string" }),
  state: queueState().notNull().default("active"),
  hostEmail: text().notNull().unique(),
  hostToken: text().notNull().unique(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const tickets = pgTable(
  "tickets",
  {
    id: uuid().primaryKey().defaultRandom(),
    queueId: uuid()
      .notNull()
      .references(() => queues.id, { onDelete: "cascade" }),
    token: text().notNull().unique(),
    name: text().notNull(),
    email: text().notNull(),
    partySize: integer().notNull(),
    answers: jsonb().$type<Answers>().notNull().default({}),
    status: ticketStatus().notNull().default("waiting"),
    /** Order in the line; going back one place swaps keys with the Ticket behind. */
    lineKey: bigint({ mode: "number" }).notNull().generatedByDefaultAsIdentity(),
    joinedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    calledAt: timestamp({ withTimezone: true }),
    endedAt: timestamp({ withTimezone: true }),
  },
  (t) => [index("tickets_queue_status_line").on(t.queueId, t.status, t.lineKey)],
);

export const updates = pgTable(
  "updates",
  {
    id: uuid().primaryKey().defaultRandom(),
    queueId: uuid()
      .notNull()
      .references(() => queues.id, { onDelete: "cascade" }),
    /** Null: from the Host to everyone. Set: about one Ticket. */
    ticketId: uuid().references(() => tickets.id, { onDelete: "cascade" }),
    kind: updateKind().notNull(),
    body: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("updates_queue_created").on(t.queueId, t.createdAt)],
);

export type Queue = typeof queues.$inferSelect;
export type Ticket = typeof tickets.$inferSelect;
export type Update = typeof updates.$inferSelect;
export type QueueType = (typeof queueType.enumValues)[number];
