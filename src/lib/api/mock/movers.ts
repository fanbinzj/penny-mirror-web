/**
 * Sample movers boards. The top ten of each session are the design canvas 妖镜 首页与个股页 v2
 * (board 首页 · 上一版, Main-prev.dc.html), with relative volume, volume and turnover from its 异动榜 board;
 * the rest of each board, and the boards of earlier days, are generated. Every ticker, company and
 * number is fictional. Replace with the backend API once it exists.
 */
import type { Locale } from "@/i18n/routing";
import { isTradingDay, previousTradingDay } from "@/lib/market/calendar";
import {
  etInstant,
  etWallClock,
  formatEtIso,
  latestTradeDate,
  marketPhase,
  sessionHours,
  TRADING_SESSIONS,
  type TradingSession,
} from "@/lib/market/session";
import { topOfBoards } from "../boards";
import type { IgnitionKind, MoverBoard, MoverMark, MoverRow, MoverStage, MoversDay, MoversSnapshot } from "../types";
import { companyFor } from "./companies";
import { round, roundPrice, seededRandom, type Random } from "./random";

type Text = Record<Locale, string>;

/** Public market data is shown at least 15 minutes late. */
export const DATA_DELAY_MS = 15 * 60 * 1000;

/** How far back the movers page's date picker goes. */
export const HISTORY_DAYS = 365;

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


const M = 1_000_000;

/** Relative volume, volume and turnover of the top ten, by position, from the draft's 异动榜 board. */
const TOP_DETAIL: Record<TradingSession, readonly (readonly [number, number, number])[]> = {
  pre: [
    [24.0, 21.9 * M, 18.2 * M], [41.5, 6.0 * M, 11.6 * M], [12.2, 2.2 * M, 5.3 * M], [8.1, 1.4 * M, 2.2 * M],
    [6.6, 1.2 * M, 3.9 * M], [3.1, 0.3 * M, 1.4 * M], [5.0, 1.5 * M, 0.9 * M], [4.4, 0.7 * M, 0.7 * M],
    [3.9, 0.3 * M, 0.6 * M], [3.2, 1.1 * M, 0.4 * M],
  ],
  regular: [
    [38.2, 34.1 * M, 84.1 * M], [112.5, 171 * M, 142 * M], [21.4, 8.9 * M, 36.5 * M], [15.0, 9.0 * M, 12.2 * M],
    [9.8, 3.2 * M, 9.7 * M], [7.2, 8.7 * M, 4.1 * M], [18.9, 9.5 * M, 27.3 * M], [6.4, 4.6 * M, 8.8 * M],
    [4.1, 9.0 * M, 2.6 * M], [3.3, 1.1 * M, 6.0 * M],
  ],
  post: [
    [19.5, 5.5 * M, 6.8 * M], [11.0, 1.2 * M, 4.4 * M], [6.1, 1.3 * M, 1.2 * M], [7.3, 1.1 * M, 3.1 * M],
    [2.8, 1.6 * M, 0.8 * M], [2.5, 0.2 * M, 0.5 * M], [2.2, 0.2 * M, 0.4 * M], [1.9, 0.2 * M, 1.0 * M],
    [1.7, 0.4 * M, 0.3 * M], [1.4, 0.2 * M, 0.6 * M],
  ],
};

/** Headlines for generated rows; none names a company, so any row can carry one. */
const GENERIC_NEWS: readonly { text: Text; score: number }[] = [
  { text: { zh: "无新闻", en: "No news" }, score: 0 },
  { text: { zh: "无新闻，社交媒体热议", en: "No news; trending on social media" }, score: 0 },
  { text: { zh: "提交 10-Q 季度报告，亏损收窄", en: "Files its 10-Q; the loss narrows" }, score: 1 },
  { text: { zh: "与行业伙伴签署合作备忘录", en: "Signs a memorandum of understanding with an industry partner" }, score: 2 },
  { text: { zh: "获得政府合同，金额未披露", en: "Wins a government contract; terms not disclosed" }, score: 3 },
  { text: { zh: "宣布股票回购计划", en: "Announces a share buyback plan" }, score: 2 },
  { text: { zh: "收到纳斯达克最低股价合规通知", en: "Receives a Nasdaq minimum bid price notice" }, score: -1 },
  { text: { zh: "提交 S-3 货架注册", en: "Files an S-3 shelf registration" }, score: -2 },
  { text: { zh: "宣布 1:15 反向拆股", en: "Announces a 1:15 reverse split" }, score: -1 },
  { text: { zh: "8-K：完成私募融资", en: "8-K: closes a private placement" }, score: -2 },
  { text: { zh: "宣布进军 AI 业务", en: "Announces a move into AI" }, score: 2 },
  { text: { zh: "月度运营数据：收入环比增长", en: "Monthly update: revenue up from the prior month" }, score: 2 },
  { text: { zh: "签订分销协议，进入新市场", en: "Signs a distribution deal for a new market" }, score: 2 },
  { text: { zh: "获得新专利授权", en: "Granted a new patent" }, score: 1 },
  { text: { zh: "高管公开市场增持", en: "Executives buy shares on the open market" }, score: 2 },
  { text: { zh: "CFO 辞职，公司称与财务无关", en: "CFO resigns; the company says it is unrelated to its finances" }, score: -1 },
];

