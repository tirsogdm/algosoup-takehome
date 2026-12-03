# 02: Explore

**What to build:** A Customer opens nextup and finds Queues near them: the Map opens on Redchurch St, E2 with pins showing each Queue's name and Wait estimate, and the list below orders them nearest first, filtered by Queue type and by name.

**Blocked by:** 01: Foundation

**Status:** in-review

- [x] Pins show name · wait ("Paused" for a Paused Queue); no clustering
- [x] List is nearest first from the map centre; distance is walking minutes (straight line, 5 km/h) under 1 km, km otherwise
- [x] Type filter pills (All, Pop-ups, Drops, Signings, Meet & greets, Food, Talks) and the search box filter the list by Queue name, client-side
- [x] Area label "E2, Tower Hamlets" (outcode, district) from postcodes.io `/postcodes?lon=&lat=` for the map centre; falls back to "London"; refreshed by "Search this area" after panning
- [x] Row states: "N min" + "N waiting", "No wait", "Paused", "Opens 10:00 tomorrow"; Finished Queues (Closed or past Last day) don't appear
- [x] Wait estimate, built test-first: Tickets ahead × Time per ticket; once the Queue has 3 or more calls today, the average gap between its last 5 calls
- [x] Rows and pins link to the Queue page; quiet "For hosts" link in the header
- [x] `next build` passes

## Comments

- Wait estimate (`src/lib/queue/wait-estimate.ts`): slots ahead are waiting Tickets plus the Called one; the pace is the average gap between the last 5 calls today (London calendar) once there are 3 or more, else Time per ticket. Rounded to whole minutes; 0 shows "No wait".
- Availability (`src/lib/queue/availability.ts`) drives the row states and will gate joins in 06: open (closes at), Paused, "Opens 10:00" / "tomorrow" / weekday, or Finished (hidden).
- The search box filters by Queue name, so its placeholder says "Search queues by name" rather than Paper's "Search an area or a place".
- Pins don't cluster (cut), so Margin Books and Kiln Studio overlap at the default zoom.
