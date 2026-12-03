# 03: Queue page, join and live ticket

**What to build:** A Customer opens a Queue, joins with their name, email, Party size and the Queue's Questions, and lands on a live Ticket that shows their Wait estimate and place in line, the Updates feed, and turns green with an arrival countdown once they're Called. They can leave the queue.

**Blocked by:** 02: Explore

**Status:** ready-for-agent

- [ ] Queue page: venue row (name, address · distance), Map with the venue pin, description, rule tags ("Up to N people", "N min to arrive", "Join remotely", "Today only" when today is the Last day), current wait in plain text with "around HH:MM", "N waiting · open until HH:MM"
- [ ] Join form: Your name, Your email, the Queue's Questions (pick one / short text, required or optional, in order), party size stepper capped at max party; Join disabled until every required field is filled
- [ ] Joining with an email that already has a waiting or Called Ticket in this Queue returns that Ticket instead of creating another
- [ ] Ticket page (Ticket link): cobalt band with "Name, you're up in about N min", "around HH:MM", place in line and closing time; Updates feed newest first including "You joined, Nth in line"
- [ ] Called Ticket: green band "Name, it's your turn", countdown of the Queue's time to arrive from when they were Called
- [ ] Leave the queue (red) marks the Ticket Left
- [ ] Cookie maps Queue to Ticket link: opening the Queue page with a live Ticket redirects to it
- [ ] Ticket page polls every ~5s; shows "Reconnecting…" only when it can't
- [ ] Join, Leave and place in line built test-first
- [ ] `next build` passes