const BREAKOUT_NEWS: Text = { zh: "无新闻，放量突破前高", en: "No news; breaks the prior high on heavy volume" };

/** How a generated board is shaped: its size, share that ignited, and the change at the top and bottom. */
const GENERATED_SHAPE: Record<TradingSession, { total: [number, number]; top: [number, number]; floor: number }> = {
  pre: { total: [20, 40], top: [40, 130], floor: 3 },
  regular: { total: [50, 90], top: [60, 220], floor: 10 },
  post: { total: [12, 30], top: [18, 60], floor: 1 },
};

const pad = (n: number) => String(n).padStart(2, "0");
const clockOf = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
const minutesOf = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3, 5));

/** A New York wall-clock reading ("HH:mm" or "HH:mm:ss") on a trading date, as the API writes instants. */
function etAt(tradeDate: string, clock: string): string {
  const seconds = clock.length > 5 ? Number(clock.slice(6, 8)) : 0;
  return formatEtIso(new Date(etInstant(tradeDate, minutesOf(clock)).getTime() + seconds * 1000));
}

function parseIgnition(text: string | null, tradeDate: string): MoverRow["ignition"] {
  if (!text) return null;
  const [kind, time, times] = text.split(" ");
  return { at: etAt(tradeDate, time), count: times ? Number(times.slice(1)) : 1, kind: kind as IgnitionKind };
}

/** A sample row: unlike the API's, its numbers and labels are never missing. */
export interface SampleRow extends MoverRow {
  price: number;
  previousClose: number;
  changePct: number;
  highPct: number;
  volume: number;
  turnover: number;
  relativeVolume: number;
  float: number;
  stage: MoverStage;
  news: string;
  newsEn: string;
  newsScore: number;
}

/** The price through the session: from the session's reference price up to the high, then to the last price. */
function sessionTrend(random: Random, price: number, changePct: number, highPct: number): number[] {
  const reference = price / (1 + changePct / 100);
  const points = 24;
  const peak = random.int(3, 15);
  const values: number[] = [];
  for (let i = 0; i < points; i++) {
    const pct =
      i <= peak
        ? (highPct * i) / peak
        : highPct + ((changePct - highPct) * (i - peak)) / (points - 1 - peak);
    const wobble = i === 0 || i === peak || i === points - 1 ? 0 : random.normal() * Math.max(1, highPct) * 0.05;
    values.push(Math.max(0.0001, reference * (1 + (pct + wobble) / 100)));
  }
  return values.map((v) => round(v, 4));
}

