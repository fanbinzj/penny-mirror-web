import { describe, expect, it } from "vitest";
import { etWallClock } from "@/lib/market/session";
import { STOCK_RANGES, type StockChart } from "../types";
import { featuredTickers, mockNewsDetail, mockStockChart, mockStockComments, mockStockDetail, mockStockSocial } from "./stock";

const TUESDAY_MORNING = new Date("2026-12-01T15:42:00Z"); // 10:42 ET, data as of 10:27
const minuteOfDay = (iso: string) => etWallClock(new Date(iso)).minutes;
const intradayPoints = (chart: StockChart) => (chart.intraday ? chart.points : []);
const dailyPoints = (chart: StockChart) => (chart.intraday ? [] : chart.points);

describe("mockStockDetail", () => {
  it("agrees with the stock's row on the regular board", () => {
    const krvx = mockStockDetail("krvx", "zh", TUESDAY_MORNING)!;
    expect(krvx.profile).toMatchObject({ symbol: "KRVX", name: "Kravix Therapeutics", float: 6_200_000 });
    expect(krvx.quote).toMatchObject({
      tradeDate: "2026-12-01",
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
      afterHours: null,
      asOf: "2026-12-01T10:27:00-05:00",
      extended: { session: "pre", price: 1.92, changePct: 22.3 },
    });
    expect(krvx.quote!.preMarket).toMatchObject({ volume: expect.any(Number) });
    expect(krvx.ignition).toEqual({ session: "pre", at: "2026-12-01T06:56:00-05:00", count: 3, kind: "news", stage: "weakening" });
    expect(krvx.profile.week52!.high).toBeGreaterThanOrEqual(5.62);
  });

  it("draws today's chart up to the delayed clock, ending at the latest price", () => {
    const { chart } = mockStockDetail("KRVX", "zh", TUESDAY_MORNING)!;
    const points = intradayPoints(chart);
    const last = points.at(-1)!;
    expect(chart).toMatchObject({ range: "1d", intraday: true, previousClose: 1.57 });
    expect(points[0].time).toBe("2026-12-01T04:00:00-05:00");
    expect(minuteOfDay(last.time)).toBe(10 * 60 + 25);
    expect(last.price).toBe(2.47);
    expect(chart.ignition).toEqual({ at: "2026-12-01T06:56:00-05:00" });
    expect(Math.max(...points.map((p) => p.price))).toBe(5.62);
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
    const news = mockStockDetail("KRVX", "zh", TUESDAY_MORNING)!.news!;
    expect(news[0]).toMatchObject({ form: null, title: "Kravix：KRV-201 二期临床中期数据达到主要终点" });
    expect(news[1]).toMatchObject({ form: "8-K", source: "SEC EDGAR" });
    expect(news.map((item) => item.publishedAt)).toEqual([...news.map((item) => item.publishedAt)].sort().reverse());
  });

  it("makes up a consistent page for any other ticker, and nothing for non-tickers", () => {
    const a = mockStockDetail("QBTX", "en", TUESDAY_MORNING)!;
    expect(a).toEqual(mockStockDetail("QBTX", "en", TUESDAY_MORNING));
    expect(a.peers).toHaveLength(3);
    expect(a.chart.points.at(-1)!.price).toBe(a.quote!.price);
    expect(mockStockDetail("not a ticker", "en", TUESDAY_MORNING)).toBeNull();
  });

  it("leads a board stock's news with the headline that put it on the board", () => {
    const zntq = mockStockDetail("ZNTQ", "zh", TUESDAY_MORNING)!;
    expect(zntq.news![0].title).toBe("Zentiq 宣布与国防承包商签署无人机芯片合作备忘录");
  });
});

describe("mockStockChart", () => {
  it("covers each range", () => {
    const lengths = Object.fromEntries(STOCK_RANGES.map((range) => [range, mockStockChart("KRVX", range, "zh", TUESDAY_MORNING).points.length]));
    expect(lengths).toMatchObject({ "1m": 21, "6m": 126, "1y": 252, all: 260 });
    expect(lengths["5d"]).toBeGreaterThan(100);
    const year = dailyPoints(mockStockChart("KRVX", "1y", "zh", TUESDAY_MORNING));
    // Today's daily bar is the regular session so far: it reaches the high the board reports.
    expect(year.at(-1)).toMatchObject({ date: "2026-12-01", price: 2.47, close: 2.47, high: 5.62 });
    expect(year.map((p) => p.date)).toEqual([...year.map((p) => p.date)].sort());
  });

  it("gives every point a bar whose high is on top and low at the bottom, closing at its price", () => {
    for (const symbol of ["KRVX", "QBTX", "ZNTQ"]) {
      for (const range of STOCK_RANGES) {
        const points = mockStockChart(symbol, range, "zh", TUESDAY_MORNING).points;
        const wrong = points.filter((p) => p.close !== p.price || p.high < Math.max(p.open, p.close) || p.low > Math.min(p.open, p.close) || p.low <= 0);
        expect(wrong, `${symbol} ${range}`).toEqual([]);
      }
    }
    // The day's wicks stay within the session highs the boards report.
    const day = intradayPoints(mockStockChart("KRVX", "1d", "zh", TUESDAY_MORNING));
    expect(Math.max(...day.map((p) => p.high))).toBe(5.62);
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

describe("mockStockSocial", () => {
  it("is the stock page's poll and first page of discussion", () => {
    const { poll, comments } = mockStockDetail("KRVX", "zh", TUESDAY_MORNING)!;
    expect(mockStockSocial("KRVX", "zh", TUESDAY_MORNING)).toEqual({ poll, comments });
  });
});

describe("mockNewsDetail", () => {
  it("gives what the news list promises: the start of the text where it says so, and an 8-K's items", () => {
    for (const symbol of ["KRVX", "QBTX", "ZNTQ", "MLTX"]) {
      for (const item of mockStockDetail(symbol, "zh", TUESDAY_MORNING)?.news ?? []) {
        const detail = mockNewsDetail(item.id, TUESDAY_MORNING);
        expect(detail, item.id).toMatchObject({ id: item.id, title: item.title, form: item.form, url: item.url });
        expect(detail?.excerpt !== null, item.id).toBe(item.hasExcerpt);
        if (item.form === "8-K") expect(detail?.filingItems?.length, item.id).toBeGreaterThan(0);
        else expect(detail?.filingItems, item.id).toBeNull();
        // The text arrives the way the database keeps it: at most 2,000 characters.
        expect(detail?.excerpt?.length ?? 0).toBeLessThanOrEqual(2000);
      }
    }
  });

  it("has KRVX's AI deal translated, and its offering cut off and not translated yet", () => {
    const deal = mockNewsDetail("KRVX-n0", TUESDAY_MORNING);
    expect(deal?.excerptZh).toMatch(/^附件 99\.1 Kravix Therapeutics/);
    // The translation comes in paragraphs, as the API's does.
    expect(deal?.excerptZh?.split("\n\n")).toHaveLength(3);
    const offering = mockNewsDetail("KRVX-n3", TUESDAY_MORNING);
    expect(offering).toMatchObject({ form: "424B5", filingItems: null, excerptZh: null });
    expect(offering?.excerpt?.length).toBeGreaterThanOrEqual(1999);
    expect(offering?.excerpt).toContain('under the symbol "KRVX"');
    expect(mockNewsDetail("KRVX-n9", TUESDAY_MORNING)).toBeNull();
    expect(mockNewsDetail("dj-1ff6d02e", TUESDAY_MORNING)).toBeNull();
  });
});
