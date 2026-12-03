import { ordinal } from "@/lib/format";

/**
 * Customer emails as pure functions: typed props in, `{ subject, html, text }` out.
 * Copy rules: address people by name (never by ticket number), no dashes,
 * buttons say exactly what happens, plain, warm and short.
 */

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export interface YoureInProps {
  /** The Customer's name. */
  name: string;
  queueName: string;
  /** Place in line, 1 for the front. */
  place: number;
  /** Wait estimate in minutes. */
  waitMinutes: number;
  /** Roughly when they'll be called: a formatted time ("10:52") or a Date, shown in London time. */
  readyAround: string | Date;
  /** Absolute Ticket link, see `ticketLink()`. */
  ticketUrl: string;
}

export interface YoureUpProps {
  name: string;
  queueName: string;
  /** Minutes the Customer has to get to the front. */
  arriveMinutes: number;
  /** The Queue's address. */
  address: string;
  ticketUrl: string;
}

export interface QueueClosedProps {
  name: string;
  queueName: string;
}

// ---------------------------------------------------------------------------
// Copy helpers

/** Escape a value for HTML text or a double quoted attribute. */
export function escapeHtml(value: string | number): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Subjects are one line, whatever the caller passes in. */
function oneLine(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function minutes(n: number): string {
  const m = Math.max(1, Math.round(n));
  return `${m} ${m === 1 ? "minute" : "minutes"}`;
}

const londonTime = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Europe/London",
});

function clock(value: string | Date): string {
  return typeof value === "string" ? value.trim() : londonTime.format(value);
}

/** "about 14 min, around 10:52", or null when there's no wait left. */
function waitPhrase(waitMinutes: number, readyAround: string | Date): string | null {
  const m = Math.round(waitMinutes);
  if (m <= 0) return null;
  return `about ${m} min, around ${clock(readyAround)}`;
}

// ---------------------------------------------------------------------------
// Layout

const FONT = "'Bricolage Grotesque', system-ui, -apple-system, Segoe UI, sans-serif";
const INK = "#0B0B12";
const MUTED = "#5A5B66";
const COBALT = "#1F3DFF";
const GREEN = "#0A7D47";
const LINE = "#E6E6EC";

const P = `margin:0 0 16px;font-family:${FONT};font-size:16px;line-height:24px;color:${INK};`;
const P_MUTED = `margin:0 0 16px;font-family:${FONT};font-size:14px;line-height:21px;color:${MUTED};`;

function p(html: string, style = P): string {
  return `<p style="${style}">${html}</p>`;
}

