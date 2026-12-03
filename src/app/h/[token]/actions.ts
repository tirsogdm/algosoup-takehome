"use server";

import { after } from "next/server";
import { sendClosedNotices, sendNotifications } from "@/lib/notify";
import { callNext, markNoShow, markServed, removeTicket, type Notify } from "@/lib/queue/commands";
import { closeQueue, postUpdate, setPaused } from "@/lib/queue/host-commands";

type Done = { ok: boolean };

/** Sends whatever emails a command asked for, after the response. */
function done(result: { ok: true; notify: Notify[] } | { ok: false }): Done {
  if (result.ok && result.notify.length > 0) after(() => sendNotifications(result.notify));
  return { ok: result.ok };
}

export async function callNextAction(hostToken: string): Promise<Done> {
  return done(await callNext(hostToken));
}
export async function servedAction(hostToken: string, ticketId: string): Promise<Done> {
  return done(await markServed(hostToken, ticketId));
}
export async function noShowAction(hostToken: string, ticketId: string): Promise<Done> {
  return done(await markNoShow(hostToken, ticketId));
}
export async function removeAction(hostToken: string, ticketId: string): Promise<Done> {
  return done(await removeTicket(hostToken, ticketId));
}
export async function postUpdateAction(hostToken: string, body: string): Promise<Done> {
  return { ok: (await postUpdate(hostToken, body)).ok };
}
export async function pauseAction(hostToken: string, paused: boolean): Promise<Done> {
  return setPaused(hostToken, paused);
}
export async function closeAction(hostToken: string): Promise<Done> {
  const result = await closeQueue(hostToken);
  if (result.ok && result.stillInLine.length > 0) {
    after(() => sendClosedNotices(result.queueName, result.stillInLine));
  }
  return { ok: result.ok };
}
