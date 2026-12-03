# 03: Queue page, join and live ticket

**What to build:** A Customer opens a Queue, joins with their name, email, Party size and the Queue's Questions, and lands on a live Ticket that shows their Wait estimate and place in line, the Updates feed, and turns green with an arrival countdown once they're Called. They can leave the queue.

**Blocked by:** 02: Explore

**Status:** in-review

- [x] Queue page: venue row (name, address · distance), Map with the venue pin, description, rule tags ("Up to N people", "N min to arrive", "Join remotely", "Today only" when today is the Last day), current wait in plain text with "around HH:MM", "N waiting · open until HH:MM"
- [x] Join form: Your name, Your email, the Queue's Questions (pick one / short text, required or optional, in order), party size stepper capped at max party; Join disabled until every required field is filled
- [x] Joining with an email that already has a waiting or Called Ticket in this Queue returns that Ticket instead of creating another
- [x] Ticket page (Ticket link): cobalt band with "Name, you're up in about N min", "around HH:MM", place in line and closing time; Updates feed newest first including "You joined, Nth in line"
- [x] Called Ticket: green band "Name, it's your turn", countdown of the Queue's time to arrive from when they were Called
- [x] Leave the queue (red) marks the Ticket Left
- [x] Cookie maps Queue to Ticket link: opening the Queue page with a live Ticket redirects to it
- [x] Ticket page polls every ~5s; shows "Reconnecting…" only when it can't
- [x] Join, Leave and place in line built test-first
- [x] `next build` passes

## Comments

- Place in line counts waiting Tickets only (the Called one isn't "ahead"); the wait still includes the Called Ticket's slot.
- Venue row shows the address without "· N min walk": we don't know where the Customer is unless they tap locate-me.
- Leave asks for confirmation. Go back one place lands in 05; Pass to a friend is cut.
- The poll endpoint sets the Queue's ticket cookie, so opening a Ticket link from an email also enables the Queue page redirect.
- Live data: `/api/tickets/[token]` is dynamic with `Cache-Control: no-store`; the Queue and Ticket pages read inside Suspense after `connection()`.
