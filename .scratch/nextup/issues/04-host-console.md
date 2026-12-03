# 04: Host console

**What to build:** A Host opens their Host link and runs the line: Call next, mark Served or No-show, Remove someone, post an Update to everyone waiting, pause and resume joining, or Close the Queue. Customers see each change on their Ticket within one poll.

**Blocked by:** 03: Queue page, join and live ticket

**Status:** in-review

- [x] Host link opens the console (header tag "Host"); unknown link shows not found
- [x] Venue row with "N waiting · open until HH:MM" and Open/Paused state pill
- [x] Green band for the Called Ticket: "Called Name, party of N, answers", arrival countdown, Served / No-show
- [x] Waiting list in line order: position, name and party, answers, how long they've waited; Remove on hover (tap on mobile)
- [x] Call next ("Call next: Name") marks whoever was Called as Served, Calls the front Ticket, and writes "You moved up to Nth" Updates for everyone still waiting
- [x] Post an update: composer replaces the bottom actions; the Update lands in every waiting Customer's feed as "From <Queue>"
- [x] Pause joining / Resume; Close the queue (red) ends it, and Customers' Tickets show the Queue has closed
- [x] Console polls every ~5s
- [x] Ticket state changes (call next, served, no-show, remove) built test-first
- [x] `next build` passes

## Comments

- Desktop follows Paper: panel with the Called band, Updates composer and history, pause and close; the waiting list is a table with one column per Question and Remove on hover. Mobile: Waiting then Updates in one scrolling section, composer swaps in for the bottom actions; tap a row for Remove.
- When nobody is Called there's no band; "Call next" reads "Nobody waiting" and is disabled when the line is empty.
- Remove and Close ask for confirmation. Close doesn't email yet (05); `closeQueue` returns the Tickets still in line for that.
- Ticket state changes are the test-first `line.ts` core; post update / pause / close are thin writes in `host-commands.ts`.
- Live data: `/api/host/[token]` is dynamic with `Cache-Control: no-store`.
