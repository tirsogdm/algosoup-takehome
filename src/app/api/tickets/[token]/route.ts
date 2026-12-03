import { connection, NextResponse } from "next/server";
import { ticketCookieName, ticketCookieOptions } from "@/lib/ticket-cookie";
import { getTicketView } from "@/lib/views";

/** Polled by the Ticket page every ~5s. Live data: never cached. */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  const view = await getTicketView(token);
  if (!view) return NextResponse.json({ error: "not_found" }, { status: 404, headers: { "Cache-Control": "no-store" } });
  const res = NextResponse.json(view, { headers: { "Cache-Control": "no-store" } });
  // Opening a Ticket link (e.g. from the email) remembers it for this Queue.
  if (view.ticket.status === "waiting" || view.ticket.status === "called") {
    res.cookies.set(ticketCookieName(view.queue.id), token, ticketCookieOptions);
  }
  return res;
}
