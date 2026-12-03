import { describe, expect, it } from "vitest";
import { availability, type Hours } from "./availability";

// Thursday 3 December 2026; London is on GMT, so UTC == London wall clock.
const at = (hhmm: string, date = "2026-12-03") => new Date(`${date}T${hhmm}:00Z`);
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const hours = (over: Partial<Hours> = {}): Hours => ({
  state: "active",
  openDays: EVERY_DAY,
  opensAt: "10:00:00",
  closesAt: "15:00:00",
  lastDay: null,
  ...over,
});

describe("availability", () => {
  it("is open inside today's time range, until closing", () => {
    expect(availability(hours(), at("12:00"))).toEqual({ kind: "open", closesAt: "15:00" });
  });

  it("opens later today before the time range starts", () => {
    expect(availability(hours(), at("08:00"))).toEqual({ kind: "opens", at: "10:00", day: "today" });
  });

  it("opens tomorrow once today's range is over", () => {
    expect(availability(hours(), at("15:00"))).toEqual({ kind: "opens", at: "10:00", day: "tomorrow" });
  });

  it("names the weekday when the next open day is further off", () => {
    // Thursday; open only Mondays (0) and Saturdays (5).
    expect(availability(hours({ openDays: [0, 5] }), at("12:00"))).toEqual({ kind: "opens", at: "10:00", day: "Saturday" });
  });

  it("is Paused whenever the Host paused it, even in hours", () => {
    expect(availability(hours({ state: "paused" }), at("12:00"))).toEqual({ kind: "paused" });
  });

  it("is Finished when Closed", () => {
    expect(availability(hours({ state: "closed" }), at("12:00"))).toEqual({ kind: "finished" });
  });

  it("is open on its Last day and Finished the day after", () => {
    expect(availability(hours({ lastDay: "2026-12-03" }), at("12:00")).kind).toBe("open");
    expect(availability(hours({ lastDay: "2026-12-02" }), at("12:00"))).toEqual({ kind: "finished" });
  });

  it("is Finished after closing on its Last day, with no opening left", () => {
    expect(availability(hours({ lastDay: "2026-12-03" }), at("16:00"))).toEqual({ kind: "finished" });
  });
});
