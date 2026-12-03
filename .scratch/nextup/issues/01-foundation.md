# 01: Foundation: scaffold, schema, seed, shared components, first deploy

**What to build:** A deployed nextup app with real seeded London Queues behind it and the Paper shared components in place, verified by a bare Explore: the shell, the Map with a pin per seeded Queue, and list rows. Later tickets add behaviour on top of these components rather than restyling them.

**Blocked by:** None (can start immediately)

**Status:** in-review

- [x] Next.js + TypeScript + Tailwind app; env vars come from `vercel env pull`; Vercel functions run in the London region
- [x] Drizzle schema on Neon with three tables: `queues` (Questions as jsonb; Opening hours as open days, one time range, optional Last day; state active/paused/closed; unique host email; Host link token), `tickets` (Ticket link token, name, email, party size, answers, status waiting/called/served/no_show/left/removed, line order key, joined/called/ended times), `updates` (queue, optional ticket, kind, body, time)
- [x] Re-runnable seed (truncates, then inserts; times relative to now) grounded in the Paper Explore board: Kiln Studio sample sale, Margin Books signing (48 Redchurch St, E2; Last day today), Loop e-bike test rides (Paused), Cities After Dark Q&A, Juno Park meet & greet, Inkwell flash day, Fieldwork trainer drop, Pixel Yard play-test (0 waiting), Hot Coals rooftop, Low Hum listening session, plus Brick Lane bao window (closed for today) and Old Street print fair (past its Last day). Placed at roughly the distances Paper shows from Redchurch St
- [x] Margin Books has Paper's three Questions ("Which copy?", "Name for the dedication (optional)", "Photo with Nadia?"), the Host board's waiting list (Priya, Tom, Jordan, Alex, Mo…) with Sam Called, and a couple of host Updates
- [x] Kiln Studio, Margin Books and Hot Coals have served/no-show history earlier today, spaced so the history-based Wait estimate differs from Time per ticket
- [x] README lists every seeded Queue's Host link
- [x] Shared components matching Paper (Bricolage Grotesque; cobalt #1F3DFF, ink #0B0B12, muted #5A5B66, green #0A7D47, red #D93636): shell (wordmark header with optional grey tag, hairline sections, scroll fade with "N more below", mobile stack / 440px desktop panel), Map (Leaflet + CARTO tiles, rendered per page with its own pins, Directions bottom-left, locate-me bottom-right), list row, pills, field, band (cobalt waiting / green you're up), updates feed
- [x] Bare Explore at `/`: the Map centred on Redchurch St, E2 with a pin per non-finished seeded Queue, and list rows for them
- [x] `next build` passes; first deploy is a Vercel preview from pushing the branch (not production)

## Comments

- Vercel's London region id is `lhr1` (not `lon1`); the first preview failed on that and was fixed.
- CARTO's keyless basemaps now return an "API key required" placeholder tile, so the Map defaults to Esri World Light Gray Canvas. `NEXT_PUBLIC_MAP_TILE_URL` / `NEXT_PUBLIC_MAP_TILE_ATTRIBUTION` switch it (e.g. to a keyed CARTO URL).
- Preview deployments sit behind Vercel Authentication (project default).
- `next dev` keeps its own `AGENTS.md`; `CLAUDE.md` imports it with `@AGENTS.md`.
