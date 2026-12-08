/**
 * The website API, version 1: the JSON that penny_mirror_backend sends, as specified in its
 * docs/api.md (confirmed by the user on 2026-12-05). That document owns these shapes; change this
 * file only after it changes, and only to follow it. Section numbers below refer to that document.
 *
 * Conventions (§2): field names are camelCase; prices are USD rounded to 4 decimals, the smallest US
 * tick (the site rounds them further for display); percentages are percent (12.5 is +12.5%) and,
 * like relative volume, are not rounded; volumes are shares and turnover is dollars, and volumes,
 * turnover, market caps and share counts are whole numbers. A field the database has no value for
 * is null rather than missing.
 *
 * Until a day's minute bars reach the database (§7), its pre-market prices, its turnover, its trend
 * lines and its 1-day chart are null or empty; the site shows a dash or says there is no data.
 */
import type { TradingSession } from "@/lib/market/session";

/** An instant: ISO 8601 with New York's offset, "2026-12-03T09:31:05-05:00". The site converts it to clock readings itself. */
export type IsoInstant = string;

/** A trading day: its date in New York, "2026-12-03". */
export type TradeDate = string;

/** The body of every 400 (a malformed parameter), 404 (nothing there) and 5xx answer. */
export interface ApiError {
  error: string;
}

// ── Movers (§4) ─────────────────────────────────────────────────────────────

/** How the board classifies a mover's momentum at the end of the session (§4.3); every board row has one. */
export type MoverStage = "gapOpen" | "continuing" | "platform" | "weakening" | "secondWave" | "notIgnited";

/** What set a move off: a news item, a breakout above a prior high, or a gap at the open (§4.3). */
export type IgnitionKind = "news" | "breakout" | "gap";

/** Warning marks: broke below the ignition price, a gap in trading, or trading dried up (§4.3); at most one. */
export type MoverMark = "brokeDown" | "gapped" | "lowActivity";

/** GET /api/v1/movers/dates (§4.1): the trading days that have boards, newest first. */
export interface MoversDatesResponse {
  dates: TradeDate[];
}

/** GET /api/v1/movers?date=YYYY-MM-DD (§4.2): a trading day's three boards; without `date`, the latest day's. 404 for a day without boards. */
export interface MoversResponse {
  tradeDate: TradeDate;
  /** Where the day's data ends: the end of after-hours trading, 20:00 (17:00 on early-close days). */
  asOf: IsoInstant;
  /** All three, always: a session nobody made has total 0 and no rows. */
  boards: Record<TradingSession, MoverBoard>;
}

export interface MoverBoard {
  session: TradingSession;
  /** Stocks on the board, and how many of them ignited in this session. */
  total: number;
  ignited: number;
  /** Every stock on the board, by changePct from high to low; rows whose change cannot be worked out come last. */
  rows: MoverRow[];
}

export interface MoverRow {
  /** From 1. */
  rank: number;
  /** As the site writes it: "BRK.B". */
  symbol: string;
  name: string;
  /** The session's last price: the last pre-market minute, the official close, or the after-hours close. Null until the minute bars arrive. */
  price: number | null;
  /** What changePct is measured against: the previous close for pre-market and regular, the day's close for after-hours. */
  previousClose: number | null;
  /** Percent, price ÷ previousClose − 1. */
  changePct: number | null;
  /** The session's high versus previousClose, percent. */
  highPct: number | null;
  /** Shares traded in the session. */
  volume: number | null;
  /** Dollars traded in the session; null until the minute bars arrive. */
  turnover: number | null;
  /** The session's volume ÷ the average of the same session over the previous 30 trading days; null with fewer than 10 days. */
  relativeVolume: number | null;
  /** When the stock first made the board in this session. */
  foundAt: IsoInstant;
  /** The session's confirmed ignition: when the first surge started and how many were confirmed. Null if it never ignited. */
  ignition: { at: IsoInstant; count: number; kind: IgnitionKind | null } | null;
  /**
   * The session cut into 24 slices, each slice's last price, oldest first; a slice without trades keeps
   * the one before, and slices before the first trade hold previousClose. Empty when the session has
   * no minute bars, which is the case until they arrive.
   */
  trend: number[];
  stage: MoverStage | null;
  mark: MoverMark | null;
  /** Shares available to trade. The database has no float yet: always null in version 1. */
  float: number | null;
  /**
   * The stock's news that trading day (§4.2), in Chinese: the database's one-line summary of the day if
   * there is one, otherwise the day's latest headline, in Chinese when translated and in English when
   * not; null without news. The day runs from 20:00 the trading day before to 20:00 (New York). All
   * three sessions' rows carry the same item. Rarely it is the English line (the same as `newsEn`) even
   * with a score: the database prefers it when the amounts in the Chinese summary do not match the
   * English (2026-12-07). Titles too: one whose amounts do not match stays English.
   */
  news: string | null;
  /** The same item in English. */
  newsEn: string | null;
  /** The summary's score, −10 to 10, positive is bullish; null until it is scored, when `news` is a headline. */
  newsScore: number | null;
}

