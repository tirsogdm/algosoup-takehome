"use server";

import { leaveQueue } from "@/lib/queue/commands";

/** Customer leaves the queue from their Ticket. */
export async function leaveAction(token: string): Promise<{ ok: boolean }> {
  const result = await leaveQueue(token);
  return { ok: result.ok };
}
