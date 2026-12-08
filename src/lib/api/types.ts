/**
 * Data the pages read. Movers and stock data follow the website API's version 1 (./v1.ts, from
 * penny_mirror_backend's docs/api.md); the few fields the site adds are marked as such. Everything else
 * (polls, replays, stats, strategies, on this day, comments) has no API yet and comes from ./mock.
 */
import type { Locale } from "@/i18n/routing";
import type { TradingSession } from "@/lib/market/session";
import type * as v1 from "./v1";

export type {
  CorporateAction,
  DailyPoint,
  IgnitionKind,
  IntradayPoint,
  ListingPrecision,
  MoverMark,
  MoverRow,
  MoverStage,
  SecurityType,
  StockRange,
} from "./v1";
export { STOCK_RANGES } from "./v1";

/** Where a payload came from: the website API, or the sample data in ./mock (when PENNY_API_URL is not set). Pages label sample data. */
export type DataSource = "api" | "sample";

/** A movers board as the pages use it: the API's board plus the trading day it is from (added by the site). */
export interface MoverBoard extends v1.MoverBoard {
  /**
   * US Eastern trading date, YYYY-MM-DD. Every board of an API day is that day's. The sample data runs
   * the latest day live, where a session that has not opened yet shows the previous day's final board.
   */
  tradeDate: string;
}

/** The home page's boards: the top ten of each session. Version 1 of the API has no live boards, so this is the latest day's. */
export interface MoversSnapshot {
  source: DataSource;
  /** The trading day the boards are for (see MoverBoard.tradeDate for the sample data's exception). */
  tradeDate: string;
  /** The instant the delayed data reflects, ISO 8601. */
  asOf: string;
  boards: Record<TradingSession, MoverBoard>;
}

/** Every row of one trading day's three boards: the movers page. */
export interface MoversDay {
  source: DataSource;
  /** When the payload was assembled, ms since epoch; the page's clock starts from it. Added by the site. */
  generatedAt: number;
  tradeDate: string;
  /** The instant the delayed data reflects, ISO 8601; the end of after-hours trading for a finished day. */
  asOf: string;
  boards: Record<TradingSession, MoverBoard>;
}

export interface VotePoll {
  symbol: string;
  price: number;
  bulls: number;
  bears: number;
}

export interface VoteLeader {
  rank: number;
  user: string;
  calls: number;
  accuracyPct: number;
}

export interface ReplayPreview {
  tradeDate: string;
  symbol: string;
  /** Minutes after 04:00 ET and the price then, oldest first. */
  path: { minute: number; price: number }[];
  /** Minute after 04:00 ET when the stock ignited. */
  ignitionMinute: number;
}

export interface ReplayRun {
  tradeDate: string;
  symbol: string;
  pnlPct: number;
}

export interface ReplayData {
  preview: ReplayPreview;
  /** Stocks the reader can pick for the preview's trading day; the first is the day's top mover. */
  candidates: string[];
  recent: ReplayRun[];
}

export interface OnThisDayItem {
  year: number;
  symbol: string;
  peakPct: number;
  summary: string;
  after30dPct: number;
}

export interface OnThisDay {
  /** US Eastern date the items are for, YYYY-MM-DD. */
  date: string;
  items: OnThisDayItem[];
}

export const STATS_PERIODS = ["30d", "90d", "1y"] as const;
export type StatsPeriod = (typeof STATS_PERIODS)[number];

export interface StatInsight {
  id: string;
  label: string;
  value: number;
  unit: "percent" | "multiple";
  /** Colours the value and bars: the direction of the effect, or neutral. */
  tone: "neutral" | "up" | "down";
  description: string;
  /** Bar heights, 0–100. */
  bars: number[];
  axis: [start: string, end: string];
}

export type StrategyRuleKind = "filter" | "entry" | "stop" | "exit";

export interface StrategyRule {
  kind: StrategyRuleKind;
  text: string;
}

export interface BacktestStats {
  trades: number;
  winRatePct: number;
  avgReturnPct: number;
  maxDrawdownPct: number;
  payoffRatio: number;
}

export interface StrategyResult {
  rules: StrategyRule[];
  stats: BacktestStats;
  /** Cumulative return in percent after each step of the backtest. */
  equity: number[];
}

export interface StrategyDraft {
  description: string;
  result: StrategyResult | null;
}

export interface HomeData {
  /** When the payload was assembled, ms since epoch; the page's clock starts from it. */
  generatedAt: number;
  movers: MoversSnapshot;
  votes: { polls: VotePoll[]; leaders: VoteLeader[] };
  replay: ReplayData;
  onThisDay: OnThisDay;
  stats: Record<StatsPeriod, StatInsight[]>;
  strategy: StrategyDraft;
}

// ── Stock page ──────────────────────────────────────────────────────────────

/** Who the company is and its key numbers: the API's stock fields, less the quote and the history. */
export type StockProfile = Omit<v1.StockResponse, "quote" | "ignition" | "formerSymbols" | "corporateActions" | "peers">;

