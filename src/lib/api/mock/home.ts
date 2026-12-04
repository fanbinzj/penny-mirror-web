/**
 * Sample data for the home page, taken from the design canvas 妖镜 首页与个股页 v2 (board 首页 · 上一版, Main-prev.dc.html).
 * Every ticker, company and number here is fictional. Replace with the backend API once it exists.
 */
import type { Locale } from "@/i18n/routing";
import { etWallClock } from "@/lib/market/session";
import type {
  HomeData,
  StatInsight,
  StatsPeriod,
  StrategyResult,
  StrategyRuleKind,
} from "../types";
import { designRng } from "./design-rng";
import { mockMoversSnapshot } from "./movers";

type Text = Record<Locale, string>;

const round = (value: number, digits: number) => Number(value.toFixed(digits));

const LEADERS: ReadonlyArray<readonly [Text, number, number]> = [
  [{ zh: "[用户 A]", en: "[User A]" }, 18, 78],
  [{ zh: "[用户 B]", en: "[User B]" }, 25, 72],
  [{ zh: "[用户 C]", en: "[User C]" }, 14, 71],
];

/** The draft's preview line: minutes after 04:00 ET, and its y (0 = top of an 80px box) turned into a price. */
const REPLAY_PATH = [
  [0, 70], [30, 68], [60, 64], [80, 66], [100, 50], [115, 16], [130, 26],
  [150, 20], [170, 36], [200, 42], [230, 52], [260, 46], [300, 54],
].map(([minute, y]) => ({ minute, price: round(0.3 + (80 - y) / 100, 2) }));

const ON_THIS_DAY: ReadonlyArray<readonly [number, string, number, Text, number]> = [
  [2025, "XH01", 412, { zh: "合股 1:15 后第 3 天，盘前点火，全天两次停牌", en: "Day 3 after a 1:15 reverse split: ignited pre-market, halted twice during the day" }, -61.0],
  [2024, "XH02", 268, { zh: "公布 FDA 批准，流通盘仅 2.8M", en: "Announced FDA approval, with a float of only 2.8M" }, -34.5],
  [2023, "XH03", 190, { zh: "改名转型 AI 概念，盘后继续拉升", en: "Renamed itself into an AI play and kept climbing after hours" }, 12.0],
  [2021, "XH04", 655, { zh: "散户社区集中讨论，量比超过 300", en: "Swarmed by retail forums, relative volume above 300" }, -72.3],
];

const STATS: Record<StatsPeriod, readonly { value: number; bars: number[] }[]> = {
  "30d": [
    { value: 38, bars: [44, 35, 41, 30, 39, 38] },
    { value: -26, bars: [24, 50, 76, 92, 80, 66] },
    { value: 2.9, bars: [94, 70, 52, 38, 30, 25] },
  ],
  "90d": [
    { value: 41, bars: [30, 46, 38, 52, 41, 44] },
    { value: -23, bars: [20, 45, 70, 88, 76, 60] },
    { value: 2.6, bars: [90, 64, 48, 35, 28, 22] },
  ],
  "1y": [
    { value: 44, bars: [36, 40, 47, 43, 50, 44] },
    { value: -21, bars: [18, 41, 64, 82, 72, 57] },
    { value: 2.4, bars: [86, 60, 45, 33, 26, 21] },
  ],
};

const PERIOD_START: Record<StatsPeriod, Text> = {
  "30d": { zh: "30 天前", en: "30 days ago" },
  "90d": { zh: "90 天前", en: "90 days ago" },
  "1y": { zh: "1 年前", en: "1 year ago" },
};

function mockInsights(period: StatsPeriod, locale: Locale): StatInsight[] {
  const zh = locale === "zh";
  const [hold, drawdown, split] = STATS[period];
  return [
    {
      id: "premarket-hold",
      label: zh ? "盘前点火 → 收盘仍上涨" : "Pre-market ignition → still up at the close",
      value: hold.value,
      unit: "percent",
      tone: "neutral",
      description: zh
        ? "盘前点火且量比 > 20 的票，收盘仍高于昨收的比例。"
        : "Share of stocks that ignited pre-market with relative volume above 20 and still closed above the previous close.",
      bars: hold.bars,
      axis: [PERIOD_START[period][locale], zh ? "今天" : "Today"],
    },
    {
      id: "ignition-drawdown",
      label: zh ? "点火后平均最大回撤" : "Average max drawdown after ignition",
      value: drawdown.value,
      unit: "percent",
      tone: "down",
      description: zh ? "点火后 60 分钟内，从高点回落的中位数幅度。" : "Median pullback from the high within 60 minutes of ignition.",
      bars: drawdown.bars,
      axis: zh ? ["5 分钟", "60 分钟"] : ["5 min", "60 min"],
    },
    {
      id: "reverse-split",
      label: zh ? "合股后 5 日内点火" : "Ignition within 5 days of a reverse split",
      value: split.value,
      unit: "multiple",
      tone: "up",
      description: zh
        ? `合股后一周内被点火的概率，是普通小盘股的 ${split.value} 倍。`
        : `Stocks ignite within a week of a reverse split ${split.value}× as often as ordinary small caps.`,
      bars: split.bars,
      axis: zh ? ["第 1 天", "第 6 天"] : ["Day 1", "Day 6"],
    },
  ];
}

