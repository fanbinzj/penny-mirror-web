import { describe, expect, it } from "vitest";
import { addDays, isTradingDay, previousTradingDay, tradingDaysUntil } from "./calendar";
import { etInstant, latestTradeDate, sessionHours } from "./session";

describe("trading days", () => {
  it("skips weekends and holidays", () => {
    expect(isTradingDay("2026-12-04")).toBe(true); // Friday
    expect(isTradingDay("2026-12-05")).toBe(false); // Saturday
    expect(isTradingDay("2026-11-26")).toBe(false); // Thanksgiving
    expect(previousTradingDay("2026-11-30")).toBe("2026-11-27"); // Monday → Friday
    expect(previousTradingDay("2026-11-27")).toBe("2026-11-25"); // over Thanksgiving
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(tradingDaysUntil("2026-12-01", 3)).toEqual(["2026-11-27", "2026-11-30", "2026-12-01"]);
  });

  it("finds the latest board's trading date", () => {
    expect(latestTradeDate(new Date("2026-12-01T15:42:00Z"))).toBe("2026-12-01"); // Tuesday 10:42 ET
    expect(latestTradeDate(new Date("2026-12-01T08:30:00Z"))).toBe("2026-11-30"); // 03:30 ET, before pre-market
    expect(latestTradeDate(new Date("2026-12-05T15:00:00Z"))).toBe("2026-12-04"); // Saturday
    expect(latestTradeDate(new Date("2026-11-26T15:00:00Z"))).toBe("2026-11-25"); // Thanksgiving
  });

  it("converts New York wall-clock times to instants across DST", () => {
    expect(etInstant("2026-12-01", 9 * 60 + 30).toISOString()).toBe("2026-12-01T14:30:00.000Z"); // EST
    expect(etInstant("2026-07-01", 9 * 60 + 30).toISOString()).toBe("2026-07-01T13:30:00.000Z"); // EDT
    expect(etInstant("2026-11-30", 23 * 60).toISOString()).toBe("2026-12-01T04:00:00.000Z");
    // Before 05:00 the first guess reads on the day before in New York.
    expect(etInstant("2026-12-01", 4 * 60).toISOString()).toBe("2026-12-01T09:00:00.000Z");
    expect(etInstant("2026-07-01", 0).toISOString()).toBe("2026-07-01T04:00:00.000Z");
  });

  it("knows session hours, including early closes", () => {
    expect(sessionHours("regular", "2026-12-01")).toEqual({ open: 570, close: 960 });
    expect(sessionHours("post", "2026-11-27")).toEqual({ open: 780, close: 1020 });
  });
});
