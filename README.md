# nextup

Virtual queues for short-lived events in London: pop-ups, drops, signings, meet and greets, food pop-ups and talks. Customers find a queue on the map, join with their name and email, wait anywhere, and get called (on screen and by email) when it's their turn. **Hosts** run the line and are the ones who pay (per queue or subscription); joining is free. No accounts: a secret Ticket link or Host link is the key.

**Live:** https://www.nextup.me.uk

## Before the clock

Everything listed here happened before the timed hour; no app code was written.

- **Idea.** I brainstormed several ideas of my own (an engagement-status tool for engineering firms, bill splitting, a wardrobe/equipment inventory, virtual queues) and pressure-tested them with Claude. I chose virtual queues for short-lived events (pop-ups, drops, signings, talks) as opposed to long-running businesses like barbers (which required more elaborate booking systems). Queue creators (hosts, venues, promoters) pay, per queue, by usage, or by subscription; joining is free. The idea is to make it very easy for anyone to spin up a queue.
- **Design (Paper).** A few sessions of back and forth, partly drawn by me and partly by Claude under my direction, converging on the right conceptual model (one live page, wait time over position, no accounts, queue-defined questions) and then the screens: explore, join, ticket, you're up, host console and create queue, on mobile and desktop, plus read-me boards (agent-written) recording the design rules. Link: https://app.paper.design/file/01M8Y6NGTPSB40C8AXJBNPWMCW/p-1-0
- **Setup.** Accounts and plumbing only: domain (nextup.me.uk), Resend with a verified sending domain, a Vercel project, a Neon database, and environment variables. I also copied Matt Pocock's agent skills into the repo (configured at the start of the build session). The empty "Initial commit" is Conductor's placeholder for a new repo.

The build session starts from a short brief and the Paper link; its full transcript is exported alongside this repo.

## Try it

1. Open https://www.nextup.me.uk, pick a queue on the map or in the list, and join with your own email (you'll get a "You're in" email with your Ticket link).
2. Open that queue's Host link (below) in another window and press **Call next** until it's you: your ticket turns green with an arrival countdown and you get a "You're up" email.
3. On the ticket, try **Go back one place** or **Leave the queue**; on the host side try Served / No-show, post an update, pause and close.

