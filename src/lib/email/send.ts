import { Resend } from "resend";
import {
  renderQueueClosed,
  renderYoureIn,
  renderYoureUp,
  type QueueClosedProps,
  type RenderedEmail,
  type YoureInProps,
  type YoureUpProps,
} from "./templates";

/** Used when `EMAIL_FROM` isn't set. */
export const DEFAULT_FROM = "nextup <queue@mail.nextup.me.uk>";

export type SendResult = { sent: true; id: string } | { sent: false; reason: string };

export interface OutgoingEmail {
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
}

/** The slice of Resend's `emails` API we use; inject a fake in tests. */
export interface EmailClient {
  send(email: OutgoingEmail): Promise<{
    data: { id: string } | null;
    error: { message: string } | null;
  }>;
}

export interface SendOptions {
  /** Defaults to a Resend client built from `RESEND_API_KEY`; `null` means "no client, skip". */
  client?: EmailClient | null;
  /** Defaults to `EMAIL_FROM`, then `DEFAULT_FROM`. */
  from?: string;
}

/** Who gets the email. */
export interface Recipient {
  to: string;
}

let cached: { key: string; client: EmailClient } | null = null;
let warnedNoKey = false;

function clientFromEnv(): EmailClient | null {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return null;
  if (cached?.key !== key) cached = { key, client: new Resend(key).emails };
  return cached.client;
}

/** Render and send one email. Never throws: failures are logged and returned. */
async function deliver(
  kind: string,
  to: string,
  render: () => RenderedEmail,
  options: SendOptions = {},
): Promise<SendResult> {
  try {
    const client = options.client === undefined ? clientFromEnv() : options.client;
    if (!client) {
      if (!warnedNoKey) {
        warnedNoKey = true;
        console.warn("[email] RESEND_API_KEY is not set, skipping all emails");
      }
      return { sent: false, reason: "RESEND_API_KEY is not set" };
    }
    if (!to.trim()) return { sent: false, reason: "No recipient" };

    const from = options.from ?? (process.env.EMAIL_FROM?.trim() || DEFAULT_FROM);
    const { subject, html, text } = render();
    const { data, error } = await client.send({ from, to: to.trim(), subject, html, text });

    if (error || !data) {
      const reason = error?.message ?? "No id returned";
      console.error(`[email] ${kind} not sent: ${reason}`);
      return { sent: false, reason };
    }
    return { sent: true, id: data.id };
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.error(`[email] ${kind} not sent: ${reason}`);
    return { sent: false, reason };
  }
}

/** "You're in": on join, and again when the same email joins again. */
export function sendYoureIn(
  { to, ...props }: YoureInProps & Recipient,
  options?: SendOptions,
): Promise<SendResult> {
  return deliver("youre-in", to, () => renderYoureIn(props), options);
}

/** "You're up": when the Customer's Ticket is Called. */
export function sendYoureUp(
  { to, ...props }: YoureUpProps & Recipient,
  options?: SendOptions,
): Promise<SendResult> {
  return deliver("youre-up", to, () => renderYoureUp(props), options);
}

/** "Queue closed": to each Customer still waiting when the Host closes the Queue. */
export function sendQueueClosed(
  { to, ...props }: QueueClosedProps & Recipient,
  options?: SendOptions,
): Promise<SendResult> {
  return deliver("queue-closed", to, () => renderQueueClosed(props), options);
}
