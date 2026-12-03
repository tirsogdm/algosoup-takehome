import { describe, expect, it } from "vitest";
import { position } from "./position";

const line = (...ids: string[]) => ids.map((id) => ({ id }));

describe("position", () => {
  it("puts the front waiting Ticket 1st with nobody ahead", () => {
    expect(position(line("a", "b", "c"), "a")).toEqual({ place: 1, ahead: 0, behind: 2 });
  });

  it("counts the waiting Tickets ahead and behind", () => {
    expect(position(line("a", "b", "c", "d"), "c")).toEqual({ place: 3, ahead: 2, behind: 1 });
  });

  it("is null for a Ticket that isn't waiting", () => {
    expect(position(line("a", "b"), "z")).toBeNull();
  });
});
