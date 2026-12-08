/**
 * The examples in penny_mirror_backend's docs/api.md (version 1), as the website API sends them.
 * The chart has a few more points than the document's one, so that the ignition falls between two;
 * every point carries its bar's four prices (§5.2), `price` being the close.
 */
import type {
  MoverRow,
  MoversDatesResponse,
  MoversResponse,
  NewsDetailResponse,
  StockChartResponse,
  StockNewsResponse,
  StockQuote,
  StockResponse,
} from "@/lib/api/v1";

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
  newsEn: null,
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
  priceKind: "close",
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
  ignition: { session: "pre", at: "2026-12-03T06:56:00-05:00", count: 3, kind: "news", stage: "weakening" },
  formerSymbols: ["XAAA"],
  corporateActions: [
    { date: "2026-11-20", kind: "reverseSplit", sharesBefore: 20, sharesAfter: 1, closeBefore: 0.12, openAfter: 2.31, after30dPct: null },
    { date: "2026-10-15", kind: "symbolChange", fromSymbol: "XAAA", toSymbol: "KRVX" },
    { date: "2026-10-15", kind: "rename", fromName: "Xaaa Inc", toName: "Kravix Therapeutics Inc" },
  ],
  // §5.1's example, and a peer whose change cannot be worked out yet, which comes last.
  peers: [
    { symbol: "PXRB", name: "Pyxor Bio Inc", price: 1.12, changePct: 34.5 },
    { symbol: "NVLX", name: "Novalix Inc", price: 0.48, changePct: 21.0 },
    { symbol: "QTMB", name: "Quantum Biologics Corp", price: null, changePct: null },
  ],
};

export const DAY_CHART: StockChartResponse = {
  range: "1d",
  intraday: true,
  previousClose: 1.57,
  points: [
    { time: "2026-12-03T04:00:00-05:00", open: 1.58, high: 1.62, low: 1.57, close: 1.6, price: 1.6, volume: 12000 },
    { time: "2026-12-03T06:55:00-05:00", open: 1.6, high: 1.78, low: 1.59, close: 1.75, price: 1.75, volume: 480000 },
    { time: "2026-12-03T07:00:00-05:00", open: 1.75, high: 2.1, low: 1.74, close: 2.05, price: 2.05, volume: 910000 },
  ],
  ignition: { at: "2026-12-03T06:56:00-05:00" },
};

/**
 * A day whose minute bars are not in the database yet (docs/api.md §7), as 12-04 is: the pre-market
 * board has no prices, nothing has turnover or a trend line, and nobody made the after-hours board.
 */
export const MOVERS_WITHOUT_MINUTE_BARS: MoversResponse = {
  tradeDate: "2026-12-04",
  asOf: "2026-12-04T20:00:00-05:00",
  boards: {
    pre: {
      session: "pre",
      total: 1,
      ignited: 1,
      rows: [
        {
          ...MOVER_ROW,
          symbol: "ZNTQ",
          name: "Zentiq Inc",
          price: null,
          changePct: null,
          highPct: null,
          turnover: null,
          trend: [],
          foundAt: "2026-12-04T07:02:00-05:00",
          ignition: { at: "2026-12-04T07:10:00-05:00", count: 1, kind: null },
        },
      ],
    },
    regular: {
      session: "regular",
      total: 1,
      ignited: 1,
      rows: [{ ...MOVER_ROW, turnover: null, trend: [], foundAt: "2026-12-04T09:31:05-05:00", ignition: { at: "2026-12-04T09:44:00-05:00", count: 3, kind: null } }],
    },
    post: { session: "post", total: 0, ignited: 0, rows: [] },
  },
};

/** KRVX on such a day, with a listing date the database does not know: no turnover and no pre-market prices. */
export const STOCK_WITHOUT_MINUTE_BARS: StockResponse = {
  ...STOCK,
  listedOn: { date: null, precision: "unknown" },
  quote: {
    ...QUOTE,
    tradeDate: "2026-12-04",
    turnover: null,
    preMarket: { high: null, low: null, volume: null },
    asOf: "2026-12-04T20:00:00-05:00",
  },
  // Without minute bars only a news ignition is told apart, and the stage is a rough one (§4.3).
  ignition: { session: "pre", at: "2026-12-04T06:56:00-05:00", count: 3, kind: null, stage: "continuing" },
};

/** Its 1-day chart: no points yet, though the board saw the ignition. */
export const EMPTY_DAY_CHART_RESPONSE: StockChartResponse = {
  range: "1d",
  intraday: true,
  previousClose: 1.57,
  points: [],
  ignition: { at: "2026-12-04T06:56:00-05:00" },
};

/** Its 5-day chart: minute bars too, so it stops on the day before. */
export const FIVE_DAY_CHART_ENDING_EARLY: StockChartResponse = {
  range: "5d",
  intraday: true,
  previousClose: null,
  points: [
    { time: "2026-12-02T09:30:00-05:00", open: 1.52, high: 1.55, low: 1.48, close: 1.5, price: 1.5, volume: 220000 },
    { time: "2026-12-03T09:30:00-05:00", open: 1.62, high: 2.2, low: 1.6, close: 2.05, price: 2.05, volume: 9100000 },
    { time: "2026-12-03T19:30:00-05:00", open: 2.7, high: 2.75, low: 2.66, close: 2.71, price: 2.71, volume: 310000 },
  ],
  ignition: null,
};

