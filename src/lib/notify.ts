/**
 * Sends the emails a command asked for (`notify`), plus the Queue closed emails.
 * Sending never throws (see `@/lib/email`); call this from `after()` so the response isn't held up.
 */
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { queues, tickets, type Ticket } from "@/db/schema";
import { sendQueueClosed, sendYoureIn, sendYoureUp, ticketLink } from "@/lib/email";
import type { Notify } from "@/lib/queue/commands";
import { getTicketView } from "@/lib/views";

/** Seeded demo Customers use example.com: never actually email them (they'd only bounce). */
const isDemoAddress = (email: string) => /@example\.com$/i.test(email.trim());

export async function sendNotifications(notify: Notify[]): Promise<void> {
  if (notify.length === 0) return;
  const rows = await db
    .select({ ticket: tickets, queue: queues })
    .from(tickets)
    .innerJoin(queues, eq(queues.id, tickets.queueId))
    .where(inArray(tickets.id, notify.map((n) => n.ticketId)));

  await Promise.all(
    notify.map(async (n) => {
      const row = rows.find((r) => r.ticket.id === n.ticketId);
      if (!row) return;
      const { ticket: t, queue: q } = row;
      if (isDemoAddress(t.email)) return;
      const ticketUrl = ticketLink(t.token);
      if (n.kind === "youre_up") {
        await sendYoureUp({ to: t.email, name: t.name, queueName: q.name, arriveMinutes: q.arriveMinutes, address: q.address, ticketUrl });
        return;
      }
      const view = await getTicketView(t.token);
      await sendYoureIn({
        to: t.email,
        name: t.name,
        queueName: q.name,
        place: view?.line?.place ?? 1,
        waitMinutes: view?.line?.waitMinutes ?? 0,
        readyAround: view?.line?.around ?? "",
        ticketUrl,
      });
    }),
  );
}

/** Tell everyone still in line that the Queue has closed. */
export async function sendClosedNotices(queueName: string, stillInLine: Ticket[]): Promise<void> {
  await Promise.all(stillInLine.filter((t) => !isDemoAddress(t.email)).map((t) => sendQueueClosed({ to: t.email, name: t.name, queueName })));
}
