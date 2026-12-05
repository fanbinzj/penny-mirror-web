import { describe, expect, it } from "vitest";
import { TRADING_SESSIONS } from "@/lib/market/session";
import { findOnLatestBoards, mockMoversDates, mockMoversDay, mockMoversSnapshot, type SampleRow } from "./movers";

const TUESDAY_MORNING = new Date("2026-12-01T15:42:00Z"); // 10:42 ET

describe("mockMoversDay", () => {
  it("fills every board to its total, with the stated number ignited, in rank order", () => {
    const day = mockMoversDay("zh", TUESDAY_MORNING)!;
    expect(day.tradeDate).toBe("2026-12-01");
    for (const session of TRADING_SESSIONS) {
      const board = day.boards[session];
      // The sample has every number the API may leave out.
      const rows = board.rows as SampleRow[];
      expect(rows).toHaveLength(board.total);
      expect(rows.filter((row) => row.ignition)).toHaveLength(board.ignited);
      expect(rows.map((row) => row.rank)).toEqual(rows.map((_, i) => i + 1));
      const changes = rows.map((row) => row.changePct);
      expect([...changes].sort((a, b) => b - a)).toEqual(changes);
      expect(new Set(rows.map((row) => row.symbol)).size).toBe(board.total);
      for (const row of rows) {
        expect(row.highPct).toBeGreaterThanOrEqual(row.changePct);
        expect(row.trend.at(-1)).toBeCloseTo(row.price, 1);
      }
    }
    expect(day.boards.regular.total).toBe(79);
  });

  it("keeps the design's top ten, with the 异动榜 board's trading detail", () => {
    const krvx = mockMoversDay("zh", TUESDAY_MORNING)!.boards.regular.rows[0];
    expect(krvx).toMatchObject({ symbol: "KRVX", name: "Kravix Therapeutics", price: 2.47, changePct: 57.3 });
    expect(krvx).toMatchObject({ relativeVolume: 38.2, volume: 34_100_000, turnover: 84_100_000, float: 6_200_000 });
  });

  it("shows the previous trading day for sessions that have not opened", () => {
    const day = mockMoversDay("zh", TUESDAY_MORNING)!;
    expect(day.boards.pre.tradeDate).toBe("2026-12-01");
    expect(day.boards.regular.tradeDate).toBe("2026-12-01");
    expect(day.boards.post.tradeDate).toBe("2026-11-30");
    // Asking for that day shows the same after-hours board.
    const monday = mockMoversDay("zh", TUESDAY_MORNING, "2026-11-30")!;
    expect(monday.boards.post.rows[0].symbol).toBe(day.boards.post.rows[0].symbol);
    expect(monday.boards.regular.rows[0].symbol).not.toBe("KRVX");
  });

  it("generates the same earlier day every time, and refuses dates that are not available", () => {
    const a = mockMoversDay("en", TUESDAY_MORNING, "2026-11-20")!;
    const b = mockMoversDay("en", TUESDAY_MORNING, "2026-11-20")!;
    expect(a).toEqual(b);
    expect(a.asOf).toBe("2026-11-20T20:00:00-05:00");
    expect(mockMoversDay("en", TUESDAY_MORNING, "2026-11-26")).toBeNull(); // Thanksgiving
    expect(mockMoversDay("en", TUESDAY_MORNING, "2026-12-02")).toBeNull(); // tomorrow
    expect(mockMoversDay("en", TUESDAY_MORNING, "2024-12-02")).toBeNull(); // too long ago
    expect(mockMoversDay("en", TUESDAY_MORNING, "not-a-date")).toBeNull();
  });
});

describe("mockMoversSnapshot", () => {
  it("is the top ten of each board", () => {
    const snapshot = mockMoversSnapshot("zh", TUESDAY_MORNING);
    const day = mockMoversDay("zh", TUESDAY_MORNING)!;
    expect(snapshot).toMatchObject({ source: "sample", tradeDate: "2026-12-01", asOf: day.asOf });
    expect(snapshot.boards.regular.rows).toEqual(day.boards.regular.rows.slice(0, 10));
    expect(snapshot.boards.regular.total).toBe(79);
  });
});

describe("findOnLatestBoards", () => {
  it("finds a ticker on each board it is on", () => {
    expect(Object.keys(findOnLatestBoards("KRVX", "zh", TUESDAY_MORNING)).sort()).toEqual(["post", "pre", "regular"]);
    expect(findOnLatestBoards("ZZZZ", "zh", TUESDAY_MORNING)).toEqual({});
  });
});

describe("mockMoversDates", () => {
  it("lists the trading days of the past year, newest first", () => {
    const dates = mockMoversDates(TUESDAY_MORNING);
    expect(dates.slice(0, 3)).toEqual(["2026-12-01", "2026-11-30", "2026-11-27"]);
    expect(dates).toContain("2026-11-20");
    expect(dates).not.toContain("2026-11-26"); // Thanksgiving
    expect(dates).toEqual([...dates].sort().reverse());
    for (const date of dates) expect(mockMoversDay("zh", TUESDAY_MORNING, date)).not.toBeNull();
  });
});
