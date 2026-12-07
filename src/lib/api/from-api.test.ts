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
  QUOTE,
  STOCK,
  STOCK_WITHOUT_MINUTE_BARS,
} from "@/test/api-v1-examples";
import { EMPTY_DAY_CHART, moversDayFromApi, stockDetailFromApi } from "./from-api";
import { mockStockSocial } from "./mock/stock";
import type { MoversResponse, StockResponse } from "./v1";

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
});