// ── Stocks (§5) ─────────────────────────────────────────────────────────────

export type SecurityType = "COMMON" | "ADR" | "ETF" | "PREFERRED" | "WARRANT" | "UNIT" | "RIGHT" | "NOTE" | "OTHER";

/**
 * How much of the listing date is known (the database guide's display rules): the first trading day,
 * only the year, only that it was not later than the date, or nothing (the date is a placeholder).
 */
export type ListingPrecision = "day" | "year" | "notLaterThan" | "unknown";

/**
 * GET /api/v1/stocks/{symbol} (§5.1). Found by current symbol, then delisted symbol, then former
 * symbol; when a former symbol matched, `symbol` is the current one. Symbols are case-insensitive;
 * 400 for a malformed one (the API checks the site's own TICKER_PATTERN), 404 when nothing matches.
 *
 * The share basis: prices and volumes in `quote`, `week52`, `avgVolume30d`, `sharesOutstanding` and the
 * chart (§5.2) count shares as they stood on the stock's latest day (`quote.tradeDate`, see StockQuote).
 * A split that takes effect after that day is left out, even when the database has already applied it,
 * so until it takes effect the page shows the prices actually traded, as the boards do; once its day is
 * the latest day, the whole history moves to the new shares. Changes, turnover, relative volume and
 * market cap do not depend on it.
 */
export interface StockResponse {
  symbol: string;
  name: string;
  type: SecurityType;
  exchange: string;
  /** "NASDAQ GS", "NASDAQ GM" or "NASDAQ CM" for Nasdaq stocks; otherwise the exchange. */
  listing: string;
  /** English, as the database has them. */
  sector: string | null;
  industry: string | null;
  country: string | null;
  /** The date is null when the precision is "unknown". */
  listedOn: { date: TradeDate | null; precision: ListingPrecision };
  delistedOn: TradeDate | null;
  /** The latest close's market cap. */
  marketCap: number | null;
  marketCapAsOf: TradeDate | null;
  /** Estimated: market cap ÷ price, from the latest screener snapshot. */
  sharesOutstanding: number | null;
  /** Average Nasdaq volume over the last 30 trading days; null with fewer than 10. */
  avgVolume30d: number | null;
  /** Low and high over the last 52 weeks, on the share basis above; `since` is the earliest day used (daily bars start on 2026-10-12). */
  week52: { low: number; high: number; since: TradeDate } | null;
  /** Not in the database yet: always null in version 1. */
  float: number | null;
  shortInterestPct: number | null;
  institutionalPct: number | null;
  /** The latest day's numbers (see StockQuote); null for a stock that has never been in the penny universe. */
  quote: StockQuote | null;
  /**
   * The first confirmed ignition on the day of the stock's last daily bar, in any session. During the
   * day, until today's daily bar arrives at night, that is a day before the quote's: today's ignition is
   * only on the 1d chart (§5.2), since its kind and stage take the whole session to judge.
   */
  ignition: StockIgnition | null;
  /** Symbols used before, newest first. */
  formerSymbols: string[];
  /** Splits, reverse splits, symbol changes and renames, newest first; announced splits that are not effective yet have future dates. */
  corporateActions: CorporateAction[];
  /**
   * 同板块异动: up to 5 stocks of the same industry (the sector when there is no industry; empty when
   * neither is known) that made any board on the latest trading day (the first of §4.1's dates), this
   * stock excluded, by changePct from high to low, those without a change last. Empty when there are none.
   */
  peers: StockPeer[];
}

/**
 * A peer as on that day's board row: the regular session's row if it made that board, otherwise the
 * pre-market's, otherwise the after-hours'. Prices are the ones actually traded that day.
 */
export interface StockPeer {
  symbol: string;
  name: string;
  price: number | null;
  changePct: number | null;
}

/** The session the headline price is from (§5.1): pre-market, the regular session, or after the regular session ended. */
export type PriceKind = "pre" | "regular" | "close";

