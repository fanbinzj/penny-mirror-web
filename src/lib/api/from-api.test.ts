import { describe, expect, it } from "vitest";
import { TRADING_SESSIONS } from "@/lib/market/session";
import {
  DAY_CHART,
  EMPTY_DAY_CHART_RESPONSE,
  FIVE_DAY_CHART_ENDING_EARLY,
  MOVER_ROW,
  MOVERS,
  MOVERS_WITHOUT_MINUTE_BARS,
  NEWS,
  NEWS_DETAIL,
  QUOTE,
  STOCK,
  STOCK_BEFORE_THE_OPEN,
  STOCK_DURING_THE_DAY,
  STOCK_IN_THE_EVENING,
  STOCK_WITHOUT_MINUTE_BARS,
} from "@/test/api-v1-examples";
import { EMPTY_DAY_CHART, moversDayFromApi, newsDetailFromApi, stockDetailFromApi } from "./from-api";
import { mockStockSocial } from "./mock/stock";
import type { MoversResponse, StockNewsResponse, StockResponse } from "./v1";

const social = mockStockSocial("KRVX", "zh", new Date("2026-12-04T15:00:00Z"));
const context = { generatedAt: 1, fallbackTradeDate: "2026-12-04", social };

describe("moversDayFromApi", () => {
  it("shows a row's news in English on the English pages", () => {
    const row = { ...MOVER_ROW, news: "Kravix 二期数据达到主要终点", newsEn: "Kravix Phase 2 data meets primary endpoint", newsScore: 6 };
    const body: MoversResponse = { ...MOVERS, boards: { ...MOVERS.boards, regular: { ...MOVERS.boards.regular, rows: [row] } } };
    expect(moversDayFromApi(body, 1).boards.regular.rows[0].news).toBe("Kravix 二期数据达到主要终点");
    expect(moversDayFromApi(body, 1, "en").boards.regular.rows[0].news).toBe("Kravix Phase 2 data meets primary endpoint");
  });

  it("dates every board with the response's trading day and marks the data as the API's", () => {
    const day = moversDayFromApi(MOVERS, 1);
    expect(day).toMatchObject({ source: "api", generatedAt: 1, tradeDate: "2026-12-03", asOf: "2026-12-03T20:00:00-05:00" });
    for (const session of TRADING_SESSIONS) expect(day.boards[session]).toMatchObject({ session, tradeDate: "2026-12-03" });
    expect(day.boards.regular).toMatchObject({ total: 420, ignited: 260, rows: [MOVER_ROW] });
  });

  it("drops values the site does not know yet", () => {
    const later = {
      ...MOVERS,
      boards: {
        ...MOVERS.boards,
        regular: { ...MOVERS.boards.regular, rows: [{ ...MOVER_ROW, stage: "rocket", mark: "halted", ignition: { ...MOVER_ROW.ignition, kind: "earnings" } }] },
      },
    } as unknown as MoversResponse;
    const day = moversDayFromApi(later, 1);
    expect(day.boards.regular.rows[0]).toMatchObject({ stage: null, mark: null, ignition: { at: "2026-12-03T09:44:00-05:00", count: 3, kind: null } });
  });

  it("keeps what a day without minute bars lacks: prices, turnover, trend lines, and an empty board", () => {
    const day = moversDayFromApi(MOVERS_WITHOUT_MINUTE_BARS, 1);
    expect(day.boards.pre.rows[0]).toMatchObject({ symbol: "ZNTQ", price: null, changePct: null, highPct: null, turnover: null, trend: [] });
    expect(day.boards.regular.rows[0]).toMatchObject({ price: 2.47, turnover: null, trend: [] });
    expect(day.boards.post).toEqual({ session: "post", total: 0, ignited: 0, rows: [], tradeDate: "2026-12-04" });
  });
});