function button(label: string, url: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;">
<tr><td bgcolor="${COBALT}" style="background:${COBALT};border-radius:10px;">
<a href="${escapeHtml(url)}" style="display:inline-block;padding:14px 24px;font-family:${FONT};font-size:16px;font-weight:700;line-height:20px;color:#FFFFFF;text-decoration:none;border-radius:10px;">${escapeHtml(label)}</a>
</td></tr>
</table>
${p(`If the button doesn't work, copy this link into your browser:<br><a href="${escapeHtml(url)}" style="color:${COBALT};word-break:break-all;">${escapeHtml(url)}</a>`, P_MUTED)}`;
}

interface LayoutOptions {
  subject: string;
  /** Inbox preview text. */
  preheader: string;
  headline: string;
  /** Green band for "your turn"; plain ink headline otherwise. */
  band?: "green";
  body: string;
  queueName: string;
}

function layout({ subject, preheader, headline, band, body, queueName }: LayoutOptions): string {
  const head = band
    ? `<tr><td bgcolor="${GREEN}" style="background:${GREEN};border-radius:12px;padding:20px 24px;">
<h1 style="margin:0;font-family:${FONT};font-size:24px;line-height:30px;font-weight:700;color:#FFFFFF;">${headline}</h1>
</td></tr>
<tr><td style="height:24px;line-height:24px;font-size:0;">&nbsp;</td></tr>`
    : `<tr><td style="padding:0 0 16px;">
<h1 style="margin:0;font-family:${FONT};font-size:24px;line-height:30px;font-weight:700;color:${INK};">${headline}</h1>
</td></tr>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#FFFFFF;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#FFFFFF" style="background:#FFFFFF;">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">
<tr><td style="padding:0 0 28px;font-family:${FONT};font-size:20px;line-height:24px;font-weight:700;color:${INK};">
<span style="color:${COBALT};">&#9679;</span>&nbsp;nextup
</td></tr>
${head}
<tr><td>
${body}
</td></tr>
<tr><td style="padding:16px 0 0;border-top:1px solid ${LINE};">
${p(`You're getting this because you joined ${escapeHtml(queueName)} on nextup.`, `margin:0;font-family:${FONT};font-size:13px;line-height:19px;color:${MUTED};`)}
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function textEmail(paragraphs: string[], queueName: string): string {
  return [...paragraphs, "nextup", `You're getting this because you joined ${queueName} on nextup.`].join(
    "\n\n",
  );
}

// ---------------------------------------------------------------------------
// Emails

/** Sent when a Customer joins a Queue, and again when the same email joins again. */
export function renderYoureIn(props: YoureInProps): RenderedEmail {
  const name = props.name.trim();
  const queue = props.queueName.trim();
  const place = `You're ${ordinal(props.place)} in line.`;
  const wait = waitPhrase(props.waitMinutes, props.readyAround);
  const waitLine = wait ? `Your wait is ${wait}.` : "You should be up any minute now.";
  const anywhere = "Wait anywhere you like, we'll email you when it's your turn.";
  const subject = oneLine(`You're in the queue for ${queue}`);

  const html = layout({
    subject,
    preheader: `${place} ${waitLine}`,
    headline: `Hi ${escapeHtml(name)}, you're in`,
    queueName: queue,
    body: [
      p(`You're in the queue for <strong>${escapeHtml(queue)}</strong>.`),
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 20px;border:1px solid ${LINE};border-radius:12px;">
<tr><td style="padding:16px 20px;">
<p style="margin:0 0 4px;font-family:${FONT};font-size:20px;line-height:26px;font-weight:700;color:${COBALT};">${escapeHtml(place)}</p>
<p style="margin:0;font-family:${FONT};font-size:15px;line-height:22px;color:${MUTED};">${escapeHtml(waitLine)}</p>
</td></tr>
</table>`,
      p(escapeHtml(anywhere)),
      button("See your ticket", props.ticketUrl),
    ].join("\n"),
  });

  const text = textEmail(
    [
      `Hi ${name}, you're in the queue for ${queue}.`,
      `${place} ${waitLine}`,
      anywhere,
      `See your ticket:\n${props.ticketUrl}`,
    ],
    queue,
  );

  return { subject, html, text };
}

/** Sent when a Customer's Ticket is Called. */
export function renderYoureUp(props: YoureUpProps): RenderedEmail {
  const name = props.name.trim();
  const queue = props.queueName.trim();
  const address = props.address.trim();
  const arrive = `You have ${minutes(props.arriveMinutes)} to get to the front.`;
  const cantMakeIt = "Can't make it? You can go back one place or leave the queue from your ticket.";
  const subject = oneLine(`${name}, it's your turn at ${queue}`);

  const html = layout({
    subject,
    preheader: `${arrive} ${address}`,
    headline: `${escapeHtml(name)}, it's your turn at ${escapeHtml(queue)}`,
    band: "green",
    queueName: queue,
    body: [
      p(`<strong>${escapeHtml(arrive)}</strong>`),
      p(
        `<span style="color:${MUTED};">Where</span><br>${escapeHtml(address)}`,
      ),
      button("See your ticket", props.ticketUrl),
      p(escapeHtml(cantMakeIt), P_MUTED),
    ].join("\n"),
  });

  const text = textEmail(
    [
      `${name}, it's your turn at ${queue}.`,
      arrive,
      `Where: ${address}`,
      `See your ticket:\n${props.ticketUrl}`,
      cantMakeIt,
    ],
    queue,
  );

  return { subject, html, text };
}

/** Sent to everyone still waiting when the Host closes the Queue. */
export function renderQueueClosed(props: QueueClosedProps): RenderedEmail {
  const name = props.name.trim();
  const queue = props.queueName.trim();
  const sorry = "We're sorry you didn't get your turn, and thank you for waiting.";
  const subject = oneLine(`${queue} has closed`);

  const html = layout({
    subject,
    preheader: `${queue} won't be calling anyone else today.`,
    headline: `${escapeHtml(queue)} has closed`,
    queueName: queue,
    body: [
      p(`Hi ${escapeHtml(name)},`),
      p(`<strong>${escapeHtml(queue)}</strong> has closed and won't be calling anyone else today.`),
      p(escapeHtml(sorry)),
    ].join("\n"),
  });

  const text = textEmail(
    [`Hi ${name},`, `${queue} has closed and won't be calling anyone else today.`, sorry],
    queue,
  );

  return { subject, html, text };
}