function sampleTopRows(session: TradingSession, tradeDate: string, locale: Locale): SampleRow[] {
  return BOARDS[session].rows.map(
    ([symbol, price, changePct, highPct, ignition, newsScore, foundAt, stage, mark, news], i) => {
      const [relativeVolume, volume, turnover] = TOP_DETAIL[session][i];
      const company = companyFor(symbol);
      return {
        rank: i + 1,
        symbol,
        name: company.name,
        price,
        previousClose: roundPrice(price / (1 + changePct / 100)),
        changePct,
        highPct,
        volume,
        turnover,
        relativeVolume,
        foundAt: etAt(tradeDate, foundAt),
        ignition: parseIgnition(ignition, tradeDate),
        trend: sessionTrend(seededRandom(`trend:${session}:${symbol}`), price, changePct, highPct),
        stage,
        mark,
        float: company.float,
        news: NEWS[news][locale],
        newsEn: NEWS[news].en,
        newsScore,
      };
    },
  );
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function generatedSymbol(random: Random, taken: Set<string>): string {
  for (;;) {
    const symbol = Array.from({ length: 4 }, () => random.pick(LETTERS.split(""))).join("");
    if (!taken.has(symbol) && /[AEIOUY]/.test(symbol)) {
      taken.add(symbol);
      return symbol;
    }
  }
}

const STAGES_IGNITED: readonly MoverStage[] = [
  "continuing", "continuing", "continuing", "weakening", "weakening", "platform", "platform", "secondWave",
];

/** A random HH:mm:ss within [from, to) minutes. */
function clockBetween(random: Random, from: number, to: number): string {
  return `${clockOf(random.int(from, to - 1))}:${pad(random.int(0, 59))}`;
}

/**
 * Generated rows from rank `startRank` to `total`, with changes falling from `fromPct` to `floorPct`
 * and `ignitedNeeded` of them ignited.
 */
function generatedRows(
  session: TradingSession,
  tradeDate: string,
  locale: Locale,
  random: Random,
  { startRank, total, fromPct, floorPct, ignitedNeeded, taken }: {
    startRank: number;
    total: number;
    fromPct: number;
    floorPct: number;
    ignitedNeeded: number;
    taken: Set<string>;
  },
): SampleRow[] {
  const count = total - startRank + 1;
  if (count <= 0) return [];
  const hours = sessionHours(session, tradeDate);
  const regular = sessionHours("regular", tradeDate);
  // Spread the ignitions over the rows at random, exactly `ignitedNeeded` of them.
  const ignitedFlags = Array.from({ length: count }, (_, i) => i < ignitedNeeded);
  for (let i = ignitedFlags.length - 1; i > 0; i--) {
    const j = random.int(0, i);
    [ignitedFlags[i], ignitedFlags[j]] = [ignitedFlags[j], ignitedFlags[i]];
  }

  const rows = ignitedFlags.map((ignited, i): SampleRow => {
    const progress = count === 1 ? 1 : i / (count - 1);
    const changePct = round(fromPct - (fromPct - floorPct) * Math.pow(progress, 0.8) - random.between(0, 0.4), 1);
    const highPct = round(changePct * (1 + (random.chance(0.4) ? random.between(0.3, 1.6) : random.between(0, 0.15))), 1);
    const symbol = generatedSymbol(random, taken);
    const company = companyFor(symbol);
    const price = roundPrice(Math.exp(random.between(Math.log(0.18), Math.log(9))));

    let ignition: MoverRow["ignition"] = null;
    let stage: MoverStage = "notIgnited";
    let foundAt: string;
    let news = random.pick(GENERIC_NEWS);
    if (ignited) {
      const kind: IgnitionKind = session === "pre" && random.chance(0.2) ? "gap" : random.chance(0.6) ? "news" : "breakout";
      // Regular and after-hours boards often carry a stock that ignited in an earlier session.
      const earlier = session !== "pre" && random.chance(0.4);
      const window = earlier
        ? session === "regular"
          ? sessionHours("pre", tradeDate)
          : regular
        : hours;
      const minute = kind === "gap" ? 4 * 60 : random.int(window.open, window.close - 10);
      ignition = { at: etAt(tradeDate, clockOf(minute)), count: random.chance(0.2) ? 2 : 1, kind };
      stage = kind === "gap" ? "gapOpen" : random.pick(STAGES_IGNITED);
      foundAt = earlier ? clockBetween(random, hours.open, hours.open + 3) : `${clockOf(Math.min(minute + 1, hours.close - 1))}:${pad(random.int(0, 59))}`;
      if (kind === "breakout") news = { text: BREAKOUT_NEWS, score: 0 };
      else if (news.score === 0) news = random.pick(GENERIC_NEWS.filter((n) => n.score > 0));
    } else {
      foundAt = clockBetween(random, hours.open, hours.close);
    }

    const sessionWeight = session === "regular" ? 1 : session === "pre" ? 0.35 : 0.2;
    const relativeVolume = round(Math.max(1.1, (14 - 12 * progress) * random.between(0.5, 1.3)), 1);
    const volume = Math.round(relativeVolume * company.avgVolume30d * sessionWeight * random.between(0.6, 1.2));
    const turnover = Math.round(volume * price * random.between(0.8, 1));
    const trend = sessionTrend(random, price, changePct, highPct);
    return {
      rank: 0,
      symbol,
      name: company.name,
      price,
      previousClose: roundPrice(price / (1 + changePct / 100)),
      changePct,
      highPct,
      volume,
      turnover,
      relativeVolume,
      foundAt: etAt(tradeDate, foundAt),
      ignition,
      trend,
      stage,
      mark:
        stage === "weakening" && random.chance(0.4)
          ? "brokeDown"
          : random.chance(0.08)
            ? random.pick<MoverMark>(["gapped", "lowActivity"])
            : null,
      float: company.float,
      news: news.text[locale],
      newsEn: news.text.en,
      newsScore: news.score,
    };
  });
  // The jitter can swap neighbours; a board is always in order of change.
  return rows
    .sort((a, b) => b.changePct - a.changePct)
    .map((row, i) => ({ ...row, rank: startRank + i }));
}

/** One of the design's boards, with its generated tail. */
function sampleBoard(session: TradingSession, tradeDate: string, locale: Locale): MoverBoard {
  const { total, ignited } = BOARDS[session];
  const top = sampleTopRows(session, tradeDate, locale);
  const last = top[top.length - 1];
  const tail = generatedRows(session, tradeDate, locale, seededRandom(`sample:${session}`), {
    startRank: top.length + 1,
    total,
    fromPct: last.changePct - 0.3,
    floorPct: GENERATED_SHAPE[session].floor,
    ignitedNeeded: ignited - top.filter((row) => row.ignition).length,
    taken: new Set(Object.values(BOARDS).flatMap((board) => board.rows.map((row) => row[0]))),
  });
  return { session, tradeDate, total, ignited, rows: [...top, ...tail] };
}

/** A whole generated board for an earlier day. */
function generatedBoard(session: TradingSession, tradeDate: string, locale: Locale): MoverBoard {
  const random = seededRandom(`board:${tradeDate}:${session}`);
  const shape = GENERATED_SHAPE[session];
  const total = random.int(...shape.total);
  const ignited = Math.round(total * random.between(0.45, 0.65));
  const rows = generatedRows(session, tradeDate, locale, random, {
    startRank: 1,
    total,
    fromPct: round(random.between(...shape.top), 1),
    floorPct: shape.floor,
    ignitedNeeded: ignited,
    taken: new Set(),
  });
  return { session, tradeDate, total, ignited, rows };
}

/** Whether a session of the latest trading day has opened by `now`. */
function sessionStarted(session: TradingSession, latest: string, now: Date): boolean {
  if (etWallClock(now).date !== latest) return true;
  const phase = marketPhase(now);
  if (phase === "closed") return true;
  return TRADING_SESSIONS.indexOf(session) <= TRADING_SESSIONS.indexOf(phase);
}

/** The first day of the sample history. */
function earliestTradeDate(now: Date): string {
  return new Date(now.getTime() - HISTORY_DAYS * 86_400_000).toISOString().slice(0, 10);
}

/** Whether `date` can be asked for: a trading day within the history window, not after the latest board. */
export function isAvailableTradeDate(date: string, now: Date): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && isTradingDay(date) && date <= latestTradeDate(now) && date >= earliestTradeDate(now);
}