/**
 * The stock's latest day (§5.1), on that day's share basis (see StockResponse). Since 2026-12-08 that is
 * today for a stock with today's minute bars whose daily bar has not arrived, as one on today's board is
 * from the morning until the night: the numbers so far, from the minute bars in the database, the last
 * 15 minutes left out (the bars come in every 2 hours, so they are usually older). Otherwise it is the
 * day of the stock's last daily bar, after its close.
 */
export interface StockQuote {
  tradeDate: TradeDate;
  /** Since 2026-12-08; an older API leaves it out, its quotes all being from daily bars (`close`). */
  priceKind: PriceKind;
  /**
   * The latest trade (the last minute bar's close) for `pre` and `regular`; the close for `close`, which
   * from minute bars is the regular session's last minute bar's, a little off the official one.
   */
  price: number;
  /** The previous trading day's close. */
  previousClose: number | null;
  change: number | null;
  changePct: number | null;
  /** The regular session (09:30–16:00) so far; null on a day without trades, and before the open. */
  open: number | null;
  high: number | null;
  low: number | null;
  /**
   * Nasdaq's whole-day volume, extended hours included; null until Nasdaq publishes it. From minute bars,
   * IB's volume so far, extended hours included, which is a little less.
   */
  volume: number | null;
  /** Volume × the day's average price from minute bars (each bar's volume × its vwap, summed); null without minute bars. */
  turnover: number | null;
  /** Volume ÷ the previous 30 trading days' average; null from minute bars, as part of a day does not compare with whole days. */
  relativeVolume: number | null;
  /** So far, from minute bars. */
  preMarket: { high: number | null; low: number | null; volume: number | null } | null;
  /** Null when nothing traded after hours. So far, from minute bars. */
  afterHours: { price: number; changePct: number | null; high: number | null; low: number | null; volume: number | null } | null;
  /** From minute bars, the end of the last minute bar used: at least 15 minutes ago. */
  asOf: IsoInstant;
}

export interface StockIgnition {
  session: TradingSession;
  at: IsoInstant;
  count: number;
  /** What set it off, and the stage that session ended in: the same as that session's board row (§4.3). */
  kind: IgnitionKind | null;
  stage: MoverStage | null;
}

/** One corporate action. Prices around a split are the ones actually traded then, not split-adjusted. */
export type CorporateAction =
  | {
      date: TradeDate;
      kind: "reverseSplit" | "split";
      /** How many shares became how many: a 1-for-20 reverse split is 20 → 1. */
      sharesBefore: number;
      sharesAfter: number;
      /** The last close before the split and the open on its first day; null until then. */
      closeBefore: number | null;
      openAfter: number | null;
      /** The 30th trading day's close after the split versus the first day's close, percent; null until 30 days have passed. */
      after30dPct: number | null;
    }
  | { date: TradeDate; kind: "symbolChange"; fromSymbol: string; toSymbol: string }
  | { date: TradeDate; kind: "rename"; fromName: string; toName: string };

export const STOCK_RANGES = ["1d", "5d", "1m", "6m", "1y", "all"] as const;
export type StockRange = (typeof STOCK_RANGES)[number];

/**
 * The four prices of a chart point's bar, for candlesticks (§5.2, since 2026-12-07). They are on the
 * same share basis as `price` and rounded like it; `high` is never below `open` and `close`, and `low`
 * never above them.
 */
export interface BarPrices {
  open: number;
  high: number;
  low: number;
  /** The same as the point's `price`. */
  close: number;
}

/**
 * A 1d or 5d point: every 5 or 30 minutes, from minute bars. Its bar is the slice's first minute bar's
 * open, the highest high, the lowest low and the last close. A minute without trades usually still has
 * a minute bar at the last price, so a slice nobody traded in has four equal prices and volume 0; a
 * slice without any minute bar has no point.
 */
export interface IntradayPoint extends BarPrices {
  time: IsoInstant;
  /** The close, for a line chart. */
  price: number;
  volume: number;
}

/**
 * A daily point: the regular session's (09:30–16:00) bar, and Nasdaq's volume for the whole day (IB's
 * regular-session volume when Nasdaq has none). A day without regular trades has only its close, which
 * is the close before it, in all four prices.
 */
export interface DailyPoint extends BarPrices {
  date: TradeDate;
  /** The close, for a line chart. */
  price: number;
  volume: number;
}