/**
 * KRVX on its board again the next day, 12/4, at 10:45 ET (§5.1, since 2026-12-08): the day so far, from
 * the minute bars in the database up to 10:30, without a relative volume. The ignition stays 12/3's
 * until 12/4's daily bar arrives at night.
 */
export const STOCK_DURING_THE_DAY: StockResponse = {
  ...STOCK,
  quote: {
    tradeDate: "2026-12-04",
    priceKind: "regular",
    price: 2.81,
    previousClose: 2.47,
    change: 0.34,
    changePct: 13.8,
    open: 2.6,
    high: 2.95,
    low: 2.55,
    volume: 8400000,
    turnover: 23100000,
    relativeVolume: null,
    preMarket: { high: 2.75, low: 2.4, volume: 1900000 },
    afterHours: null,
    asOf: "2026-12-04T10:30:00-05:00",
  },
};

/** The same morning before the open: the pre-market price leads, and the regular session has no prices yet. */
export const STOCK_BEFORE_THE_OPEN: StockResponse = {
  ...STOCK_DURING_THE_DAY,
  quote: {
    ...STOCK_DURING_THE_DAY.quote!,
    priceKind: "pre",
    price: 2.62,
    change: 0.15,
    changePct: 6.1,
    open: null,
    high: null,
    low: null,
    volume: 1900000,
    turnover: 4800000,
    asOf: "2026-12-04T08:45:00-05:00",
  },
};

/** That evening, before 12/4's daily bar arrives: the regular session's last minute bar's close, and the after-hours price so far. */
export const STOCK_IN_THE_EVENING: StockResponse = {
  ...STOCK_DURING_THE_DAY,
  quote: {
    ...STOCK_DURING_THE_DAY.quote!,
    priceKind: "close",
    price: 2.3,
    change: -0.17,
    changePct: -6.9,
    low: 2.2,
    volume: 29800000,
    turnover: 71000000,
    afterHours: { price: 2.36, changePct: 2.6, high: 2.4, low: 2.28, volume: 900000 },
    asOf: "2026-12-04T19:30:00-05:00",
  },
};

/** Its 1-month chart: daily bars, which arrive the same night (§7), so the latest day is there. */
export const MONTH_CHART: StockChartResponse = {
  range: "1m",
  intraday: false,
  previousClose: null,
  points: [
    { date: "2026-12-02", open: 1.6, high: 1.66, low: 1.52, close: 1.57, price: 1.57, volume: 2100000 },
    { date: "2026-12-03", open: 1.62, high: 5.62, low: 1.55, close: 2.47, price: 2.47, volume: 61200000 },
    { date: "2026-12-04", open: 2.6, high: 2.75, low: 2.2, close: 2.3, price: 2.3, volume: 30100000 },
  ],
  ignition: null,
};

/** §5.3's example: a Dow Jones story with its title alone and an 8-K, plus an amended S-1 without its text yet. */
export const NEWS: StockNewsResponse = {
  items: [
    {
      id: "dj-1ff6d02e",
      publishedAt: "2026-12-03T06:52:00-05:00",
      title: "Kravix 公布 KRV-201 二期中期数据，达到主要终点",
      titleEn: "Kravix: KRV-201 Phase 2 interim data meets primary endpoint",
      form: null,
      source: "Dow Jones",
      url: null,
      hasExcerpt: false,
    },
    {
      id: "sec-0001193125-26-123456",
      publishedAt: "2026-12-03T06:40:00-05:00",
      title: "8-K：经营业绩和财务状况；其他事项",
      titleEn: "8-K: Results of Operations and Financial Condition; Other Events",
      form: "8-K",
      source: "SEC EDGAR",
      url: "https://www.sec.gov/Archives/edgar/data/1234567/000119312526123456/0001193125-26-123456-index.htm",
      hasExcerpt: true,
    },
    {
      id: "sec-0001193125-26-120001",
      publishedAt: "2026-12-01T16:05:00-05:00",
      title: "S-1/A: Registration statement amendment",
      titleEn: "S-1/A: Registration statement amendment",
      form: "S-1/A",
      source: "SEC EDGAR",
      url: "https://www.sec.gov/Archives/edgar/data/1234567/000119312526120001/0001193125-26-120001-index.htm",
      hasExcerpt: false,
    },
  ],
};

/** §5.4's example: an 8-K's detail, its text not translated yet. */
export const NEWS_DETAIL: NewsDetailResponse = {
  id: "sec-0001193125-26-123456",
  publishedAt: "2026-12-03T06:40:00-05:00",
  title: "8-K：签订重大协议；其他事项",
  titleEn: "8-K: Entry into a Material Definitive Agreement; Other Events",
  form: "8-K",
  source: "SEC EDGAR",
  url: "https://www.sec.gov/Archives/edgar/data/1234567/000119312526123456/0001193125-26-123456-index.htm",
  filingItems: [
    "Item 1.01: Entry into a Material Definitive Agreement",
    "Item 8.01: Other Events",
    "Item 9.01: Financial Statements and Exhibits",
  ],
  excerpt: "On December 3, 2026, the Company entered into a securities purchase agreement with ...",
  excerptZh: null,
};
