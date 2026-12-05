/**
 * The examples in penny_mirror_backend's docs/api.md (version 1), as the website API sends them.
 * The chart has a few more points than the document's one, so that the ignition falls between two.
 */
import type { MoverRow, MoversDatesResponse, MoversResponse, StockChartResponse, StockQuote, StockResponse } from "@/lib/api/v1";

export const MOVERS_DATES: MoversDatesResponse = { dates: ["2026-12-03", "2026-12-02", "2026-12-01", "2026-11-30", "2026-10-27"] };

export const MOVER_ROW: MoverRow = {
  rank: 1,
  symbol: "KRVX",
  name: "Kravix Therapeutics Inc",
  price: 2.47,
  previousClose: 1.57,
  changePct: 57.3,
  highPct: 257.9,
  volume: 48210000,
  turnover: 95300000,
  relativeVolume: 31.6,
  foundAt: "2026-12-03T09:31:05-05:00",
  ignition: { at: "2026-12-03T09:44:00-05:00", count: 3, kind: null },
  trend: [1.57, 1.9, 2.6, 2.47],
  stage: null,
  mark: null,
  float: null,
  news: null,
  newsScore: null,
};

export const MOVERS: MoversResponse = {
  tradeDate: "2026-12-03",
  asOf: "2026-12-03T20:00:00-05:00",
  boards: {
    pre: { session: "pre", total: 98, ignited: 37, rows: [] },
    regular: { session: "regular", total: 420, ignited: 260, rows: [MOVER_ROW] },
    post: { session: "post", total: 40, ignited: 18, rows: [] },
  },
};

export const QUOTE: StockQuote = {
  tradeDate: "2026-12-03",
  price: 2.47,
  previousClose: 1.57,
  change: 0.9,
  changePct: 57.3,
  open: 1.62,
  high: 5.62,
  low: 1.55,
  volume: 61200000,
  turnover: 152000000,
  relativeVolume: 26.5,
  preMarket: { high: 2.1, low: 1.5, volume: 5200000 },
  afterHours: { price: 2.71, changePct: 9.7, high: 2.9, low: 2.4, volume: 3100000 },
  asOf: "2026-12-03T20:00:00-05:00",
};

export const STOCK: StockResponse = {
  symbol: "KRVX",
  name: "Kravix Therapeutics Inc",
  type: "COMMON",
  exchange: "NASDAQ",
  listing: "NASDAQ CM",
  sector: "Health Care",
  industry: "Biotechnology: Pharmaceutical Preparations",
  country: "United States",
  listedOn: { date: "2021-03-04", precision: "day" },
  delistedOn: null,
  marketCap: 41200000,
  marketCapAsOf: "2026-12-03",
  sharesOutstanding: 16680000,
  avgVolume30d: 2310000,
  week52: { low: 0.82, high: 3.4, since: "2026-10-12" },
  float: null,
  shortInterestPct: null,
  institutionalPct: null,
  quote: QUOTE,
  ignition: { session: "pre", at: "2026-12-03T06:56:00-05:00", count: 3 },
  formerSymbols: ["XAAA"],
  corporateActions: [
    { date: "2026-11-20", kind: "reverseSplit", sharesBefore: 20, sharesAfter: 1, closeBefore: 0.12, openAfter: 2.31, after30dPct: null },
    { date: "2026-10-15", kind: "symbolChange", fromSymbol: "XAAA", toSymbol: "KRVX" },
    { date: "2026-10-15", kind: "rename", fromName: "Xaaa Inc", toName: "Kravix Therapeutics Inc" },
  ],
};

export const DAY_CHART: StockChartResponse = {
  range: "1d",
  intraday: true,
  previousClose: 1.57,
  points: [
    { time: "2026-12-03T04:00:00-05:00", price: 1.6, volume: 12000 },
    { time: "2026-12-03T06:55:00-05:00", price: 1.75, volume: 480000 },
    { time: "2026-12-03T07:00:00-05:00", price: 2.05, volume: 910000 },
  ],
  ignition: { at: "2026-12-03T06:56:00-05:00" },
};
