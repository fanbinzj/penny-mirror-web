/**
 * Sample data for the home page, taken from the design draft (homepage_v2_tradingview_dark.dc.html).
 * Every ticker, company and number here is fictional. Replace with the backend API once it exists.
 */
import type { Locale } from "@/i18n/routing";
import { etWallClock, TRADING_SESSIONS, type TradingSession } from "@/lib/market/session";
import type {
  HomeData,
  MoverBoard,
  MoverRow,
  MoverStage,
  MoversSnapshot,
  StatInsight,
  StatsPeriod,
  StrategyResult,
  StrategyRuleKind,
} from "../types";
import { designRng } from "./design-rng";

type Text = Record<Locale, string>;

/** Public market data is shown at least 15 minutes late. */
const DATA_DELAY_MS = 15 * 60 * 1000;

const round = (value: number, digits: number) => Number(value.toFixed(digits));

const COMPANIES: Record<string, Text> = {
  XAAA: { zh: "示例生物科技", en: "Sample Biotech" },
  XBBB: { zh: "示例新能源", en: "Sample Clean Energy" },
  XCCC: { zh: "示例医疗器械", en: "Sample Medical Devices" },
  XDDD: { zh: "示例航运", en: "Sample Shipping" },
  XEEE: { zh: "示例软件", en: "Sample Software" },
  XFFF: { zh: "示例矿业", en: "Sample Mining" },
  XGGG: { zh: "示例电动车", en: "Sample EV" },
  XHHH: { zh: "示例制药", en: "Sample Pharma" },
  XIII: { zh: "示例零售", en: "Sample Retail" },
  XJJJ: { zh: "示例半导体", en: "Sample Semiconductor" },
  XKKK: { zh: "示例化工", en: "Sample Chemicals" },
  XQQQ: { zh: "示例航空", en: "Sample Airlines" },
  XRRR: { zh: "示例游戏", en: "Sample Gaming" },
  XSSS: { zh: "示例金融", en: "Sample Financial" },
  XTTT: { zh: "示例食品", en: "Sample Foods" },
  XUUU: { zh: "示例通信", en: "Sample Telecom" },
  XVVV: { zh: "示例 AI", en: "Sample AI" },
  XWWW: { zh: "示例保险", en: "Sample Insurance" },
  XYYY: { zh: "示例旅游", en: "Sample Travel" },
  XZZZ: { zh: "示例物流", en: "Sample Logistics" },
};

/** symbol, price, change %, relative volume, turnover (USD), first ignition ("HH:mm", "HH:mm ×n" or null), stage. */
type RowSeed = readonly [string, number, number, number, number, string | null, MoverStage];

