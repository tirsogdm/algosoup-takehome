# 05: Emails and go back one place

**What to build:** Customers get emailed when they join (with their Ticket link), when they're Called, and when the Queue is Closed. On their Ticket they can Go back one place, both while waiting and once Called.

**Blocked by:** 04: Host console

**Status:** ready-for-agent

- [ ] Resend sends from queue@mail.nextup.me.uk: "You're in" with the Ticket link on join (and on a repeat join), "You're up" on being Called, "Queue closed" to everyone waiting on Close; nothing on Served, No-show or Left
- [ ] If RESEND_API_KEY is empty after `vercel env pull`, stop and ask for it
- [ ] Go back one place while waiting: swaps with the Ticket behind; disabled when last
- [ ] Go back one place while Called ("Can't make it?"): returns to the front of the waiting line and the next Ticket is Called (with its email)
- [ ] Each move writes Updates for both Tickets ("You went back one place", "You moved up to Nth")
- [ ] Go back one place built test-first
- [ ] `next build` passes