/** The trading days that have boards, newest first, as GET /api/v1/movers/dates lists them. */
export function mockMoversDates(now: Date): string[] {
  const earliest = earliestTradeDate(now);
  const dates: string[] = [];
  for (let date = latestTradeDate(now); date >= earliest; date = previousTradingDay(date)) dates.push(date);
  return dates;
}

/**
 * Every row of a trading day's three boards: the latest day when `date` is omitted.
 * The latest day shows the design's boards; a session that has not opened yet shows the previous
 * trading day's final board, as the home page does. Returns null for a date that is not available.
 */
export function mockMoversDay(locale: Locale, now: Date, date?: string): MoversDay | null {
  const latest = latestTradeDate(now);
  const tradeDate = date ?? latest;
  if (!isAvailableTradeDate(tradeDate, now)) return null;
  const previous = previousTradingDay(latest);
  const boards = {} as MoversDay["boards"];
  for (const session of TRADING_SESSIONS) {
    const started = sessionStarted(session, latest, now);
    if (tradeDate === latest) {
      boards[session] = sampleBoard(session, started ? latest : previous, locale);
    } else if (tradeDate === previous && !started) {
      boards[session] = sampleBoard(session, previous, locale);
    } else {
      boards[session] = generatedBoard(session, tradeDate, locale);
    }
  }
  const asOf =
    tradeDate === latest
      ? new Date(now.getTime() - DATA_DELAY_MS)
      : etInstant(tradeDate, sessionHours("post", tradeDate).close);
  return { source: "sample", generatedAt: now.getTime(), tradeDate, asOf: formatEtIso(asOf), boards };
}

/** The top of each board, for the home page. */
export function mockMoversSnapshot(locale: Locale, now: Date): MoversSnapshot {
  return topOfBoards(mockMoversDay(locale, now)!);
}

/** Where a symbol sits on the latest day's boards, by session. */
export function findOnLatestBoards(symbol: string, locale: Locale, now: Date): Partial<Record<TradingSession, SampleRow>> {
  const day = mockMoversDay(locale, now)!;
  const found: Partial<Record<TradingSession, SampleRow>> = {};
  for (const session of TRADING_SESSIONS) {
    const row = day.boards[session].rows.find((r) => r.symbol === symbol);
    if (row) found[session] = row as SampleRow;
  }
  return found;
}

export { etAt, minutesOf };
