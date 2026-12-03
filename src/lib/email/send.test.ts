import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Never reach the real Resend API from tests.
const resendSend = vi.fn();
vi.mock("resend", () => ({
  Resend: class {
    emails = { send: resendSend };
  },
}));

import { DEFAULT_FROM, sendQueueClosed, sendYoureIn, sendYoureUp, type EmailClient } from "./send";

const youreIn = {
  to: "sam@example.com",
  name: "Sam",
  queueName: "Margin Books signing",
  place: 5,
  waitMinutes: 14,
  readyAround: "10:52",
  ticketUrl: "https://nextup.me.uk/t/abc",
};

function fakeClient(result: Awaited<ReturnType<EmailClient["send"]>>) {
  const send = vi.fn<EmailClient["send"]>().mockResolvedValue(result);
  return { client: { send }, send };
}

beforeEach(() => {
  resendSend.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("sending", () => {
  it("sends the rendered email from EMAIL_FROM and returns the id", async () => {
    vi.stubEnv("EMAIL_FROM", "nextup <queue@test.example>");
    const { client, send } = fakeClient({ data: { id: "em_1" }, error: null });

    await expect(sendYoureIn(youreIn, { client })).resolves.toEqual({ sent: true, id: "em_1" });

    const payload = send.mock.calls[0][0];
    expect(payload.from).toBe("nextup <queue@test.example>");
    expect(payload.to).toBe("sam@example.com");
    expect(payload.subject).toBe("You're in the queue for Margin Books signing");
    expect(payload.html).toContain("https://nextup.me.uk/t/abc");
    expect(payload.text).toContain("You're 5th in line.");
  });

  it("falls back to the default from address", async () => {
    vi.stubEnv("EMAIL_FROM", "");
    const { client, send } = fakeClient({ data: { id: "em_2" }, error: null });
    await sendQueueClosed({ to: "sam@example.com", name: "Sam", queueName: "Q" }, { client });
    expect(send.mock.calls[0][0].from).toBe(DEFAULT_FROM);
  });

  it("returns the Resend error instead of throwing", async () => {
    const { client } = fakeClient({ data: null, error: { message: "Invalid to" } });
    const result = await sendYoureUp(
      {
        to: "sam@example.com",
        name: "Sam",
        queueName: "Q",
        arriveMinutes: 5,
        address: "48 Redchurch St, E2",
        ticketUrl: "https://nextup.me.uk/t/abc",
      },
      { client },
    );
    expect(result).toEqual({ sent: false, reason: "Invalid to" });
    expect(console.error).toHaveBeenCalledOnce();
  });

  it("catches a thrown error", async () => {
    const client: EmailClient = { send: () => Promise.reject(new Error("network down")) };
    await expect(sendYoureIn(youreIn, { client })).resolves.toEqual({ sent: false, reason: "network down" });
    expect(console.error).toHaveBeenCalledOnce();
  });

  it("catches a render error", async () => {
    const { client, send } = fakeClient({ data: { id: "x" }, error: null });
    const result = await sendYoureIn({ ...youreIn, readyAround: new Date("nope") }, { client });
    expect(result.sent).toBe(false);
    expect(send).not.toHaveBeenCalled();
  });

  it("skips an empty recipient", async () => {
    const { client, send } = fakeClient({ data: { id: "x" }, error: null });
    await expect(sendYoureIn({ ...youreIn, to: " " }, { client })).resolves.toEqual({
      sent: false,
      reason: "No recipient",
    });
    expect(send).not.toHaveBeenCalled();
  });

  it("uses a Resend client built from RESEND_API_KEY by default", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_fake");
    resendSend.mockResolvedValue({ data: { id: "em_3" }, error: null, headers: null });
    await expect(sendYoureIn(youreIn)).resolves.toEqual({ sent: true, id: "em_3" });
    expect(resendSend).toHaveBeenCalledOnce();
  });

  it("skips and warns once when RESEND_API_KEY is missing", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const first = await sendYoureIn(youreIn);
    const second = await sendQueueClosed({ to: "sam@example.com", name: "Sam", queueName: "Q" });
    expect(first).toEqual({ sent: false, reason: "RESEND_API_KEY is not set" });
    expect(second.sent).toBe(false);
    expect(console.warn).toHaveBeenCalledOnce();
    expect(resendSend).not.toHaveBeenCalled();
  });
});
