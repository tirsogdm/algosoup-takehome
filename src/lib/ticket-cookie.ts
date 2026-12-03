/** The cookie that remembers a Customer's Ticket link per Queue (no accounts, see ADR 0001). */
export const ticketCookieName = (queueId: string) => `nx_ticket_${queueId}`;

export const ticketCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 30,
};