describe("stockDetailFromApi", () => {
  it("leads with the close, with the after-hours price beside it", () => {
    const detail = stockDetailFromApi(STOCK, DAY_CHART, context);
    expect(detail).toMatchObject({ source: "api", generatedAt: 1, tradeDate: "2026-12-03", formerSymbols: ["XAAA"], chart: DAY_CHART });
    expect(detail.profile).toMatchObject({ symbol: "KRVX", listing: "NASDAQ CM", float: null, week52: { since: "2026-10-12" } });
    expect(detail.profile).not.toHaveProperty("quote");
    expect(detail.quote).toEqual({ ...QUOTE, priceKind: "close", extended: { session: "post", price: 2.71, changePct: 9.7 } });
    expect(detail.ignition).toEqual({ session: "pre", at: "2026-12-03T06:56:00-05:00", count: 3, kind: "news", stage: "weakening" });
    expect(detail.corporateActions).toEqual(STOCK.corporateActions);
    // What version 1 does not have stays out; the poll and the discussion come from elsewhere.
    for (const key of ["news", "earnings", "dilution"]) expect(detail).not.toHaveProperty(key);
    expect(detail.peers?.map((peer) => peer.symbol)).toEqual(["PXRB", "NVLX", "QTMB"]);
    expect(detail.poll).toBe(social.poll);
    expect(detail.comments).toBe(social.comments);
  });

  it("copes with a stock that never made the boards", () => {
    const quiet = {
      ...STOCK,
      quote: null,
      ignition: null,
      corporateActions: [...STOCK.corporateActions, { date: "2026-09-01", kind: "spinOff" }],
    } as unknown as StockResponse;
    const detail = stockDetailFromApi(quiet, null, context);
    expect(detail).toMatchObject({ tradeDate: "2026-12-04", quote: null, ignition: null, chart: EMPTY_DAY_CHART });
    expect(detail.corporateActions).toEqual(STOCK.corporateActions);
  });

  it("copes with an unknown listing date, a day without minute bars and an empty 1-day chart", () => {
    const detail = stockDetailFromApi(STOCK_WITHOUT_MINUTE_BARS, EMPTY_DAY_CHART_RESPONSE, context);
    expect(detail.profile.listedOn).toEqual({ date: null, precision: "unknown" });
    expect(detail.quote).toMatchObject({ tradeDate: "2026-12-04", turnover: null, preMarket: { high: null, low: null, volume: null } });
    expect(detail.chart).toEqual(EMPTY_DAY_CHART_RESPONSE);
  });

  it("keeps an empty peer list, and leaves the peers out for an API from before them", () => {
    expect(stockDetailFromApi({ ...STOCK, peers: [] }, DAY_CHART, context).peers).toEqual([]);
    const older: Partial<StockResponse> = { ...STOCK };
    delete older.peers;
    expect(stockDetailFromApi(older as StockResponse, DAY_CHART, context)).not.toHaveProperty("peers");
  });

  it("drops an ignition kind or stage the site does not know yet", () => {
    const later = { ...STOCK, ignition: { ...STOCK.ignition!, kind: "halt", stage: "rocket" } } as unknown as StockResponse;
    expect(stockDetailFromApi(later, DAY_CHART, context).ignition).toMatchObject({ kind: null, stage: null });
  });

  it("carries the chart to open on when the 1-day chart is empty, and only then", () => {
    const detail = stockDetailFromApi(STOCK_WITHOUT_MINUTE_BARS, EMPTY_DAY_CHART_RESPONSE, { ...context, fallbackChart: FIVE_DAY_CHART_ENDING_EARLY });
    expect(detail.chart).toEqual(EMPTY_DAY_CHART_RESPONSE);
    expect(detail.fallbackChart).toEqual(FIVE_DAY_CHART_ENDING_EARLY);
    expect(stockDetailFromApi(STOCK, DAY_CHART, context)).not.toHaveProperty("fallbackChart");
  });

  it("has no extended price on a day without after-hours trades", () => {
    const detail = stockDetailFromApi({ ...STOCK, quote: { ...QUOTE, afterHours: null } }, DAY_CHART, context);
    expect(detail.quote).toMatchObject({ priceKind: "close", extended: null });
  });

  it("shows the day so far during the day: the pre-market price, the intraday price, then the close (§5.1)", () => {
    const quoteOf = (stock: StockResponse) => stockDetailFromApi(stock, DAY_CHART, context);
    const morning = quoteOf(STOCK_BEFORE_THE_OPEN);
    expect(morning.tradeDate).toBe("2026-12-04");
    expect(morning.quote).toEqual({ ...STOCK_BEFORE_THE_OPEN.quote, priceKind: "pre", extended: null });
    expect(quoteOf(STOCK_DURING_THE_DAY).quote).toMatchObject({ priceKind: "regular", price: 2.81, relativeVolume: null, extended: null });
    // From the minute bars too after the close, until the day's daily bar arrives; the after-hours price sits beside it.
    expect(quoteOf(STOCK_IN_THE_EVENING).quote).toMatchObject({ priceKind: "close", price: 2.3, extended: { session: "post", price: 2.36, changePct: 2.6 } });
    // Until then the ignition is the day before's.
    expect(quoteOf(STOCK_IN_THE_EVENING).ignition?.at).toBe("2026-12-03T06:56:00-05:00");
  });

  it("takes an API from before priceKind to give closes, and leaves a kind the site does not know unsaid", () => {
    const older = structuredClone(STOCK);
    delete (older.quote as Partial<typeof QUOTE>).priceKind;
    expect(stockDetailFromApi(older, DAY_CHART, context).quote).toMatchObject({ priceKind: "close", extended: { session: "post", price: 2.71 } });
    const later = { ...STOCK, quote: { ...QUOTE, priceKind: "auction" } } as unknown as StockResponse;
    expect(stockDetailFromApi(later, DAY_CHART, context).quote).toMatchObject({ priceKind: null, price: 2.47, extended: null });
  });
  it("lists the news with Chinese titles, or English ones on the English pages, and leaves it out when the API had none to give", () => {
    expect(stockDetailFromApi(STOCK, DAY_CHART, { ...context, news: NEWS }).news?.map((item) => [item.title, item.form, item.source])).toEqual([
      ["Kravix 公布 KRV-201 二期中期数据，达到主要终点", null, "Dow Jones"],
      ["8-K：经营业绩和财务状况；其他事项", "8-K", "SEC EDGAR"],
      ["S-1/A: Registration statement amendment", "S-1/A", "SEC EDGAR"],
    ]);
    expect(stockDetailFromApi(STOCK, DAY_CHART, { ...context, news: NEWS, locale: "en" }).news?.[0].title).toBe(
      "Kravix: KRV-201 Phase 2 interim data meets primary endpoint",
    );
    expect(stockDetailFromApi(STOCK, DAY_CHART, { ...context, news: { items: [] } }).news).toEqual([]);
    expect(stockDetailFromApi(STOCK, DAY_CHART, context).news).toBeUndefined();
  });

  it("keeps each news item's link and whether it has the start of its text, and gives neither for an API from before them", () => {
    expect(stockDetailFromApi(STOCK, DAY_CHART, { ...context, news: NEWS }).news?.map((item) => [item.url !== null, item.hasExcerpt])).toEqual([
      [false, false],
      [true, true],
      [true, false],
    ]);
    const older: StockNewsResponse = {
      items: NEWS.items.map((item) => {
        const copy: Partial<typeof item> = { ...item };
        delete copy.url;
        delete copy.hasExcerpt;
        return copy as typeof item;
      }),
    };
    expect(stockDetailFromApi(STOCK, DAY_CHART, { ...context, news: older }).news?.map((item) => [item.url, item.hasExcerpt])).toEqual([
      [null, false],
      [null, false],
      [null, false],
    ]);
  });
});