const BOARDS: Record<TradingSession, { total: number; ignited: number; rows: readonly RowSeed[] }> = {
  pre: {
    total: 31,
    ignited: 18,
    rows: [
      ["XBBB", 0.83, 88.4, 24.0, 18.2e6, "04:00", "gapOpen"],
      ["XAAA", 1.92, 22.3, 41.5, 11.6e6, "06:56", "continuing"],
      ["XGGG", 2.41, 19.8, 12.2, 5.3e6, "04:00", "continuing"],
      ["XHHH", 1.55, 15.7, 8.1, 2.2e6, "04:34", "platform"],
      ["XCCC", 3.3, 12.4, 6.6, 3.9e6, "07:12", "weakening"],
      ["XJJJ", 4.8, 11.9, 3.1, 1.4e6, "07:03", "continuing"],
      ["XQQQ", 0.61, 10.2, 5.0, 0.9e6, "08:15", "platform"],
      ["XRRR", 1.07, 9.6, 4.4, 0.7e6, null, "notIgnited"],
      ["XSSS", 2.15, 8.8, 3.9, 0.6e6, "08:40", "weakening"],
      ["XTTT", 0.38, 8.1, 3.2, 0.4e6, null, "notIgnited"],
    ],
  },
  regular: {
    total: 79,
    ignited: 47,
    rows: [
      ["XAAA", 2.47, 57.3, 38.2, 84.1e6, "06:56", "weakening"],
      ["XBBB", 0.83, 53.1, 112.5, 142e6, "04:00", "gapOpen"],
      ["XCCC", 4.12, 49.9, 21.4, 36.5e6, "04:00", "continuing"],
      ["XDDD", 1.36, 48.2, 15.0, 12.2e6, "10:40", "platform"],
      ["XEEE", 3.05, 46.3, 9.8, 9.7e6, "08:30", "continuing"],
      ["XFFF", 0.47, 38.6, 7.2, 4.1e6, "14:40", "weakening"],
      ["XGGG", 2.88, 37.1, 18.9, 27.3e6, "04:00", "gapOpen"],
      ["XHHH", 1.92, 36.1, 6.4, 8.8e6, "04:34 ×2", "continuing"],
      ["XIII", 0.29, 34.9, 4.1, 2.6e6, null, "notIgnited"],
      ["XJJJ", 5.61, 30.9, 3.3, 6.0e6, "07:03 ×2", "continuing"],
    ],
  },
  post: {
    total: 22,
    ignited: 9,
    rows: [
      ["XUUU", 1.24, 41.0, 19.5, 6.8e6, "16:05", "continuing"],
      ["XAAA", 2.71, 9.7, 7.3, 3.1e6, "06:56", "platform"],
      ["XVVV", 3.62, 18.2, 11.0, 4.4e6, "16:32", "continuing"],
      ["XWWW", 0.92, 14.5, 6.1, 1.2e6, "17:10", "weakening"],
      ["XFFF", 0.51, 8.5, 2.8, 0.8e6, "14:40", "platform"],
      ["XYYY", 2.04, 7.9, 2.5, 0.5e6, null, "notIgnited"],
      ["XZZZ", 1.66, 7.1, 2.2, 0.4e6, "16:48", "weakening"],
      ["XCCC", 4.3, 4.4, 1.9, 1.0e6, "04:00", "platform"],
      ["XKKK", 0.73, 4.1, 1.7, 0.3e6, null, "notIgnited"],
      ["XEEE", 3.12, 2.3, 1.4, 0.6e6, "08:30", "platform"],
    ],
  },
};

/** Sparklines walked exactly as the draft walks them: one generator across the boards, in order. */
const SPARKLINES = (() => {
  const random = designRng(7);
  const lines = {} as Record<TradingSession, number[][]>;
  for (const session of TRADING_SESSIONS) {
    lines[session] = BOARDS[session].rows.map(([, price, changePct]) => {
      const steps = [0];
      for (let i = 1; i < 24; i++) {
        steps.push(steps[i - 1] + (random() - 0.42) * 6 + (i === 6 ? changePct * 0.4 : 0));
      }
      const previousClose = price / (1 + changePct / 100);
      return steps.map((step) => round(previousClose * (1 + step / 100), 4));
    });
  }
  return lines;
})();

function parseIgnition(text: string | null): MoverRow["ignition"] {
  if (!text) return null;
  const [time, count] = text.split(" ×");
  return { time, count: count ? Number(count) : 1 };
}

export function mockMoversSnapshot(locale: Locale, now: Date): MoversSnapshot {
  const asOf = new Date(now.getTime() - DATA_DELAY_MS);
  const tradeDate = etWallClock(asOf).date;
  const boards = {} as Record<TradingSession, MoverBoard>;
  for (const session of TRADING_SESSIONS) {
    const { total, ignited, rows } = BOARDS[session];
    boards[session] = {
      session,
      tradeDate,
      total,
      ignited,
      rows: rows.map(([symbol, price, changePct, relVolume, turnoverUsd, ignition, stage], i) => ({
        symbol,
        name: COMPANIES[symbol][locale],
        price,
        changePct,
        relVolume,
        turnoverUsd,
        ignition: parseIgnition(ignition),
        stage,
        sparkline: SPARKLINES[session][i],
      })),
    };
  }
  return { asOf: asOf.toISOString(), boards };
}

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
        { symbol: "XAAA", price: 2.47, bulls: 819, bears: 385 },
        { symbol: "XBBB", price: 0.83, bulls: 353, bears: 509 },
        { symbol: "XGGG", price: 2.88, bulls: 302, bears: 228 },
        { symbol: "XDDD", price: 1.36, bulls: 101, bears: 187 },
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
