/**
 * Sample data for the home page, taken from the design canvas 妖镜 首页与个股页 v2 (board 首页 · 上一版, Main-prev.dc.html).
 * Every ticker, company and number here is fictional. Replace with the backend API once it exists.
 */
import type { Locale } from "@/i18n/routing";
import { etWallClock, TRADING_SESSIONS, type TradingSession } from "@/lib/market/session";
import type {
  HomeData,
  IgnitionKind,
  MoverBoard,
  MoverMark,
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

/** The draft's headlines, with English versions. */
const NEWS = {
  zentiqDrones: {
    zh: "Zentiq 宣布与国防承包商签署无人机芯片合作备忘录",
    en: "Zentiq signs a drone-chip memorandum with a defense contractor",
  },
  kravixAi: { zh: "Kravix 与 AI 制药公司达成联合开发协议（8-K）", en: "Kravix agrees to co-develop drugs with an AI biotech (8-K)" },
  hadexMerger: {
    zh: "借壳完成，更名 Hadex Nexus AI 并转型算力业务",
    en: "Reverse merger closes; renamed Hadex Nexus AI and moving into compute",
  },
  brqlEarnings: { zh: "Q3 营收同比翻倍，上调全年指引", en: "Q3 revenue doubles year over year; full-year guidance raised" },
  pxrbFastTrack: { zh: "候选药物获 FDA 快速通道认定", en: "Drug candidate gets FDA Fast Track designation" },
  cxtaBreakout: { zh: "无新闻，量比 18 倍突破前高", en: "No news; breaks the prior high on 18× relative volume" },
  velnSupply: { zh: "8-K：与大型零售商签订三年供货协议", en: "8-K: three-year supply agreement with a major retailer" },
  nrfeNotice: { zh: "收到纳斯达克最低股价合规通知", en: "Receives a Nasdaq minimum bid price notice" },
  nrfeRebound: { zh: "收到纳斯达克最低股价合规通知后反弹", en: "Rebounds after a Nasdaq minimum bid price notice" },
  tqrsSplit: { zh: "无新闻，1:20 合股后第 3 天", en: "No news; day 3 after a 1:20 reverse split" },
  molaCrypto: { zh: "昨晚更名 Mola Crypto，宣布配置数字资产", en: "Renamed Mola Crypto last night; plans to hold digital assets" },
  lumqEarnings: {
    zh: "盘后发布财报：首次实现季度盈利，订单积压创新高",
    en: "After-hours results: first quarterly profit and a record order backlog",
  },
  voxaCloud: { zh: "盘后宣布与云服务商签订多年期合同", en: "Announces a multi-year cloud contract after hours" },
  wrdnInsider: { zh: "8-K：CEO 公开市场增持 50 万股", en: "8-K: CEO buys 500,000 shares on the open market" },
  kravixAfterHours: {
    zh: "日内妖股盘后续航，公司确认无未披露信息",
    en: "The day's runner keeps going after hours; the company says nothing is undisclosed",
  },
  ytrvSplit: { zh: "宣布 1:10 反向拆股将于下周生效", en: "Announces a 1:10 reverse split, effective next week" },
  zlogBuyback: { zh: "董事会批准 1,000 万美元股票回购", en: "Board approves a $10 million share buyback" },
  kemxOffering: { zh: "提交 S-1，拟发行最多 2,000 万美元普通股", en: "Files an S-1 to sell up to $20 million of common stock" },
} satisfies Record<string, Text>;

/**
 * symbol, price, change %, high %, ignition ("kind HH:mm", "kind HH:mm ×n" or null), news score,
 * found at (HH:mm:ss), stage, mark, headline.
 */
type RowSeed = readonly [
  string,
  number,
  number,
  number,
  string | null,
  number,
  string,
  MoverStage,
  MoverMark | null,
  keyof typeof NEWS,
];

const BOARDS: Record<TradingSession, { total: number; ignited: number; rows: readonly RowSeed[] }> = {
  pre: {
    total: 31,
    ignited: 18,
    rows: [
      ["ZNTQ", 0.83, 88.4, 112.0, "gap 04:00", 3, "04:01:12", "gapOpen", null, "zentiqDrones"],
      ["KRVX", 1.92, 22.3, 31.8, "news 06:56 ×3", 4, "06:57:40", "continuing", null, "kravixAi"],
      ["HDXN", 2.41, 19.8, 26.0, "breakout 04:00", 2, "04:02:03", "continuing", null, "hadexMerger"],
      ["BRQL", 1.55, 15.7, 22.4, "news 04:34 ×2", 5, "04:35:20", "platform", "lowActivity", "brqlEarnings"],
      ["PXRB", 3.3, 12.4, 20.1, "news 07:12", 4, "07:13:05", "weakening", "brokeDown", "pxrbFastTrack"],
      ["CXTA", 4.8, 11.9, 13.0, "breakout 07:03", 0, "07:04:44", "continuing", null, "cxtaBreakout"],
      ["VELN", 0.61, 10.2, 15.5, "news 08:15", 2, "08:16:02", "platform", null, "velnSupply"],
      ["NRFE", 1.07, 9.6, 9.9, null, -1, "08:52:31", "notIgnited", null, "nrfeNotice"],
      ["TQRS", 2.15, 8.8, 14.2, "breakout 08:40", 0, "08:41:18", "weakening", "gapped", "tqrsSplit"],
      ["MOLA", 0.38, 8.1, 8.4, null, 3, "09:05:09", "notIgnited", null, "molaCrypto"],
    ],
  },
  regular: {
    total: 79,
    ignited: 47,
    rows: [
      ["KRVX", 2.47, 57.3, 257.9, "news 06:56 ×3", 4, "09:31:05", "weakening", "brokeDown", "kravixAi"],
      ["ZNTQ", 0.83, 53.1, 666.2, "gap 04:00", 3, "09:31:03", "gapOpen", null, "zentiqDrones"],
      ["MOLA", 4.12, 49.9, 102.7, "news 04:00", 3, "09:31:04", "continuing", null, "molaCrypto"],
      ["PXRB", 1.36, 48.2, 86.2, "news 10:40", 4, "10:42:03", "platform", null, "pxrbFastTrack"],
      ["VELN", 3.05, 46.3, 46.6, "news 08:30 ×2", 2, "09:31:05", "continuing", null, "velnSupply"],
      ["TQRS", 0.47, 38.6, 38.6, "breakout 14:40", 0, "14:41:12", "weakening", "brokeDown", "tqrsSplit"],
      ["HDXN", 2.88, 37.1, 68.5, "gap 04:00", 2, "09:31:03", "gapOpen", null, "hadexMerger"],
      ["BRQL", 1.92, 36.1, 61.9, "news 04:34 ×2", 5, "09:31:05", "continuing", null, "brqlEarnings"],
      ["CXTA", 0.29, 35.6, 37.9, "breakout 09:02", 0, "10:18:51", "secondWave", "lowActivity", "cxtaBreakout"],
      ["NRFE", 5.61, 34.9, 80.5, null, -1, "09:31:05", "notIgnited", null, "nrfeRebound"],
    ],
  },
  post: {
    total: 22,
    ignited: 9,
    rows: [
      ["LUMQ", 1.24, 41.0, 52.3, "news 16:05", 5, "16:06:22", "continuing", null, "lumqEarnings"],
      ["VOXA", 3.62, 18.2, 24.0, "news 16:32 ×2", 4, "16:33:10", "continuing", null, "voxaCloud"],
      ["WRDN", 0.92, 14.5, 21.7, "news 17:10", 3, "17:11:48", "weakening", "gapped", "wrdnInsider"],
      ["KRVX", 2.71, 9.7, 12.1, "news 06:56 ×3", 4, "16:00:40", "platform", null, "kravixAfterHours"],
      ["TQRS", 0.51, 8.5, 9.0, "breakout 14:40", 0, "16:02:15", "platform", null, "tqrsSplit"],
      ["YTRV", 2.04, 7.9, 8.2, null, 1, "17:40:02", "notIgnited", null, "ytrvSplit"],
      ["ZLOG", 1.66, 7.1, 11.6, "news 16:48", 2, "16:49:30", "weakening", "brokeDown", "zlogBuyback"],
      ["MOLA", 4.3, 4.4, 6.0, "news 04:00", 3, "16:01:05", "platform", null, "molaCrypto"],
      ["KEMX", 0.73, 4.1, 4.5, null, -2, "18:20:44", "notIgnited", null, "kemxOffering"],
      ["VELN", 3.12, 2.3, 3.0, "news 08:30 ×2", 2, "16:03:10", "platform", null, "velnSupply"],
    ],
  },
};

function parseIgnition(text: string | null): MoverRow["ignition"] {
  if (!text) return null;
  const [kind, time, times] = text.split(" ");
  return { kind: kind as IgnitionKind, time, count: times ? Number(times.slice(1)) : 1 };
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
      rows: rows.map(([symbol, price, changePct, highPct, ignition, newsScore, foundAt, stage, mark, news], i) => ({
        rank: i + 1,
        symbol,
        price,
        changePct,
        highPct,
        ignition: parseIgnition(ignition),
        newsScore,
        foundAt,
        stage,
        mark,
        news: NEWS[news][locale],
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
