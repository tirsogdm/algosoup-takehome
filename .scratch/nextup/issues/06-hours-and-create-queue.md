# 06: Opening hours and create queue

**What to build:** Opening hours govern joining, and a new Host can create a Queue from "For hosts" and get their Host link by email.

**Blocked by:** 05: Emails and go back one place

**Status:** wontfix (cut for time in v1)

- [ ] Joining is off outside Opening hours (Queue page says when it opens) and once the Wait estimate would run past today's closing time; Customers already in line keep their place
- [ ] Create queue (header tag "New queue"): name, postcode looked up via postcodes.io `/postcodes/<postcode>` to drop the pin, which the Host drags to the door; type, one line description (optional), max party, time to arrive, per person, open days, one time range, optional Last day, Your email
- [ ] No question builder (seeded Questions still work)
- [ ] Creating sends the Host link by email; creating again with the same email doesn't make a second Queue, it re-sends the existing Host link
- [ ] New Queue appears on Explore
- [ ] `next build` passes

## Comments

- Cut for time; listed in the README under "Cut for time". Joins are already refused outside Opening hours (checked in `joinQueue`); the past-closing rule and create queue remain.
