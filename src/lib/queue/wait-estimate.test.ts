import { describe, expect, it } from "vitest";
import { estimateWait } from "./wait-estimate";

// 2026-12-03 is a Thursday; London is on GMT in December, so UTC == London wall clock.
const at = (hhmm: string, date = "2026-12-03") => new Date(`${date}T${hhmm}:00Z`);

describe("estimateWait", () => {
  it("uses the Host's Time per ticket when the Queue has no calls today", () => {
    const wait = estimateWait({ slotsAhead: 3, minutesPerTicket: 5, callTimes: [], now: at("10:00") });
    expect(wait).toEqual({ minutes: 15, basis: "time_per_ticket" });
  });

  it("uses the average gap between the last 5 calls once there are 3 or more calls today", () => {
    // Last five calls: 09:04, 09:10, 09:16, 09:20, 09:30, so 26 minutes over 4 gaps = 6.5 min a Ticket.
    const callTimes = ["09:30", "09:00", "09:16", "09:04", "09:20", "09:10"].map((t) => at(t));
    const wait = estimateWait({ slotsAhead: 4, minutesPerTicket: 2, callTimes, now: at("09:35") });
    expect(wait).toEqual({ minutes: 26, basis: "history" });
  });

  it("averages over every gap when there are only 3 calls today", () => {
    // 10:00, 10:03, 10:10: 10 minutes over 2 gaps = 5 min a Ticket.
    const callTimes = [at("10:00"), at("10:03"), at("10:10")];
    const wait = estimateWait({ slotsAhead: 2, minutesPerTicket: 1, callTimes, now: at("10:12") });
    expect(wait).toEqual({ minutes: 10, basis: "history" });
  });

  it("keeps the Host's Time per ticket with only 2 calls today", () => {
    const callTimes = [at("10:00"), at("10:30")];
    const wait = estimateWait({ slotsAhead: 2, minutesPerTicket: 4, callTimes, now: at("10:40") });
    expect(wait).toEqual({ minutes: 8, basis: "time_per_ticket" });
  });

  it("ignores calls from before today in London", () => {
    const yesterday = ["15:00", "15:05", "15:10", "15:15"].map((t) => at(t, "2026-12-02"));
    const wait = estimateWait({ slotsAhead: 3, minutesPerTicket: 5, callTimes: [...yesterday, at("09:00")], now: at("09:30") });
    expect(wait).toEqual({ minutes: 15, basis: "time_per_ticket" });
  });

  it("counts today by the London calendar during British Summer Time", () => {
    // 23:30 UTC on 1 July is 00:30 on 2 July in London, so these three calls are all on 2 July.
    const callTimes = ["2026-07-01T23:30:00Z", "2026-07-01T23:40:00Z", "2026-07-01T23:50:00Z"].map((s) => new Date(s));
    const wait = estimateWait({ slotsAhead: 1, minutesPerTicket: 30, callTimes, now: new Date("2026-07-02T00:00:00Z") });
    expect(wait).toEqual({ minutes: 10, basis: "history" });
  });

  it("rounds to whole minutes", () => {
    // 09:00, 09:01, 09:03: 3 minutes over 2 gaps = 1.5 min a Ticket; 3 ahead = 4.5, shown as 5.
    const callTimes = [at("09:00"), at("09:01"), at("09:03")];
    const wait = estimateWait({ slotsAhead: 3, minutesPerTicket: 9, callTimes, now: at("09:05") });
    expect(wait).toEqual({ minutes: 5, basis: "history" });
  });

  it("is zero with nobody ahead", () => {
    const wait = estimateWait({ slotsAhead: 0, minutesPerTicket: 5, callTimes: [], now: at("10:00") });
    expect(wait.minutes).toBe(0);
  });
});