/** The latest day's quote: the API's, plus the extended-hours price shown next to the headline one (added by the site). */
export interface StockQuote extends Omit<v1.StockQuote, "priceKind"> {
  /** The session the headline price is from; null for a kind this site does not know yet, which the page leaves unsaid. */
  priceKind: v1.PriceKind | null;
  /**
   * The extended-hours price shown next to it: the after-hours price after the close, and in the sample
   * data, which plays a live feed, the pre-market price during the session too (the API has no last
   * pre-market price).
   */
  extended: { session: "pre" | "post"; price: number; changePct: number | null } | null;
}

/** The latest day's first ignition, with what set it off and the stage its session ended in. */
export type StockIgnition = v1.StockIgnition;

export type StockChart = v1.StockChartResponse;
export type StockChartPoint = v1.IntradayPoint | v1.DailyPoint;
export type BarPrices = v1.BarPrices;

/** SEC forms the news list knows; amendments add "/A" ("8-K/A"). 6-K, F-1 and F-3 are foreign issuers' (web #5). */
export type FilingForm = "8-K" | "6-K" | "10-Q" | "424B5" | "S-1" | "S-3" | "F-1" | "F-3";

export interface StockNewsItem {
  id: string;
  /** ISO 8601. */
  publishedAt: string;
  title: string;
  /** The SEC form as the API sends it, "8-K/A" for an amendment; null for an ordinary news story. */
  form: string | null;
  source: string;
  /** The original, on EDGAR for an SEC filing; null for a news story, which has no public address. */
  url: string | null;
  /** Whether there is a start of the text to read (NewsDetail's `excerpt`). */
  hasExcerpt: boolean;
}

/** What more a news item has to read, when the reader opens it (GET /api/news/{id}). */
export interface NewsDetail {
  id: string;
  /** An 8-K's items, routine ones included; null for any other item. */
  filingItems: FilingItem[] | null;
  excerpt: NewsExcerpt | null;
}

export interface FilingItem {
  /** "2.02"; null when EDGAR's line carries no number. */
  number: string | null;
  /** In Chinese on the Chinese pages when it is one of Form 8-K's items, else as EDGAR writes it. */
  title: string;
}

/** The start of an item's text. */
export interface NewsExcerpt {
  /** The translation in its paragraphs; the English start is a single one. */
  paragraphs: string[];
  /** The page's language, or English while there is no translation. */
  language: Locale;
  /** Cut off at the API's limit, maybe mid-sentence: the page ends it with an ellipsis. */
  truncated: boolean;
}

export interface EarningsQuarter {
  /** e.g. "2026 Q3". */
  quarter: string;
  revenue: number;
  /** Negative for a loss. */
  netIncome: number;
  cash: number;
  /** Months the cash lasts at the quarter's burn; null when the company is profitable. */
  runwayMonths: number | null;
}

export interface StockEarnings {
  next: { date: string; timing: "pre" | "post"; estimated: boolean } | null;
  quarters: EarningsQuarter[];
}

export type DilutionRisk = "low" | "medium" | "high";

export interface StockDilution {
  risk: DilutionRisk;
  /** Effective S-3 shelf: the total and what is left, in USD; null without one. */
  shelf: { total: number; remaining: number } | null;
  /** At-the-market offering: whether one is in place and when it was last used. */
  atm: { active: boolean; lastUsed: string | null };
  warrants: { shares: number; strike: number } | null;
  authorizedUnissued: number;
}

/** A peer mover; its price and change are null when the day's minute bars have not arrived. */
export type StockPeer = v1.StockPeer;

export interface StockPoll {
  bulls: number;
  bears: number;
  /** How yesterday's poll went: the share that called up, and the actual move. */
  yesterday: { upSharePct: number; actualPct: number } | null;
}

export type Stance = "bull" | "bear" | "neutral";

export interface StockComment {
  id: string;
  author: string;
  stance: Stance;
  /** ISO 8601. */
  postedAt: string;
  /** The author's up-or-down call accuracy, percent. */
  accuracyPct: number;
  text: string;
  likes: number;
}

export const COMMENT_SORTS = ["latest", "top"] as const;
export type CommentSort = (typeof COMMENT_SORTS)[number];

export interface StockCommentsPage {
  total: number;
  comments: StockComment[];
  /** Pass back to get the next page; null on the last page. */
  nextCursor: string | null;
}

export interface StockDetail {
  source: DataSource;
  /** When the payload was assembled, ms since epoch. */
  generatedAt: number;
  /** The trading day the page is about: the quote's, or the latest one when the stock has no quote. */
  tradeDate: string;
  profile: StockProfile;
  quote: StockQuote | null;
  ignition: StockIgnition | null;
  /** Symbols the company traded under before, most recent first. */
  formerSymbols: string[];
  corporateActions: v1.CorporateAction[];
  /** The 1-day chart. */
  chart: StockChart;
  /**
   * Only when the 1-day chart has no points, as on a day whose minute bars have not reached the
   * database: the shortest longer range that has prices, which the page opens on instead.
   */
  fallbackChart?: StockChart;
  /** The page leaves out a section that is missing: the API has no earnings or dilution yet, and an older API has no news or peers. */
  news?: StockNewsItem[];
  earnings?: StockEarnings;
  dilution?: StockDilution;
  peers?: StockPeer[];
  /** No API yet (they need sign-in and somewhere to write): sample data either way. */
  poll: StockPoll;
  comments: StockCommentsPage;
}