Seeded demo customers use `@example.com` and are never emailed. Ready-made tickets: [Sam, Called](https://www.nextup.me.uk/t/HmaBaTYU9J3KBDNrRe11Q0) and [Priya, front of the line](https://www.nextup.me.uk/t/zfm2kLXAYXCk7Nl422bod2) at Margin Books. Times in the seed are relative to when it ran, so reseed before a demo (`npm run db:seed`).

### Host links

Anyone with a Host link can run that queue. Tokens are deterministic, so these survive reseeding.

| Queue | Host link |
| --- | --- |
| [Kiln Studio sample sale](https://www.nextup.me.uk/q/kiln-studio-sample-sale) | [/h/oWG7Ahc5Z-n9_u0XMTDiDg](https://www.nextup.me.uk/h/oWG7Ahc5Z-n9_u0XMTDiDg) |
| [Margin Books signing](https://www.nextup.me.uk/q/margin-books-signing) | [/h/2OlElz9Q-Vm_DDKQQg1j1z](https://www.nextup.me.uk/h/2OlElz9Q-Vm_DDKQQg1j1z) |
| [Loop e-bike test rides (Paused)](https://www.nextup.me.uk/q/loop-e-bike-test-rides) | [/h/m19ItgEhoRRceo9T7f-gKl](https://www.nextup.me.uk/h/m19ItgEhoRRceo9T7f-gKl) |
| [Cities After Dark Q&A](https://www.nextup.me.uk/q/cities-after-dark-qa) | [/h/HXJ-XgRBwBFXyI__ihLRID](https://www.nextup.me.uk/h/HXJ-XgRBwBFXyI__ihLRID) |
| [Juno Park meet & greet](https://www.nextup.me.uk/q/juno-park-meet-and-greet) | [/h/w6OJl2HpL3ST80a2dz8pCJ](https://www.nextup.me.uk/h/w6OJl2HpL3ST80a2dz8pCJ) |
| [Inkwell flash day](https://www.nextup.me.uk/q/inkwell-flash-day) | [/h/8nzBj_ngVtijL8Qii3Plqj](https://www.nextup.me.uk/h/8nzBj_ngVtijL8Qii3Plqj) |
| [Fieldwork trainer drop](https://www.nextup.me.uk/q/fieldwork-trainer-drop) | [/h/9cLQeCiwLZtLAz0urZ8T_t](https://www.nextup.me.uk/h/9cLQeCiwLZtLAz0urZ8T_t) |
| [Pixel Yard play-test](https://www.nextup.me.uk/q/pixel-yard-play-test) | [/h/FcsNy7QFaHJ7rOGQ_yonIu](https://www.nextup.me.uk/h/FcsNy7QFaHJ7rOGQ_yonIu) |
| [Hot Coals rooftop](https://www.nextup.me.uk/q/hot-coals-rooftop) | [/h/hWbzwcp2twQSTBqYu3yag2](https://www.nextup.me.uk/h/hWbzwcp2twQSTBqYu3yag2) |
| [Low Hum listening session](https://www.nextup.me.uk/q/low-hum-listening-session) | [/h/mlxZ21YD5p4N4nidUEs5hY](https://www.nextup.me.uk/h/mlxZ21YD5p4N4nidUEs5hY) |
| [Brick Lane bao window (closed today)](https://www.nextup.me.uk/q/brick-lane-bao-window) | [/h/95c7wCsWKabWi0-ECq02mz](https://www.nextup.me.uk/h/95c7wCsWKabWi0-ECq02mz) |
| [Old Street print fair (finished, hidden)](https://www.nextup.me.uk/q/old-street-print-fair) | [/h/Ny8FfZjEBV_T5y5neCdDgz](https://www.nextup.me.uk/h/Ny8FfZjEBV_T5y5neCdDgz) |

## Stack and structure

Next.js 16 (App Router, Cache Components) + TypeScript + Tailwind on Vercel (`lhr1`), Neon Postgres (eu-west-2) + Drizzle, Leaflet (Esri light grey tiles), postcodes.io for the area label, Resend for email. Pages poll every 5s; live data is read per request and polling endpoints send `no-store`.

**Data model** (`src/db/schema.ts`), three tables:
- `queues`: venue, type, Opening hours (days, one time range, optional last day), state `active | paused | closed`, Time per ticket, the queue's Questions as jsonb, host email (one queue per email) and Host link token.
- `tickets`: one per party; status `waiting | called | served | no_show | left | removed`, a `line_key` for order, answers, Ticket link token, joined / called / ended times.
- `updates`: the feed; from the host to everyone (`ticket_id` null) or about one ticket (joined, moved up, went back, called).

**Where things live:**
- `src/lib/queue/line.ts`: pure Ticket state changes (join, leave, remove, call next, served, no-show, go back one place) returning plans; `commands.ts` applies them in one transaction per command with the queue row locked.
- `src/lib/queue/wait-estimate.ts`: Tickets ahead × Time per ticket, or the average gap between the last 5 calls once a queue has 3+ calls today. `availability.ts`: open / paused / opens later / finished. `position.ts`: place in line.
- Tests sit next to them (`*.test.ts`, vitest), plus `src/lib/email/` (Resend sender and the three templates).
- `src/lib/views.ts`: read models for the queue page, ticket and host console. Pages are in `src/app` (`/`, `/q/[slug]`, `/t/[token]`, `/h/[token]`), shared Paper components in `src/components`.
- Vocabulary in `GLOSSARY.md`, decisions in `docs/adr/`, tickets in `.scratch/nextup/issues/`.

## Local setup

```sh
vercel link && vercel env pull .env.local   # DATABASE_URL, RESEND_API_KEY, EMAIL_FROM
npm install
npm run db:migrate   # apply drizzle/ migrations
npm run db:seed      # truncate and reseed the demo queues
npm run dev          # http://localhost:3000
npm test             # vitest
```

Development, preview and production share one Neon database, so seeding locally reseeds the live demo.

## Cut for time

The build ran over the hour (core loop live after about 1h30) to finish the core flow. Cut, from the end of the priority list:
- **Create queue** (ticket 06): the "For hosts" link has nowhere to go yet; hosts exist only through the seed.
- **Opening-hours join rules** (ticket 06): stopping joins once the estimate runs past closing time. Joins are already refused when a queue is paused, closed, outside its hours or finished.
- **Pass to a friend**, **pin clustering** and the **question builder**: cut up front; seeded Questions still work.

## Known rough edges

- Pins don't cluster, so nearby queues overlap (Margin Books and Kiln Studio at the default zoom).
- The arrival countdown just stops at 0:00; the host decides with Served or No-show.
- The venue row shows the address without walking time, since we don't know where the customer is.
- Email delivery can't be checked from the app: the Resend key is send-only.
- Map tiles are Esri's: CARTO's keyless basemaps now need an API key (set `NEXT_PUBLIC_MAP_TILE_URL` to switch).
- No "moved up" update when someone ahead leaves or is removed; only Call next and Go back write them.

## Next

- Show people already served, so the host can move back and forth through the line.
- An "arrived / being served" state, so the host isn't stuck in the arrival countdown with only Served or No-show.
