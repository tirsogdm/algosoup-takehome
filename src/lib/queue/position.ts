/**
 * Place in line for a waiting Ticket: 1 + the waiting Tickets ahead of it.
 * `waiting` must be in line order; the Called Ticket is not part of it.
 */
export function position(waiting: { id: string }[], ticketId: string): { place: number; ahead: number; behind: number } | null {
  const i = waiting.findIndex((t) => t.id === ticketId);
  if (i < 0) return null;
  return { place: i + 1, ahead: i, behind: waiting.length - i - 1 };
}
