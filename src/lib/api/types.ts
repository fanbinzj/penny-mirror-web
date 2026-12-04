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

export interface MoverBoard {
  session: TradingSession;
  /** US Eastern trading date of the board, YYYY-MM-DD. */
  tradeDate: string;
  /** Stocks on the board, and how many of them ignited. */
  total: number;
  ignited: number;
  /** The top of the board, in rank order. */
  rows: MoverRow[];
}

export interface MoversSnapshot {
  /** The instant the delayed data reflects, ISO 8601. */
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
