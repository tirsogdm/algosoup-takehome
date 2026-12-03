# 04: Host console

**What to build:** A Host opens their Host link and runs the line: Call next, mark Served or No-show, Remove someone, post an Update to everyone waiting, pause and resume joining, or Close the Queue. Customers see each change on their Ticket within one poll.

**Blocked by:** 03: Queue page, join and live ticket

**Status:** ready-for-agent

- [ ] Host link opens the console (header tag "Host"); unknown link shows not found
- [ ] Venue row with "N waiting · open until HH:MM" and Open/Paused state pill
- [ ] Green band for the Called Ticket: "Called Name, party of N, answers", arrival countdown, Served / No-show
- [ ] Waiting list in line order: position, name and party, answers, how long they've waited; Remove on hover (tap on mobile)
- [ ] Call next ("Call next: Name") marks whoever was Called as Served, Calls the front Ticket, and writes "You moved up to Nth" Updates for everyone still waiting
- [ ] Post an update: composer replaces the bottom actions; the Update lands in every waiting Customer's feed as "From <Queue>"
- [ ] Pause joining / Resume; Close the queue (red) ends it, and Customers' Tickets show the Queue has closed
- [ ] Console polls every ~5s
- [ ] Ticket state changes (call next, served, no-show, remove) built test-first
- [ ] `next build` passes