const STRATEGY_DESCRIPTION: Text = {
  zh: "盘前点火、流通盘小于 10M、量比大于 15 的票，开盘后回踩 VWAP 不破时买入，跌 8% 止损，涨 25% 或收盘前 10 分钟卖出。",
  en: "Stocks that ignite pre-market with a float under 10M and relative volume above 15: buy when the price pulls back to VWAP after the open and holds it, stop out at −8%, and sell at +25% or 10 minutes before the close.",
};

const STRATEGY_RULES: ReadonlyArray<readonly [StrategyRuleKind, Text]> = [
  ["filter", { zh: "盘前点火 · 流通盘 < 10M · 量比 > 15", en: "Pre-market ignition · Float < 10M · Relative volume > 15" }],
  ["entry", { zh: "09:30 后价格回踩 VWAP，1 分钟收盘不破 VWAP 时买入", en: "After 09:30, buy when the price pulls back to VWAP and a 1-minute bar closes above it" }],
  ["stop", { zh: "买入价 −8%", en: "−8% from the entry price" }],
  ["exit", { zh: "+25% 止盈，或 15:50 平仓", en: "Take profit at +25%, or close out at 15:50" }],
];

/** The draft's equity curve (y within 8–86, start at 70) expressed as a cumulative return. */
const SAMPLE_EQUITY = (() => {
  const random = designRng(3);
  let y = 70;
  const curve: number[] = [];
  for (let i = 0; i <= 40; i++) {
    y = Math.max(8, Math.min(86, y - (random() - 0.38) * 7));
    curve.push(round((70 - y) / 2, 2));
  }
  return curve;
})();

export function mockStrategyResult(locale: Locale): StrategyResult {
  return {
    rules: STRATEGY_RULES.map(([kind, text]) => ({ kind, text: text[locale] })),
    stats: { trades: 214, winRatePct: 46, avgReturnPct: 3.1, maxDrawdownPct: -19, payoffRatio: 1.7 },
    equity: SAMPLE_EQUITY,
  };
}

export function mockHomeData(locale: Locale, now: Date): HomeData {
  return {
    generatedAt: now.getTime(),
    movers: mockMoversSnapshot(locale, now),
    votes: {
      polls: [
        // The draft's polls (XAAA, XBBB, XGGG, XDDD) under the board's tickers with the same prices.
        { symbol: "KRVX", price: 2.47, bulls: 819, bears: 385 },
        { symbol: "ZNTQ", price: 0.83, bulls: 353, bears: 509 },
        { symbol: "HDXN", price: 2.88, bulls: 302, bears: 228 },
        { symbol: "PXRB", price: 1.36, bulls: 101, bears: 187 },
      ],
      leaders: LEADERS.map(([user, calls, accuracyPct], i) => ({ rank: i + 1, user: user[locale], calls, accuracyPct })),
    },
    replay: {
      preview: { tradeDate: "2026-10-28", symbol: "XBBB", path: REPLAY_PATH, ignitionMinute: 115 },
      candidates: ["XBBB", "XAAA", "XGGG"],
      recent: [
        { tradeDate: "2026-10-28", symbol: "XBBB", pnlPct: 23.5 },
        { tradeDate: "2026-10-21", symbol: "XGGG", pnlPct: -8.0 },
      ],
    },
    onThisDay: {
      date: etWallClock(now).date,
      items: ON_THIS_DAY.map(([year, symbol, peakPct, summary, after30dPct]) => ({
        year,
        symbol,
        peakPct,
        summary: summary[locale],
        after30dPct,
      })),
    },
    stats: {
      "30d": mockInsights("30d", locale),
      "90d": mockInsights("90d", locale),
      "1y": mockInsights("1y", locale),
    },
    strategy: { description: STRATEGY_DESCRIPTION[locale], result: mockStrategyResult(locale) },
  };
}
