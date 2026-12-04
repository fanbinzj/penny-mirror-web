import { describe, expect, it } from "vitest";
import { STOCK_RANGES } from "../types";
import { featuredTickers, mockStockChart, mockStockComments, mockStockDetail } from "./stock";

const TUESDAY_MORNING = new Date("2026-12-01T15:42:00Z"); // 10:42 ET, data as of 10:27
const minuteOfDay = (seconds: number) => (seconds / 60) % 1440;

describe("mockStockDetail", () => {
  it("agrees with the stock's row on the regular board", () => {
    const krvx = mockStockDetail("krvx", "zh", TUESDAY_MORNING)!;
    expect(krvx.profile).toMatchObject({ symbol: "KRVX", name: "Kravix Therapeutics", float: 6_200_000 });
    expect(krvx.quote).toMatchObject({
      price: 2.47,
      priceKind: "regular",
      change: 0.9,
      changePct: 57.3,
      previousClose: 1.57,
      open: 1.92,
      high: 5.62,
      volume: 34_100_000,
      turnover: 84_100_000,
      relativeVolume: 38.2,
      turnoverRatePct: 550,
      extended: { session: "pre", price: 1.92, changePct: 22.3 },
    });
    expect(krvx.ignition).toEqual({ kind: "news", time: "06:56", stage: "weakening" });
    expect(krvx.profile.week52.high).toBeGreaterThanOrEqual(5.62);
  });

  it("draws today's chart up to the delayed clock, ending at the latest price", () => {
    const { chart } = mockStockDetail("KRVX", "zh", TUESDAY_MORNING)!;
    const last = chart.points.at(-1)!;
    expect(minuteOfDay(chart.points[0].time)).toBe(4 * 60);
    expect(minuteOfDay(last.time)).toBe(10 * 60 + 25);
    expect(last.price).toBe(2.47);
    expect(chart.ignition).toEqual({ time: chart.points.find((p) => minuteOfDay(p.time) === 6 * 60 + 55)!.time, clock: "06:56" });
    expect(Math.max(...chart.points.map((p) => p.price))).toBe(5.62);
  });

  it("shows the after-hours price once the session is over", () => {
    const evening = mockStockDetail("KRVX", "en", new Date("2026-12-02T00:30:00Z"))!; // 19:30 ET
    expect(evening.quote).toMatchObject({ price: 2.47, priceKind: "close", extended: { session: "post", price: 2.71, changePct: 9.7 } });
  });

  it("leads with the pre-market price before the open", () => {
    const early = mockStockDetail("KRVX", "zh", new Date("2026-12-01T12:30:00Z"))!; // 07:30 ET
    expect(early.quote).toMatchObject({ price: 1.92, priceKind: "pre", changePct: 22.3, extended: null });
  });

  it("lists news newest first, with the design's filings", () => {
    const { news } = mockStockDetail("KRVX", "zh", TUESDAY_MORNING)!;
    expect(news[0]).toMatchObject({ form: null, title: "Kravix：KRV-201 二期临床中期数据达到主要终点" });
    expect(news[1]).toMatchObject({ form: "8-K", source: "SEC EDGAR" });
    expect(news.map((item) => item.publishedAt)).toEqual([...news.map((item) => item.publishedAt)].sort().reverse());
  });

  it("makes up a consistent page for any other ticker, and nothing for non-tickers", () => {
    const a = mockStockDetail("QBTX", "en", TUESDAY_MORNING)!;
    expect(a).toEqual(mockStockDetail("QBTX", "en", TUESDAY_MORNING));
    expect(a.peers).toHaveLength(3);
    expect(a.chart.points.at(-1)!.price).toBe(a.quote.price);
    expect(mockStockDetail("not a ticker", "en", TUESDAY_MORNING)).toBeNull();
  });

  it("leads a board stock's news with the headline that put it on the board", () => {
    const zntq = mockStockDetail("ZNTQ", "zh", TUESDAY_MORNING)!;
    expect(zntq.news[0].title).toBe("Zentiq 宣布与国防承包商签署无人机芯片合作备忘录");
  });
});

describe("mockStockChart", () => {
  it("covers each range", () => {
    const lengths = Object.fromEntries(STOCK_RANGES.map((range) => [range, mockStockChart("KRVX", range, "zh", TUESDAY_MORNING).points.length]));
    expect(lengths).toMatchObject({ "1m": 21, "6m": 126, "1y": 252, all: 260 });
    expect(lengths["5d"]).toBeGreaterThan(100);
    const year = mockStockChart("KRVX", "1y", "zh", TUESDAY_MORNING).points;
    expect(year.at(-1)!.price).toBe(2.47);
    expect(year.map((p) => p.time)).toEqual([...year.map((p) => p.time)].sort((x, y) => x - y));
  });
});

describe("mockStockComments", () => {
  it("pages through every comment, newest or most liked first", () => {
    const first = mockStockComments("KRVX", "zh", "latest", null, TUESDAY_MORNING);
    expect(first.total).toBe(326);
    expect(first.comments).toHaveLength(4);
    expect(first.comments[0].text).toBe("点火后回踩没破 2.40，量还在，等 VWAP 上方再看。");
    const second = mockStockComments("KRVX", "zh", "latest", first.nextCursor, TUESDAY_MORNING);
    expect(second.comments[0].postedAt < first.comments[3].postedAt).toBe(true);
    const top = mockStockComments("KRVX", "zh", "top", null, TUESDAY_MORNING).comments.map((c) => c.likes);
    expect(top).toEqual([...top].sort((a, b) => b - a));
    const last = mockStockComments("KRVX", "zh", "latest", "324", TUESDAY_MORNING);
    expect(last.comments).toHaveLength(2);
    expect(last.nextCursor).toBeNull();
  });
});

describe("featuredTickers", () => {
  it("lists every ticker in the boards' top ten once", () => {
    const tickers = featuredTickers(TUESDAY_MORNING);
    expect(tickers).toContain("KRVX");
    expect(tickers).toContain("LUMQ");
    expect(new Set(tickers).size).toBe(tickers.length);
  });
});
