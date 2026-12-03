import { describe, expect, it } from "vitest";
import {
  escapeHtml,
  renderQueueClosed,
  renderYoureIn,
  renderYoureUp,
  type RenderedEmail,
} from "./templates";

const ticketUrl = "https://nextup.me.uk/t/a1-b2_c3";

const youreIn = {
  name: "Sam",
  queueName: "Margin Books signing",
  place: 5,
  waitMinutes: 14,
  readyAround: "10:52",
  ticketUrl,
};

const youreUp = {
  name: "Sam",
  queueName: "Margin Books signing",
  arriveMinutes: 5,
  address: "48 Redchurch St, E2",
  ticketUrl,
};

const closed = { name: "Sam", queueName: "Margin Books signing" };

/** What a reader sees in the HTML: no head, tags, entities or URLs. */
function visibleText(html: string): string {
  return html
    .replace(/<head>[\s\S]*?<\/head>/i, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<\/?(strong|b|i|em|span|a)\b[^>]*>/gi, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");
}

function withoutUrls(s: string): string {
  return s.replace(/https?:\/\/\S+/g, "");
}

const DASHES = /[-–—]/;

function expectNoDashes(email: RenderedEmail) {
  expect(email.subject).not.toMatch(DASHES);
  expect(withoutUrls(email.text)).not.toMatch(DASHES);
  expect(withoutUrls(visibleText(email.html))).not.toMatch(DASHES);
}

function expectEverywhere(email: RenderedEmail, ...needles: string[]) {
  const seen = visibleText(email.html);
  for (const needle of needles) {
    expect(email.text).toContain(needle);
    expect(seen).toContain(needle);
  }
}

describe("escapeHtml", () => {
  it("escapes HTML special characters", () => {
    expect(escapeHtml(`<a href="x">Tom & Jo's</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;Tom &amp; Jo&#39;s&lt;/a&gt;",
    );
  });
});

describe("renderYoureIn", () => {
  const email = renderYoureIn(youreIn);

  it("has the subject line", () => {
    expect(email.subject).toBe("You're in the queue for Margin Books signing");
  });

  it("includes the name, Queue, place, wait estimate and wait anywhere note", () => {
    expectEverywhere(
      email,
      "Sam",
      "Margin Books signing",
      "You're 5th in line",
      "about 14 min, around 10:52",
      "Wait anywhere you like, we'll email you when it's your turn.",
    );
  });

  it("links to the Ticket with a See your ticket button", () => {
    expect(email.text).toContain(`See your ticket:\n${ticketUrl}`);
    expect(email.html).toContain(`href="${ticketUrl}"`);
    expect(visibleText(email.html)).toContain("See your ticket");
  });

  it("uses ordinals for the place", () => {
    expect(renderYoureIn({ ...youreIn, place: 1 }).text).toContain("You're 1st in line.");
    expect(renderYoureIn({ ...youreIn, place: 12 }).text).toContain("You're 12th in line.");
    expect(renderYoureIn({ ...youreIn, place: 23 }).text).toContain("You're 23rd in line.");
  });

  it("formats a Date in London time", () => {
    const winter = renderYoureIn({ ...youreIn, readyAround: new Date("2026-12-03T10:52:00Z") });
    expect(winter.text).toContain("around 10:52");
    const summer = renderYoureIn({ ...youreIn, readyAround: new Date("2026-07-01T09:52:00Z") });
    expect(summer.text).toContain("around 10:52");
  });

  it("says any minute now when there's no wait left", () => {
    const front = renderYoureIn({ ...youreIn, place: 1, waitMinutes: 0 });
    expect(front.text).toContain("You should be up any minute now.");
    expect(front.text).not.toContain("about 0 min");
  });

  it("never mentions a ticket number", () => {
    expect(email.text).not.toMatch(/#\d|ticket number/i);
  });

  it("has no dashes in visible copy", () => expectNoDashes(email));
});

describe("renderYoureUp", () => {
  const email = renderYoureUp(youreUp);

  it("has the subject line", () => {
    expect(email.subject).toBe("Sam, it's your turn at Margin Books signing");
  });

  it("includes the name, Queue, time to arrive, address and options", () => {
    expectEverywhere(
      email,
      "Sam, it's your turn at Margin Books signing",
      "You have 5 minutes to get to the front.",
      "48 Redchurch St, E2",
      "Can't make it? You can go back one place or leave the queue from your ticket.",
    );
  });

  it("links to the Ticket", () => {
    expect(email.text).toContain(ticketUrl);
    expect(email.html).toContain(`href="${ticketUrl}"`);
    expect(visibleText(email.html)).toContain("See your ticket");
  });

  it("uses the green your turn band", () => {
    expect(email.html).toContain("#0A7D47");
  });

  it("says minute for one minute", () => {
    expect(renderYoureUp({ ...youreUp, arriveMinutes: 1 }).text).toContain(
      "You have 1 minute to get to the front.",
    );
  });

  it("has no dashes in visible copy", () => expectNoDashes(email));
});

describe("renderQueueClosed", () => {
  const email = renderQueueClosed(closed);

  it("has the subject line", () => {
    expect(email.subject).toBe("Margin Books signing has closed");
  });

  it("includes the name, Queue and a sorry", () => {
    expectEverywhere(
      email,
      "Hi Sam,",
      "Margin Books signing has closed and won't be calling anyone else today.",
      "sorry",
    );
  });

  it("has no links", () => {
    expect(email.html).not.toContain("href=");
    expect(email.text).not.toMatch(/https?:\/\//);
  });

  it("has no dashes in visible copy", () => expectNoDashes(email));
});

describe("escaping", () => {
  const name = `<script>alert("x")</script> & O'Neil`;
  const queueName = `Tom & Jo's <b>pop up</b>`;
  const emails = [
    renderYoureIn({ ...youreIn, name, queueName, readyAround: "<i>10:52</i>" }),
    renderYoureUp({ ...youreUp, name, queueName, address: `1 <Main> St & "Co"` }),
    renderQueueClosed({ name, queueName }),
  ];

  it.each(emails.map((e, i) => [i, e] as const))("escapes every interpolated value (%i)", (_, email) => {
    expect(email.html).not.toContain("<script>");
    expect(email.html).not.toContain("<b>pop up</b>");
    expect(email.html).not.toContain("<i>10:52</i>");
    expect(email.html).not.toContain("<Main>");
    expect(email.html).toContain("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; O&#39;Neil");
    expect(email.html).toContain("Tom &amp; Jo&#39;s &lt;b&gt;pop up&lt;/b&gt;");
    // Plain text is not HTML, so it keeps the raw characters.
    expect(email.text).toContain(name);
  });

  it("escapes the Ticket link in attributes", () => {
    const email = renderYoureIn({ ...youreIn, ticketUrl: `https://x.test/t/a"onclick="b` });
    expect(email.html).not.toContain(`"onclick="`);
    expect(email.html).toContain(`href="https://x.test/t/a&quot;onclick=&quot;b"`);
  });

  it("keeps subjects on one line", () => {
    expect(renderQueueClosed({ name: "Sam", queueName: "Margin\r\nBcc: x" }).subject).toBe(
      "Margin Bcc: x has closed",
    );
  });
});
