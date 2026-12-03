# 05: Emails and go back one place

**What to build:** Customers get emailed when they join (with their Ticket link), when they're Called, and when the Queue is Closed. On their Ticket they can Go back one place, both while waiting and once Called.

**Blocked by:** 04: Host console

**Status:** in-review

- [x] Resend sends from queue@mail.nextup.me.uk: "You're in" with the Ticket link on join (and on a repeat join), "You're up" on being Called, "Queue closed" to everyone waiting on Close; nothing on Served, No-show or Left
- [x] If RESEND_API_KEY is empty after `vercel env pull`, stop and ask for it
- [x] Go back one place while waiting: swaps with the Ticket behind; disabled when last
- [x] Go back one place while Called ("Can't make it?"): returns to the front of the waiting line and the next Ticket is Called (with its email)
- [x] Each move writes Updates for both Tickets ("You went back one place", "You moved up to Nth")
- [x] Go back one place built test-first
- [x] `next build` passes

## Comments

- Emails go out from `after()` so actions aren't held up; sending never throws. RESEND_API_KEY came through from `vercel env pull`.
- Seeded demo Customers (`@example.com`) are never emailed, so clicking around the demo doesn't bounce mail.
- Ticket links in emails: `APP_URL`, else the branch URL on preview deployments, else the production URL.
- Pass to a friend is cut, so "Go back one place" is a single full-width button.
