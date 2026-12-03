"use server";

import { cookies } from "next/headers";
import { after } from "next/server";
import type { Answers } from "@/db/schema";
import { joinQueue } from "@/lib/queue/commands";
import { sendNotifications } from "@/lib/notify";
import { ticketCookieName, ticketCookieOptions } from "@/lib/ticket-cookie";

export type JoinState = { ok: true; token: string } | { ok: false; message: string; questionId?: string };

const MESSAGES: Record<string, string> = {
  queue_not_found: "We couldn't find this queue.",
  queue_closed: "This queue has closed.",
  queue_paused: "Joining is paused for now, try again in a bit.",
  queue_not_open: "This queue isn't open right now.",
  invalid_email: "That email doesn't look right.",
  missing_name: "Add your name so the host can call you.",
  invalid_party_size: "Check your party size.",
  missing_answer: "Answer the questions marked as required.",
  invalid_answer: "One of your answers isn't an option.",
  unknown_question: "This queue's questions changed, reload and try again.",
};

/** Customer joins a Queue; remembers the Ticket link in a cookie. */
export async function joinAction(
  slug: string,
  input: { name: string; email: string; partySize: number; answers: Answers },
): Promise<JoinState> {
  const result = await joinQueue(slug, input);
  if (!result.ok) {
    return {
      ok: false,
      message: MESSAGES[result.reason] ?? "Something went wrong, try again.",
      questionId: "questionId" in result ? result.questionId : undefined,
    };
  }
  (await cookies()).set(ticketCookieName(result.ticket.queueId), result.ticket.token, ticketCookieOptions);
  after(() => sendNotifications(result.notify));
  return { ok: true, token: result.ticket.token };
}
