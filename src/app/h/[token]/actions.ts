"use server";

import { callNext, markNoShow, markServed, removeTicket } from "@/lib/queue/commands";
import { closeQueue, postUpdate, setPaused } from "@/lib/queue/host-commands";

type Done = { ok: boolean };

export async function callNextAction(hostToken: string): Promise<Done> {
  return { ok: (await callNext(hostToken)).ok };
}
export async function servedAction(hostToken: string, ticketId: string): Promise<Done> {
  return { ok: (await markServed(hostToken, ticketId)).ok };
}
export async function noShowAction(hostToken: string, ticketId: string): Promise<Done> {
  return { ok: (await markNoShow(hostToken, ticketId)).ok };
}
export async function removeAction(hostToken: string, ticketId: string): Promise<Done> {
  return { ok: (await removeTicket(hostToken, ticketId)).ok };
}
export async function postUpdateAction(hostToken: string, body: string): Promise<Done> {
  return { ok: (await postUpdate(hostToken, body)).ok };
}
export async function pauseAction(hostToken: string, paused: boolean): Promise<Done> {
  return setPaused(hostToken, paused);
}
export async function closeAction(hostToken: string): Promise<Done> {
  return { ok: (await closeQueue(hostToken)).ok };
}
