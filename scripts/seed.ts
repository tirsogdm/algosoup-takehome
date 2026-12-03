/**
 * Re-runnable demo seed, grounded in the Paper Explore board.
 * Truncates everything, then inserts Queues with times relative to now.
 * Tokens are deterministic so the README's Host links and Ticket links survive re-seeding.
 */
import { createHash } from "node:crypto";
import { Pool } from "@neondatabase/serverless";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "../src/db/schema";
import type { Answers, Question, QueueType } from "../src/db/schema";
import { ordinal } from "../src/lib/format";
import { addDays, londonNow, minutesToTime } from "../src/lib/london";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle({ client: pool, schema, casing: "snake_case" });

const token = (seed: string) =>
  createHash("sha256").update(`nextup-seed:${seed}`).digest("base64url").slice(0, 22);
const slugify = (s: string) =>
  s.toLowerCase().replace(/ & /g, " and ").replace(/&/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const now = new Date();
const minsAgo = (m: number) => new Date(now.getTime() - m * 60_000);
const today = londonNow(now);
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

// Open from a few hours ago until a few hours from now, so the demo looks live whenever it runs.
const opensAt = minutesToTime(Math.max(0, Math.floor((today.minutes - 180) / 30) * 30));
const closesAt = minutesToTime(Math.min(23 * 60 + 30, Math.ceil((today.minutes + 300) / 30) * 30));

type Person = { name: string; party?: number; answers?: Answers };
type Seed = {
  name: string;
  type: QueueType;
  description: string;
  address: string;
  lat: number;
  lng: number;
  maxParty: number;
  arriveMinutes: number;
  minutesPerTicket: number;
  questions?: Question[];
  state?: "active" | "paused" | "closed";
  openDays?: number[];
  hours?: [string, string];
  lastDay?: string | null;
  waiting: Person[] | number;
  called?: Person & { minutesAgo: number; note?: string };
  /** Earlier calls today: minutes ago each was called, oldest first. */
  history?: { minutesAgo: number; noShow?: boolean }[];
  hostUpdates?: { minutesAgo: number; body: string }[];
};

const NAMES = [
  "Ava", "Ben", "Chloe", "Dev", "Ella", "Finn", "Grace", "Hugo", "Isla", "Jack", "Kemi", "Leo",
  "Maya", "Noah", "Olu", "Poppy", "Raf", "Sara", "Theo", "Uma", "Vik", "Will", "Yara", "Zac",
  "Amir", "Bea", "Cal", "Dina", "Eli", "Femi", "Gus", "Hana", "Ivo", "Jas", "Kit", "Lou",
];
const crowd = (n: number, offset = 0): Person[] =>
  Array.from({ length: n }, (_, i) => ({
    name: NAMES[(i + offset) % NAMES.length],
    party: 1 + ((i * 7 + offset) % 3 === 0 ? 1 : 0),
  }));
const everyFew = (count: number, gap: number, lastAgo: number) =>
  Array.from({ length: count }, (_, i) => ({ minutesAgo: lastAgo + (count - 1 - i) * gap }));

const MARGIN_QUESTIONS: Question[] = [
  { id: "copy", label: "Which copy?", kind: "pick_one", options: ["Hardback", "Paperback", "My own copy"], required: true },
  { id: "dedication", label: "Name for the dedication (optional)", kind: "short_text", options: [], required: false },
  { id: "photo", label: "Photo with Nadia?", kind: "pick_one", options: ["Photo", "No photo"], required: true },
];

const SEEDS: Seed[] = [
  {
    name: "Kiln Studio sample sale",
    type: "pop_up",
    description: "Seconds and samples from the Kiln Studio ceramics range. Card only.",
    address: "Cheshire St, E2",
    lat: 51.52353, lng: -0.06959,
    maxParty: 2, arriveMinutes: 5, minutesPerTicket: 2,
    waiting: crowd(31),
    history: everyFew(8, 1.5, 1),
  },
  {
    name: "Margin Books signing",
    type: "signing",
    description: "Nadia Kerr signs Night Buses. Buy or bring a copy.",
    address: "48 Redchurch St, E2",
    lat: 51.52431, lng: -0.07458,
    maxParty: 2, arriveMinutes: 5, minutesPerTicket: 5,
    questions: MARGIN_QUESTIONS,
    // A couple of weeks out, so it never drops off Explore at midnight.
    lastDay: addDays(today.date, 14),
    called: { name: "Sam", party: 1, answers: { copy: "Hardback", photo: "No photo" }, minutesAgo: 1.8 },
    waiting: [
      { name: "Priya", party: 2, answers: { copy: "Hardback", photo: "Photo" } },
      { name: "Tom", party: 1, answers: { copy: "Paperback", photo: "No photo", dedication: "For Grace" } },
      { name: "Jordan", party: 1, answers: { copy: "My own copy", photo: "Photo" } },
      { name: "Alex", party: 1, answers: { copy: "Hardback", photo: "No photo", dedication: "For Mum" } },
      { name: "Mo", party: 2, answers: { copy: "Hardback", photo: "Photo" } },
      { name: "Lena", party: 1, answers: { copy: "Paperback", photo: "Photo" } },
      { name: "Kai", party: 2, answers: { copy: "Hardback", photo: "No photo", dedication: "For Ruth" } },
    ],
    history: [{ minutesAgo: 40 }, { minutesAgo: 33 }, { minutesAgo: 27, noShow: true }, { minutesAgo: 20 }, { minutesAgo: 14 }],
    hostUpdates: [
      { minutesAgo: 34, body: "Books are on sale at the till, card only." },
      { minutesAgo: 13, body: "Running about 5 minutes behind, sorry!" },
    ],
  },
  {
    name: "Loop e-bike test rides",
    type: "drop",
    description: "Twenty minute test rides on the new Loop city bike. Helmets provided.",
    address: "London Fields, E8",
    lat: 51.54099, lng: -0.05766,
    maxParty: 2, arriveMinutes: 10, minutesPerTicket: 10,
    questions: [{ id: "ridden", label: "Ridden an e-bike before?", kind: "pick_one", options: ["Yes", "No"], required: true }],
    state: "paused",
    waiting: crowd(3, 5).map((p) => ({ ...p, answers: { ridden: "No" } })),
    hostUpdates: [{ minutesAgo: 6, body: "Swapping batteries, back shortly." }],
  },
  {
    name: "Cities After Dark Q&A",
    type: "talk",
    description: "Meet the authors of Cities After Dark after the talk. Questions welcome.",
    address: "Southbank Centre, SE1",
    lat: 51.50577, lng: -0.1168,
    maxParty: 2, arriveMinutes: 5, minutesPerTicket: 2,
    questions: [{ id: "q", label: "Your question for the panel (optional)", kind: "short_text", options: [], required: false }],
    waiting: crowd(3, 9),
  },
  {
    name: "Juno Park meet & greet",
    type: "meet_greet",
    description: "Say hello to Juno Park before the show. One photo each.",
    address: "Granary Square, N1C",
    lat: 51.5365, lng: -0.12532,
    maxParty: 3, arriveMinutes: 5, minutesPerTicket: 3,
    waiting: crowd(11, 13),
  },
  {
    name: "Inkwell flash day",
    type: "pop_up",
    description: "Walk-in flash tattoos from the wall. Pick your design when you're up.",
    address: "Bermondsey St, SE1",
    lat: 51.49906, lng: -0.08093,
    maxParty: 1, arriveMinutes: 10, minutesPerTicket: 20,
    questions: [{ id: "design", label: "Design number from the wall (optional)", kind: "short_text", options: [], required: false }],
    waiting: crowd(4, 3).map((p) => ({ ...p, party: 1 })),
  },
  {
    name: "Fieldwork trainer drop",
    type: "drop",
    description: "The Fieldwork Trail 2 in three colours. One pair per person.",
    address: "Carnaby St, W1F",
    lat: 51.51289, lng: -0.13872,
    maxParty: 1, arriveMinutes: 5, minutesPerTicket: 1,
    questions: [{ id: "size", label: "Your size (UK)", kind: "pick_one", options: ["6", "7", "8", "9", "10", "11"], required: true }],
    waiting: crowd(64, 2).map((p, i) => ({ ...p, party: 1, answers: { size: String(6 + (i % 6)) } })),
  },
  {
    name: "Pixel Yard play-test",
    type: "drop",
    description: "Play the new Pixel Yard co-op game before launch. Twenty minute sessions.",
    address: "Westfield Stratford, E20",
    lat: 51.54434, lng: -0.00632,
    maxParty: 2, arriveMinutes: 5, minutesPerTicket: 20,
    waiting: 0,
  },
  {
    name: "Hot Coals rooftop",
    type: "food",
    description: "Charcoal grill pop-up on the roof. Small plates, all day.",
    address: "Rye Lane, SE15",
    lat: 51.46983, lng: -0.06804,
    maxParty: 4, arriveMinutes: 5, minutesPerTicket: 4,
    questions: [{ id: "where", label: "Table or takeaway?", kind: "pick_one", options: ["Table", "Takeaway"], required: true }],
    waiting: crowd(5, 20).map((p, i) => ({ ...p, party: 1 + (i % 4), answers: { where: i % 2 ? "Takeaway" : "Table" } })),
    history: [
      { minutesAgo: 36 }, { minutesAgo: 30 }, { minutesAgo: 25, noShow: true }, { minutesAgo: 19 }, { minutesAgo: 13 }, { minutesAgo: 7 },
    ],
  },
  {
    name: "Low Hum listening session",
    type: "pop_up",
    description: "Hear the new Low Hum record on the shop's sound system before release.",
    address: "Electric Ave, SW9",
    lat: 51.46186, lng: -0.11292,
    maxParty: 2, arriveMinutes: 10, minutesPerTicket: 7,
    waiting: crowd(3, 27),
  },
  {
    name: "Brick Lane bao window",
    type: "food",
    description: "Steamed bao from the hatch. Opens again tomorrow.",
    address: "Brick Lane, E1",
    lat: 51.52089, lng: -0.0722,
    maxParty: 4, arriveMinutes: 5, minutesPerTicket: 3,
    openDays: ALL_DAYS.filter((d) => d !== today.weekday),
    hours: ["10:00", "16:00"],
    waiting: 0,
  },
  {
    name: "Old Street print fair",
    type: "pop_up",
    description: "Risograph prints from twenty London studios.",
    address: "Old St, EC1V",
    lat: 51.5236, lng: -0.09804,
    maxParty: 2, arriveMinutes: 5, minutesPerTicket: 3,
    lastDay: addDays(today.date, -1),
    waiting: 0,
  },
];

async function main() {
  await db.execute(sql`truncate table updates, tickets, queues restart identity cascade`);

  const links: string[] = [];
  for (const s of SEEDS) {
    const slug = slugify(s.name);
    const [queue] = await db
      .insert(schema.queues)
      .values({
        slug,
        name: s.name,
        type: s.type,
        description: s.description,
        address: s.address,
        lat: s.lat,
        lng: s.lng,
        maxParty: s.maxParty,
        arriveMinutes: s.arriveMinutes,
        minutesPerTicket: s.minutesPerTicket,
        questions: s.questions ?? [],
        openDays: s.openDays ?? ALL_DAYS,
        opensAt: s.hours?.[0] ?? opensAt,
        closesAt: s.hours?.[1] ?? closesAt,
        lastDay: s.lastDay ?? null,
        state: s.state ?? "active",
        hostEmail: `host+${slug}@example.com`,
        hostToken: token(`host:${slug}`),
      })
      .returning();
    links.push(`| ${s.name} | \`/q/${slug}\` | \`/h/${queue.hostToken}\` |`);

    const ticketToken = (who: string, i: number) => token(`ticket:${slug}:${who}:${i}`);
    const email = (who: string, i: number) => `${who.toLowerCase()}.${i}@example.com`;

    // Line order follows insertion order: history first, then the Called Ticket, then waiting.
    const history = s.history ?? [];
    for (const [i, h] of history.entries()) {
      const who = NAMES[(i + 17) % NAMES.length];
      await db.insert(schema.tickets).values({
        queueId: queue.id,
        token: ticketToken(`past-${who}`, i),
        name: who,
        email: email(who, i),
        partySize: 1,
        status: h.noShow ? "no_show" : "served",
        joinedAt: minsAgo(h.minutesAgo + 15),
        calledAt: minsAgo(h.minutesAgo),
        endedAt: minsAgo(Math.max(0.5, h.minutesAgo - 2)),
      });
    }

    if (s.called) {
      const c = s.called;
      const [t] = await db
        .insert(schema.tickets)
        .values({
          queueId: queue.id,
          token: ticketToken(c.name, 0),
          name: c.name,
          email: email(c.name, 0),
          partySize: c.party ?? 1,
          answers: c.answers ?? {},
          status: "called",
          joinedAt: minsAgo(c.minutesAgo + 25),
          calledAt: minsAgo(c.minutesAgo),
        })
        .returning();
      await db.insert(schema.updates).values([
        { queueId: queue.id, ticketId: t.id, kind: "joined", body: "You joined, 5th in line", createdAt: minsAgo(c.minutesAgo + 25) },
        {
          queueId: queue.id,
          ticketId: t.id,
          kind: "called",
          body: `We've emailed you. You have ${s.arriveMinutes} minutes to get here.`,
          createdAt: minsAgo(c.minutesAgo),
        },
      ]);
      links.push(`| ↳ ${c.name}'s Ticket (Called) | | \`/t/${t.token}\` |`);
    }

    const waiting = typeof s.waiting === "number" ? crowd(s.waiting) : s.waiting;
    const spread = Math.max(20, waiting.length * 1.5);
    for (const [i, p] of waiting.entries()) {
      const joinedAgo = spread - (i * spread) / Math.max(1, waiting.length);
      const [t] = await db
        .insert(schema.tickets)
        .values({
          queueId: queue.id,
          token: ticketToken(p.name, i + 1),
          name: p.name,
          email: email(p.name, i + 1),
          partySize: Math.min(p.party ?? 1, s.maxParty),
          answers: p.answers ?? {},
          status: "waiting",
          joinedAt: minsAgo(joinedAgo),
        })
        .returning();
      await db.insert(schema.updates).values({
        queueId: queue.id,
        ticketId: t.id,
        kind: "joined",
        body: `You joined, ${ordinal(i + 1 + (s.called ? 1 : 0))} in line`,
        createdAt: minsAgo(joinedAgo),
      });
      if (i === 0) links.push(`| ↳ ${p.name}'s Ticket (front of the line) | | \`/t/${t.token}\` |`);
    }

    for (const u of s.hostUpdates ?? []) {
      await db.insert(schema.updates).values({ queueId: queue.id, kind: "host", body: u.body, createdAt: minsAgo(u.minutesAgo) });
    }
    console.log(`seeded ${s.name}: ${waiting.length} waiting`);
  }

  console.log("\n| Queue | Queue page | Host link |\n| --- | --- | --- |\n" + links.join("\n"));
  await pool.end();
}

main().catch(async (e) => {
  console.error(e);
  await pool.end();
  process.exit(1);
});
