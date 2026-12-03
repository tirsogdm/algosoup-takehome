# 02: Explore

**What to build:** A Customer opens nextup and finds Queues near them: the Map opens on Redchurch St, E2 with pins showing each Queue's name and Wait estimate, and the list below orders them nearest first, filtered by Queue type and by name.

**Blocked by:** 01: Foundation

**Status:** ready-for-agent

- [ ] Pins show name · wait ("Paused" for a Paused Queue); no clustering
- [ ] List is nearest first from the map centre; distance is walking minutes (straight line, 5 km/h) under 1 km, km otherwise
- [ ] Type filter pills (All, Pop-ups, Drops, Signings, Meet & greets, Food, Talks) and the search box filter the list by Queue name, client-side
- [ ] Area label "E2, Tower Hamlets" (outcode, district) from postcodes.io `/postcodes?lon=&lat=` for the map centre; falls back to "London"; refreshed by "Search this area" after panning
- [ ] Row states: "N min" + "N waiting", "No wait", "Paused", "Opens 10:00 tomorrow"; Finished Queues (Closed or past Last day) don't appear
- [ ] Wait estimate, built test-first: Tickets ahead × Time per ticket; once the Queue has 3 or more calls today, the average gap between its last 5 calls
- [ ] Rows and pins link to the Queue page; quiet "For hosts" link in the header
- [ ] `next build` passes
