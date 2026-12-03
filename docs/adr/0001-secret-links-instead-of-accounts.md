# Secret links instead of accounts

Neither Customers nor Hosts have accounts. A Ticket link (kept in a cookie and emailed) is the Customer's key, and a Host link (emailed on create) lets whoever holds it run the Queue. The Host's email is the only identity, so it's one Queue per email. We chose this so joining takes seconds and a Host can start in a minute. The cost: anyone with a link has full access, links can't be revoked, and a Host can't run two queues. Adding accounts later means migrating identity off `host_email` and the link tokens.