/**
 * GET /api/v1/stocks/{symbol}/news?limit=20 (§5.3): the stock's news and SEC filings, newest first
 * (`limit` 1 to 100, 20 without it). Only what the board counts as news. Empty `items` without news;
 * 404 for no such stock. Not cached: an item can be read as soon as it reaches the database.
 */
export interface StockNewsResponse {
  items: StockNewsItem[];
}

/**
 * An item can be opened (GET /api/v1/news/{id}, NewsDetailResponse) when it has a `url` or `hasExcerpt`
 * is true; one with neither is a title alone, and the detail has nothing more.
 */
export interface StockNewsItem {
  /** Stable: "dj-" and the story number, or "sec-" and the accession number. */
  id: string;
  /** The story's time (to the minute), or when EDGAR accepted the filing. */
  publishedAt: IsoInstant;
  /** In Chinese; in English until it is translated. */
  title: string;
  titleEn: string;
  /** The SEC form, amendments with "/A" ("8-K/A"); null for a Dow Jones story. */
  form: string | null;
  /** "Dow Jones" or "SEC EDGAR". */
  source: string;
  /**
   * The original: for every SEC filing, the filing's index page on EDGAR, which opens each of its
   * documents. Null for a Dow Jones story, which has no public address.
   */
  url: string | null;
  /** Whether the database has the start of the item's text (NewsDetailResponse's `excerpt`). */
  hasExcerpt: boolean;
}

/**
 * GET /api/v1/news/{id} (§5.4): one item of a stock's news (StockNewsItem's `id`) with what more there
 * is to read. 404 for no such item, or for a story the board does not count as news. Not cached.
 */
export interface NewsDetailResponse {
  id: string;
  publishedAt: IsoInstant;
  title: string;
  titleEn: string;
  form: string | null;
  source: string;
  url: string | null;
  /**
   * All of an 8-K's items, routine ones (9.01) included, in English as EDGAR lists them: "Item 2.02:
   * Results of Operations and Financial Condition". Only for "8-K" and "8-K/A"; null for the others.
   */
  filingItems: string[] | null;
  /**
   * The start of the text, in English: plain text in one paragraph, its line breaks and repeated spaces
   * removed, at most 2,000 characters and cut there, maybe mid-sentence. The space a cut leaves at the
   * end is dropped too, so a cut one is usually 1,999 or 2,000 characters: the website takes 1,990 or
   * more as cut and ends it with an ellipsis. Null when the database has none: SEC filings have it for
   * 6-Ks, 8-Ks with a non-routine item and the offerings (from the first EX-99 exhibit, usually the
   * press release, else the main document; a few seconds after the filing arrives), Dow Jones only for
   * press releases (from 2026-12-08 a few seconds after they arrive; older ones being filled in, as far
   * back as IB keeps their text, about 5 months).
   */
  excerpt: string | null;
  /**
   * `excerpt` in Chinese, translated by the database (penny_mirror_db #19): plain text, the whole of
   * `excerpt`, in the model's paragraphs, separated by "\n" (mostly two). It stops where `excerpt` was
   * cut, and takes the same ellipsis. Every `excerpt` is translated from 2026-12-08, a few seconds
   * after it arrives; older ones are being filled in back to 2026-07-01, and are null until then. Null
   * for the few that cannot be translated, mostly when the amounts in the Chinese do not match.
   * The Chinese pages show it, and `excerpt` while it is null; the English pages show `excerpt`.
   */
  excerptZh: string | null;
}

/**
 * GET /api/v1/stocks/{symbol}/chart?range=1d|5d|1m|6m|1y|all (§5.2). Continuous prices on the share
 * basis of the stock's latest day, as on the stock page (see StockResponse). The latest day is the
 * quote's (StockQuote): during the day, today for a stock on today's board (since 2026-12-08), so the 1d
 * and 5d charts have today's points so far, the last at least 15 minutes old, as is the ignition.
 * Without `range` the chart is 1d; any other value is a 400. Minute bars exist only for stocks and
 * days the board watched; without them `points` is empty.
 */
export type StockChartResponse =
  | {
      range: "1d" | "5d";
      intraday: true;
      /** The 1d chart's reference line, the close of the trading day before the latest day; null for 5d. */
      previousClose: number | null;
      points: IntradayPoint[];
      /** The 1d chart's ignition; null for 5d. */
      ignition: { at: IsoInstant } | null;
    }
  | {
      range: "1m" | "6m" | "1y" | "all";
      intraday: false;
      previousClose: null;
      points: DailyPoint[];
      ignition: null;
    };
