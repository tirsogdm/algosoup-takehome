"use server";

import { after } from "next/server";
import { sendNotifications } from "@/lib/notify";
import { goBackOnePlace, leaveQueue } from "@/lib/queue/commands";

/** Customer leaves the queue from their Ticket. */
export async function leaveAction(token: string): Promise<{ ok: boolean }> {
  const result = await leaveQueue(token);
  return { ok: result.ok };
}

/** Customer swaps with the Ticket behind them (or, once Called, lets the next person go first). */
export async function goBackAction(token: string): Promise<{ ok: boolean }> {
  const result = await goBackOnePlace(token);
  if (result.ok && result.notify.length > 0) after(() => sendNotifications(result.notify));
  return { ok: result.ok };
}
