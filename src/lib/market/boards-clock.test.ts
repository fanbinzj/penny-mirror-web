import { describe, expect, it } from "vitest";
import { boardsPhase, formatAsOf } from "./boards-clock";

const TUESDAY_MORNING = new Date("2026-12-01T15:42:00Z"); // 10:42 ET
const TUESDAY_NIGHT = new Date("2026-12-02T02:00:00Z"); // 21:00 ET

const api = (tradeDate: string) => ({ source: "api" as const, tradeDate });

describe("boardsPhase", () => {
  it("follows the market for today's boards", () => {
    expect(boardsPhase(api("2026-12-01"), TUESDAY_MORNING)).toEqual({ phase: "regular", stale: false });
    expect(boardsPhase(api("2026-12-01"), TUESDAY_NIGHT)).toEqual({ phase: "closed", stale: false });
  });

  it("shows an earlier day's boards from the API as final, and says when that is while the market is open", () => {
    expect(boardsPhase(api("2026-11-30"), TUESDAY_MORNING)).toEqual({ phase: "closed", stale: true });
    expect(boardsPhase(api("2026-11-27"), new Date("2026-11-29T17:00:00Z"))).toEqual({ phase: "closed", stale: false }); // Sunday
  });

  it("lets the sample, which plays a live feed, follow the clock", () => {
    expect(boardsPhase({ source: "sample", tradeDate: "2026-11-30" }, TUESDAY_MORNING)).toEqual({ phase: "regular", stale: false });
  });

  it("lets the development override win", () => {
    expect(boardsPhase(api("2026-11-30"), TUESDAY_MORNING, "post")).toEqual({ phase: "post", stale: false });
  });
});

describe("formatAsOf", () => {
  it("gives the time, and the date too when it is not today in New York", () => {
    expect(formatAsOf("2026-12-01T10:27:00-05:00", TUESDAY_MORNING)).toBe("10:27");
    expect(formatAsOf("2026-11-30T20:00:00-05:00", TUESDAY_MORNING)).toBe("11/30 20:00");
    // Late on Tuesday in New York is already Wednesday in UTC.
    expect(formatAsOf("2026-12-01T20:00:00-05:00", TUESDAY_NIGHT)).toBe("20:00");
  });
});
