/**
 * Data the website reads. Today it comes from the mock in ./mock; these shapes are the draft
 * contract for the Spring Boot API that will replace it. Text fields arrive in the requested locale.
 */
import type { TradingSession } from "@/lib/market/session";

/** How the ignition board classifies a mover's momentum. */
export type MoverStage = "gapOpen" | "continuing" | "platform" | "weakening" | "secondWave" | "notIgnited";

/** What set a move off: a news item, a breakout above a prior high, or a gap at the open. */
export type IgnitionKind = "news" | "breakout" | "gap";

/** Warning marks from the board: broke below a key level, gapped, or trading activity dried up. */
export type MoverMark = "brokeDown" | "gapped" | "lowActivity";

export interface MoverRow {
  /** Position on the board, from 1. */
  rank: number;
  symbol: string;
  /** Last price in USD, delayed. */
  price: number;
  /** Change versus the previous close, percent. */
  changePct: number;
  /** Highest change versus the previous close reached in the session, percent. */
  highPct: number;
  /** First ignition of the session (US Eastern wall clock, HH:mm), what set it off and how often it ignited; null if it never did. */
  ignition: { kind: IgnitionKind; time: string; count: number } | null;
  /** How strongly the news behind the move scores: positive bullish, negative bearish, 0 for no news. */
  newsScore: number;
  /** When the board first listed the stock (US Eastern wall clock, HH:mm:ss). */
  foundAt: string;
  stage: MoverStage;
  mark: MoverMark | null;
  /** The headline behind the move, or why there is none. */
  news: string;
}

/** A row of the full movers page: the board row plus the session's trading detail. */
export interface MoverDetail extends MoverRow {
  /** Company name. */
  name: string;
  /** Session volume ÷ the 30-day average volume at the same time of day. */
  relativeVolume: number;
  /** Shares traded in the session. */
  volume: number;
  /** Dollar value traded in the session. */
  turnover: number;
  /** Shares available to trade. */
  float: number;
  /** Prices through the session, oldest first, for the sparkline. */
  trend: number[];
}

export interface MoverBoard<Row extends MoverRow = MoverRow> {
  session: TradingSession;
  /**
   * US Eastern trading date of the board, YYYY-MM-DD. A session that has not started yet
   * today shows the previous trading day's final board.
   */
  tradeDate: string;
  /** Stocks on the board, and how many of them ignited. */
  total: number;
  ignited: number;
  /** In rank order: the top of the board on the home page, every row on the movers page. */
  rows: Row[];
}

export interface MoversSnapshot {
  /** The instant the delayed data reflects, ISO 8601. */
  asOf: string;
  boards: Record<TradingSession, MoverBoard>;
}

/** Every row of one trading day's three boards: the movers page. */
export interface MoversDay {
  /** When the payload was assembled, ms since epoch; the page's clock starts from it. */
  generatedAt: number;
  /** The trading date asked for, or the latest one, YYYY-MM-DD. */
  tradeDate: string;
  /** The instant the delayed data reflects, ISO 8601; the end of the day for a past date. */
  asOf: string;
  boards: Record<TradingSession, MoverBoard<MoverDetail>>;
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

export const STOCK_RANGES = ["1d", "5d", "1m", "6m", "1y", "all"] as const;
export type StockRange = (typeof STOCK_RANGES)[number];

export interface StockQuote {
  /** The headline price: the pre-market price before the open, the running price during the session, then the close. */
  price: number;
  priceKind: "pre" | "regular" | "close";
  /** Change versus the previous close. */
  change: number;
  changePct: number;
  /** The other extended-hours price worth showing: the pre-market close during the session, the after-hours price after it. */
  extended: { session: "pre" | "post"; price: number; changePct: number } | null;
  open: number;
  high: number;
  low: number;
  previousClose: number;
  volume: number;
  turnover: number;
  relativeVolume: number;
  /** Volume ÷ float, percent. */
  turnoverRatePct: number;
  /** The instant the delayed quote reflects, ISO 8601. */
  asOf: string;
}

export interface StockProfile {
  symbol: string;
  name: string;
  exchange: string;
  /** Listing tier, as shown under 上市 (e.g. "NASDAQ CM"). */
  listing: string;
  sector: string;
  marketCap: number;
  float: number;
  sharesOutstanding: number;
  shortInterestPct: number;
  institutionalPct: number;
  avgVolume30d: number;
  /** Split-adjusted. */
  week52: { low: number; high: number };
}

/** Today's ignition on the board, if the stock ignited. */
export interface StockIgnition {
  kind: IgnitionKind;
  /** US Eastern wall clock, HH:mm. */
  time: string;
  stage: MoverStage;
}

/** SEC forms the news list labels; null marks an ordinary news story. */
export type FilingForm = "8-K" | "10-Q" | "424B5" | "S-1" | "S-3";

export interface StockNewsItem {
  id: string;
  /** ISO 8601. */
  publishedAt: string;
  title: string;
  form: FilingForm | null;
  source: string;
}

export interface CorporateAction {
  /** Effective date, YYYY-MM-DD. */
  date: string;
  kind: "reverseSplit" | "rename";
  /** Shares merged into one, for a reverse split (20 for 1:20). */
  ratio: number | null;
  /** For a rename. */
  fromSymbol: string | null;
  toSymbol: string | null;
  /** Last close before and first open after a reverse split. */
  closeBefore: number | null;
  openAfter: number | null;
  /** Change over the 30 trading days after the event; null if too recent or not meaningful. */
  after30dPct: number | null;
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

export interface StockPeer {
  symbol: string;
  name: string;
  price: number;
  changePct: number;
}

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

export interface StockChartPoint {
  /**
   * Seconds since the epoch. Intraday points carry the US Eastern wall clock read as UTC
   * (so 09:30 ET is 09:30Z), which the chart prints as is; daily points carry midnight UTC of the date.
   */
  time: number;
  price: number;
  volume: number;
}

export interface StockChart {
  range: StockRange;
  intraday: boolean;
  points: StockChartPoint[];
  /** Today's ignition on the 1-day chart: the point's time (as above) and the clock reading. */
  ignition: { time: number; clock: string } | null;
  /** The 1-day chart's reference line. */
  previousClose: number | null;
}

export interface StockDetail {
  /** When the payload was assembled, ms since epoch. */
  generatedAt: number;
  /** The trading day the quote and the 1-day chart are for, YYYY-MM-DD. */
  tradeDate: string;
  profile: StockProfile;
  quote: StockQuote;
  ignition: StockIgnition | null;
  /** Symbols the company traded under before, most recent first. */
  formerSymbols: string[];
  chart: StockChart;
  news: StockNewsItem[];
  corporateActions: CorporateAction[];
  earnings: StockEarnings;
  dilution: StockDilution;
  peers: StockPeer[];
  poll: StockPoll;
  comments: StockCommentsPage;
}
