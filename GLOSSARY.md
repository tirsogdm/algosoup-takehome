# nextup

Virtual queues for short-lived events in London. A **Host** runs a **Queue**; **Customers** join it from anywhere and get called when it's their turn.

## People

**Host**:
The person running a **Queue** at the venue. Identified only by their email and their **Host link**; hosts are the paying side.
_Avoid_: Organiser, owner, admin, merchant

**Customer**:
A person who joins a **Queue**. Joining is free and needs no account.
_Avoid_: Guest, user, visitor, attendee

## Queues

**Queue**:
One short-lived event's line (a pop-up, drop, signing, meet and greet, food pop-up or talk), at one address, run by one **Host**.
_Avoid_: Event, line, listing

**Queue type**:
The kind of event a **Queue** is for: pop-up, drop, signing, meet and greet, food or talk.
_Avoid_: Category

**Opening hours**:
The days a **Queue** opens, one time range shared by all of them, and an optional **Last day**. Customers can only join inside them.
_Avoid_: Schedule, slots

**Last day**:
The final date a **Queue** opens.

**Finished**:
A **Queue** that is **Closed** or past its **Last day**. Finished queues drop off Explore; one only closed for today is not finished.
_Avoid_: Ended, expired, archived

**Paused**:
A **Queue** the **Host** has temporarily stopped new joins for. People already in line keep their place.

**Closed**:
A **Queue** the **Host** has ended for good, telling everyone still waiting.
_Avoid_: Cancelled, deleted

**Time per ticket**:
The **Host**'s estimate of minutes to serve one **Ticket**, whatever its **Party** size. Shown to hosts as "Per person".
_Avoid_: Minutes per person, service time

**Wait estimate**:
How long until a **Ticket** is called: **Tickets** ahead times the **Time per ticket**, or the recent gap between calls once the **Queue** has enough of them today.
_Avoid_: ETA, wait time

**Question**:
Something a **Queue** asks each **Customer** when they join, either pick one from options or short text, required or optional.
_Avoid_: Field, custom field

**Update**:
A message in a **Ticket**'s feed: either posted by the **Host** to everyone waiting, or about that **Ticket** itself ("You joined, 5th in line").
_Avoid_: Notification, announcement, message

## Tickets

**Ticket**:
One **Customer**'s place in a **Queue**, covering their whole **Party**.
_Avoid_: Booking, reservation, spot, entry

**Party**:
The people a **Ticket** covers, counted by party size, up to the **Queue**'s max party.
_Avoid_: Group

**Call next**:
The **Host** calling the front **Ticket**. Whoever was **Called** before is marked **Served**, so only one **Ticket** is ever called.

**Called**:
A **Ticket** whose turn it is: the **Customer** has the queue's time to arrive to reach the front. Shown to them as "you're up".
_Avoid_: Up, active, serving

**Served**:
A **Called** **Ticket** the **Host** has dealt with.
_Avoid_: Done, completed

**No-show**:
A **Called** **Ticket** whose **Customer** didn't arrive, marked by the **Host**.

**Go back one place**:
A **Customer** swapping places with the **Ticket** behind them. If they were **Called**, the next **Ticket** is called instead.
_Avoid_: Snooze, defer, skip

**Left**:
A **Ticket** its **Customer** gave up.
_Avoid_: Cancelled

**Removed**:
A **Ticket** the **Host** took out of the line.
_Avoid_: Kicked, deleted

## Access

**Ticket link**:
The secret URL that is a **Customer**'s key to their **Ticket**, kept in a cookie and sent by email.

**Host link**:
The secret URL that lets whoever holds it run a **Queue**. Shared like a key.
_Avoid_: Admin link, dashboard
