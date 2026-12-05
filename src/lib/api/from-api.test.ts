import { describe, expect, it } from "vitest";
import { TRADING_SESSIONS } from "@/lib/market/session";
import { DAY_CHART, MOVER_ROW, MOVERS, QUOTE, STOCK } from "@/test/api-v1-examples";
import { EMPTY_DAY_CHART, moversDayFromApi, stockDetailFromApi } from "./from-api";
import { mockStockSocial } from "./mock/stock";
import type { MoversResponse, StockResponse } from "./v1";

const social = mockStockSocial("KRVX", "zh", new Date("2026-12-04T15:00:00Z"));
const context = { generatedAt: 1, fallbackTradeDate: "2026-12-04", social };

describe("moversDayFromApi", () => {
  it("dates every board with the response's trading day and marks the data as the API's", () => {
    const day = moversDayFromApi(MOVERS, 1);
    expect(day).toMatchObject({ source: "api", generatedAt: 1, tradeDate: "2026-12-03", asOf: "2026-12-03T20:00:00-05:00" });
    for (const session of TRADING_SESSIONS) expect(day.boards[session]).toMatchObject({ session, tradeDate: "2026-12-03" });
    expect(day.boards.regular).toMatchObject({ total: 420, ignited: 260, rows: [MOVER_ROW] });
  });

  it("drops values the site does not know yet, and fills in a board that is missing", () => {
    const later = {
      ...MOVERS,
      boards: { regular: { ...MOVERS.boards.regular, rows: [{ ...MOVER_ROW, stage: "rocket", mark: "halted", ignition: { ...MOVER_ROW.ignition, kind: "earnings" } }] } },
    } as unknown as MoversResponse;
    const day = moversDayFromApi(later, 1);
    expect(day.boards.regular.rows[0]).toMatchObject({ stage: null, mark: null, ignition: { at: "2026-12-03T09:44:00-05:00", count: 3, kind: null } });
    expect(day.boards.pre).toEqual({ session: "pre", total: 0, ignited: 0, rows: [], tradeDate: "2026-12-03" });
  });
});

describe("stockDetailFromApi", () => {
  it("leads with the close, with the after-hours price beside it", () => {
    const detail = stockDetailFromApi(STOCK, DAY_CHART, context);
    expect(detail).toMatchObject({ source: "api", generatedAt: 1, tradeDate: "2026-12-03", formerSymbols: ["XAAA"], chart: DAY_CHART });
    expect(detail.profile).toMatchObject({ symbol: "KRVX", listing: "NASDAQ CM", float: null, week52: { since: "2026-10-12" } });
    expect(detail.profile).not.toHaveProperty("quote");
    expect(detail.quote).toEqual({ ...QUOTE, priceKind: "close", extended: { session: "post", price: 2.71, changePct: 9.7 } });
    expect(detail.ignition).toEqual({ session: "pre", at: "2026-12-03T06:56:00-05:00", count: 3, kind: null, stage: null });
    expect(detail.corporateActions).toEqual(STOCK.corporateActions);
    // What version 1 does not have stays out; the poll and the discussion come from elsewhere.
    for (const key of ["news", "earnings", "dilution", "peers"]) expect(detail).not.toHaveProperty(key);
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

  it("has no extended price on a day without after-hours trades", () => {
    const detail = stockDetailFromApi({ ...STOCK, quote: { ...QUOTE, afterHours: null } }, DAY_CHART, context);
    expect(detail.quote).toMatchObject({ priceKind: "close", extended: null });
  });
});