describe("newsDetailFromApi", () => {
  it("lists an 8-K's items with their Chinese names on the Chinese pages, and the English start of the text until it is translated", () => {
    expect(newsDetailFromApi(NEWS_DETAIL, "zh")).toEqual({
      id: "sec-0001193125-26-123456",
      filingItems: [
        { number: "1.01", title: "签订重大协议" },
        { number: "8.01", title: "其他事项" },
        { number: "9.01", title: "财务报表和附件" },
      ],
      excerpt: {
        paragraphs: ["On December 3, 2026, the Company entered into a securities purchase agreement with ..."],
        language: "en",
        truncated: false,
      },
    });
  });

  it("shows the translation on the Chinese pages once there is one, and the English on the English pages", () => {
    const translated = { ...NEWS_DETAIL, excerptZh: "2026年12月3日，公司与……签订了证券购买协议……" };
    expect(newsDetailFromApi(translated, "zh").excerpt).toEqual({ paragraphs: ["2026年12月3日，公司与……签订了证券购买协议……"], language: "zh", truncated: false });
    const english = newsDetailFromApi(translated, "en");
    expect(english.excerpt).toEqual({ paragraphs: [NEWS_DETAIL.excerpt], language: "en", truncated: false });
    expect(english.filingItems?.[0]).toEqual({ number: "1.01", title: "Entry into a Material Definitive Agreement" });
  });

  it("splits the translation into its paragraphs, however many line breaks are between them", () => {
    const translated = { ...NEWS_DETAIL, excerptZh: "导语一段。\n\n德克萨斯州奥斯汀，2026年12月7日——正文。\n结尾 \n\n\n " };
    expect(newsDetailFromApi(translated, "zh").excerpt?.paragraphs).toEqual(["导语一段。", "德克萨斯州奥斯汀，2026年12月7日——正文。", "结尾"]);
    // A translation that is nothing but space is no translation.
    expect(newsDetailFromApi({ ...NEWS_DETAIL, excerptZh: " \n\n " }, "zh").excerpt).toMatchObject({ language: "en", paragraphs: [NEWS_DETAIL.excerpt] });
  });

  it("takes a start of 1,990 characters or more as cut, its translation too (§5.4)", () => {
    const cut = (length: number) => newsDetailFromApi({ ...NEWS_DETAIL, excerpt: "x".repeat(length), excerptZh: "译文" }, "zh").excerpt?.truncated;
    expect([cut(2000), cut(1999), cut(1990), cut(1989), cut(40)]).toEqual([true, true, true, false, false]);
  });

  it("decodes the HTML entities a filing's text can still have", () => {
    const paragraphs = newsDetailFromApi({ ...NEWS_DETAIL, excerpt: "December 3, 2026 &ndash; the Company&rsquo;s plan" }, "en").excerpt?.paragraphs;
    expect(paragraphs).toEqual(["December 3, 2026 – the Company’s plan"]);
  });

  it("has nothing to add for an item without items or text", () => {
    const story = { ...NEWS_DETAIL, form: null, filingItems: null, excerpt: null, excerptZh: null };
    expect(newsDetailFromApi(story, "zh")).toEqual({ id: NEWS_DETAIL.id, filingItems: null, excerpt: null });
    expect(newsDetailFromApi({ ...story, filingItems: [], excerpt: "" }, "en")).toEqual({ id: NEWS_DETAIL.id, filingItems: null, excerpt: null });
  });
});
