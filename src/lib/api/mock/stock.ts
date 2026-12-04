/**
 * Sample stock pages. KRVX follows the design canvas 妖镜 首页与个股页 v2 (board 个股页, Stock.dc.html,
 * drawn for "XAAA", the same stock under its old ticker); every other ticker gets generated data that
 * agrees with its rows on the movers boards. Every company and number is fictional.
 * Replace with the backend API once it exists.
 */
import type { Locale } from "@/i18n/routing";
import { addDays, previousTradingDay, tradingDaysUntil } from "@/lib/market/calendar";
import {
  etInstant,
  etWallClock,
  latestTradeDate,
  marketPhase,
  sessionHours,
  type TradingSession,
} from "@/lib/market/session";
import type {
  CommentSort,
  CorporateAction,
  DilutionRisk,
  EarningsQuarter,
  FilingForm,
  MoverDetail,
  Stance,
  StockChart,
  StockChartPoint,
  StockComment,
  StockCommentsPage,
  StockDetail,
  StockDilution,
  StockEarnings,
  StockNewsItem,
  StockPeer,
  StockRange,
} from "../types";
import { normalizeTicker } from "@/lib/tickers";
import { companyFor, sectorGroup, sectorName, type Company } from "./companies";
import { DATA_DELAY_MS, findOnLatestBoards, minutesOf, mockMoversDay } from "./movers";
import { round, roundPrice, seededRandom, type Random } from "./random";

type Text = Record<Locale, string>;

export const COMMENTS_PAGE_SIZE = 4;

const MINUTE = 60;
const BAR_MINUTES = 5;

// ── The day's prices ────────────────────────────────────────────────────────

/** Prices that pin down a stock's day: what the movers boards say, or generated for a quiet stock. */
interface DayPlan {
  previousClose: number;
  pre: { price: number; high: number; changePct: number; volume: number };
  regular: { price: number; high: number; low: number; changePct: number; volume: number; turnover: number; relativeVolume: number };
  post: { price: number; high: number; changePct: number; volume: number } | null;
  ignition: { session: TradingSession; minute: number; row: MoverDetail } | null;
}

function planDay(symbol: string, company: Company, rows: Partial<Record<TradingSession, MoverDetail>>): DayPlan {
  const random = seededRandom(`day:${symbol}`);
  const { pre: preRow, regular: regularRow, post: postRow } = rows;

  // The regular board defines the day; a stock only seen after hours gets a modest regular session.
  const regularPrice =
    regularRow?.price ?? (postRow ? roundPrice(postRow.price / (1 + postRow.changePct / 100)) : roundPrice(Math.exp(random.between(Math.log(0.3), Math.log(8)))));
  const regularChange = regularRow?.changePct ?? round(postRow ? random.between(1, 12) : random.between(-9, 9), 1);
  const previousClose = roundPrice(regularPrice / (1 + regularChange / 100));
  const regularHigh = regularRow
    ? roundPrice(previousClose * (1 + regularRow.highPct / 100))
    : roundPrice(Math.max(regularPrice, previousClose) * (1 + random.between(0.01, 0.06)));

  // A pre-market row only counts if it is about the same previous close.
  const preUsable = preRow && Math.abs(preRow.price / (1 + preRow.changePct / 100) - previousClose) / previousClose < 0.03;
  const preChange = preUsable ? preRow.changePct : round(regularChange * random.between(0.05, 0.4), 1);
  const prePrice = preUsable ? preRow.price : roundPrice(previousClose * (1 + preChange / 100));
  const preHigh = preUsable
    ? roundPrice(previousClose * (1 + preRow.highPct / 100))
    : roundPrice(Math.max(prePrice, previousClose) * (1 + random.between(0.005, 0.03)));

  let post: DayPlan["post"] = null;
  if (postRow) {
    post = {
      price: postRow.price,
      high: roundPrice(regularPrice * (1 + postRow.highPct / 100)),
      changePct: postRow.changePct,
      volume: postRow.volume,
    };
  } else if (random.chance(0.6)) {
    // Most stocks trade a little after hours too.
    const price = roundPrice(regularPrice * (1 + random.between(-0.02, 0.02)));
    post = {
      price,
      high: roundPrice(Math.max(price, regularPrice) * 1.01),
      changePct: round((price / regularPrice - 1) * 100, 1),
      volume: Math.round(company.avgVolume30d * random.between(0.02, 0.08)),
    };
  }

  const regularVolume = regularRow?.volume ?? Math.round(company.avgVolume30d * random.between(0.6, 2.2));
  const ignitionRow = regularRow?.ignition ? regularRow : preRow?.ignition ? preRow : postRow?.ignition ? postRow : null;
  let ignition: DayPlan["ignition"] = null;
  if (ignitionRow?.ignition) {
    const minute = minutesOf(ignitionRow.ignition.time);
    const session: TradingSession = minute < 570 ? "pre" : minute < 960 ? "regular" : "post";
    ignition = { session, minute, row: ignitionRow };
  }

  return {
    previousClose,
    pre: {
      price: prePrice,
      high: Math.max(preHigh, prePrice, previousClose),
      changePct: preChange,
      volume: preRow?.volume ?? Math.round(company.avgVolume30d * random.between(0.05, 0.3)),
    },
    regular: {
      price: regularPrice,
      high: Math.max(regularHigh, regularPrice),
      low: roundPrice(Math.min(regularPrice, prePrice, previousClose) * random.between(0.95, 0.995)),
      changePct: regularChange,
      volume: regularVolume,
      turnover: regularRow?.turnover ?? Math.round(regularVolume * (regularPrice + previousClose) / 2),
      relativeVolume: regularRow?.relativeVolume ?? round(regularVolume / company.avgVolume30d, 1),
    },
    post,
    ignition,
  };
}

/** A minute → price path through key points, with noise that never touches the key points themselves. */
function walkThrough(random: Random, keys: readonly (readonly [number, number])[], step: number, noise: number) {
  const points: { minute: number; price: number }[] = [];
  for (let k = 0; k < keys.length - 1; k++) {
    const [m0, p0] = keys[k];
    const [m1, p1] = keys[k + 1];
    for (let m = m0; m < m1; m += step) {
      const t = (m - m0) / (m1 - m0);
      const wobble = t === 0 ? 0 : random.normal() * noise * Math.max(p0, p1);
      points.push({ minute: m, price: Math.max(0.0001, p0 + (p1 - p0) * t + wobble) });
    }
  }
  const [lastMinute, lastPrice] = keys[keys.length - 1];
  points.push({ minute: lastMinute, price: lastPrice });
  return points;
}

/** Seconds for a New York wall-clock time read as UTC, as the chart expects. */
function wallClockSeconds(isoDate: string, minute: number): number {
  return Date.UTC(Number(isoDate.slice(0, 4)), Number(isoDate.slice(5, 7)) - 1, Number(isoDate.slice(8, 10))) / 1000 + minute * MINUTE;
}

/**
 * The trading day in 5-minute points from 04:00, up to `untilMinute`. The running session's path is
 * eased so its last point is the session's latest price.
 */
function intradayPath(symbol: string, plan: DayPlan, tradeDate: string, untilMinute: number) {
  const random = seededRandom(`intraday:${symbol}`);
  const pre = sessionHours("pre", tradeDate);
  const regular = sessionHours("regular", tradeDate);
  const post = sessionHours("post", tradeDate);
  const ignitionMinute = plan.ignition?.minute;

  const preIgnition = ignitionMinute !== undefined && ignitionMinute < regular.open ? ignitionMinute : null;
  const preKeys: [number, number][] = preIgnition !== null
    ? [
        [pre.open, plan.previousClose],
        [Math.max(pre.open + BAR_MINUTES, preIgnition - BAR_MINUTES), plan.previousClose * 1.01],
        [Math.min(preIgnition + 20, regular.open - 20), plan.pre.high],
        [regular.open - BAR_MINUTES, plan.pre.price],
      ]
    : [
        [pre.open, plan.previousClose],
        [pre.open + 150, plan.pre.high],
        [regular.open - BAR_MINUTES, plan.pre.price],
      ];

  const regularIgnition = ignitionMinute !== undefined && ignitionMinute >= regular.open && ignitionMinute < regular.close ? ignitionMinute : null;
  const peak = regularIgnition !== null ? Math.min(regularIgnition + 25, regular.close - 30) : regular.open + 25;
  const regularKeys: [number, number][] = [
    [regular.open, plan.pre.price],
    ...(regularIgnition !== null ? [[Math.max(regular.open + BAR_MINUTES, regularIgnition - BAR_MINUTES), (plan.pre.price + plan.previousClose) / 2] as [number, number]] : []),
    [peak, plan.regular.high],
    [peak + 45, (plan.regular.high + plan.regular.price) / 2],
    [Math.max(peak + 50, regular.close - 90), plan.regular.low + (plan.regular.price - plan.regular.low) * 0.6],
    [regular.close - BAR_MINUTES, plan.regular.price],
  ];

  const postKeys: [number, number][] = plan.post
    ? [
        [post.open, plan.regular.price],
        [post.open + 40, plan.post.high],
        [post.close - BAR_MINUTES, plan.post.price],
      ]
    : [];

  const segments = [
    { keys: preKeys, end: plan.pre.price, open: pre.open, high: plan.pre.high },
    { keys: regularKeys, end: plan.regular.price, open: regular.open, high: plan.regular.high },
    ...(plan.post ? [{ keys: postKeys, end: plan.post.price, open: post.open, high: plan.post.high }] : []),
  ];

  const points: { minute: number; price: number }[] = [];
  for (const segment of segments) {
    if (segment.open > untilMinute) break;
    // Keys sit on the 5-minute grid and must be increasing, even on early-close days.
    const keys = segment.keys
      .map(([m, p]): [number, number] => [Math.round(m / BAR_MINUTES) * BAR_MINUTES, p])
      .filter(([m], i, all) => i === 0 || m > all[i - 1][0]);
    // Noise never takes a session above the high the board reports.
    let path = walkThrough(random, keys, BAR_MINUTES, 0.012)
      .filter((p) => p.minute <= untilMinute)
      .map((p) => ({ ...p, price: Math.min(p.price, segment.high) }));
    const last = path[path.length - 1];
    if (last.minute < keys[keys.length - 1][0]) {
      // The session is still running: after the last key point already reached, head for the latest price.
      const anchor = keys.filter(([m]) => m <= untilMinute).at(-1)![0];
      const span = last.minute - anchor;
      path = path.map((p) =>
        p.minute <= anchor && span > 0
          ? p
          : { ...p, price: span > 0 ? p.price + ((segment.end - last.price) * (p.minute - anchor)) / span : segment.end },
      );
    }
    points.push(...path);
  }

  const totalVolume = plan.pre.volume + plan.regular.volume + (plan.post?.volume ?? 0);
  const weights = points.map((p, i) => {
    const nearIgnition = ignitionMinute !== undefined && Math.abs(p.minute - ignitionMinute) <= 15 ? 6 : 1;
    const atOpen = p.minute >= regular.open && p.minute < regular.open + 15 ? 3 : 1;
    const session = p.minute < regular.open ? 0.25 : p.minute < regular.close ? 1 : 0.15;
    const move = i === 0 ? 0 : Math.abs(p.price - points[i - 1].price) / points[i - 1].price;
    return session * nearIgnition * atOpen * (0.4 + random.next()) * (1 + move * 40);
  });
  const weightSum = weights.reduce((a, b) => a + b, 0) || 1;
  return points.map((p, i) => ({ ...p, volume: Math.round((totalVolume * weights[i]) / weightSum) }));
}

/** Daily closes before `lastDay`, ending at `lastClose`, oldest first. Prices are split-adjusted. */
function dailyHistory(symbol: string, days: string[], lastClose: number, company: Company) {
  const random = seededRandom(`daily:${symbol}`);
  const closes = [lastClose];
  for (let i = days.length - 2; i >= 0; i--) {
    // Going back in time: small caps drift down on average, so the past is higher.
    const shock = random.chance(0.03) ? random.between(0.3, 1.2) * (random.chance(0.5) ? 1 : -0.5) : 0;
    const change = 0.004 + random.normal() * 0.055 - shock;
    closes.push(Math.max(0.01, closes[closes.length - 1] / Math.exp(-change)));
  }
  closes.reverse();
  return days.map((day, i) => ({
    day,
    price: roundPrice(closes[i]),
    volume: Math.round(company.avgVolume30d * Math.exp(random.normal() * 0.6) * (random.chance(0.05) ? random.between(4, 15) : 1)),
  }));
}

const dateSeconds = (isoDate: string) => Date.UTC(Number(isoDate.slice(0, 4)), Number(isoDate.slice(5, 7)) - 1, Number(isoDate.slice(8, 10))) / 1000;

const RANGE_DAYS: Record<Exclude<StockRange, "1d" | "5d" | "all">, number> = { "1m": 21, "6m": 126, "1y": 252 };

interface StockDay {
  symbol: string;
  company: Company;
  plan: DayPlan;
  tradeDate: string;
  /** Minute of the trading day the delayed data reaches. */
  untilMinute: number;
}

function stockDay(symbol: string, locale: Locale, now: Date): StockDay {
  const company = companyFor(symbol);
  const rows = findOnLatestBoards(symbol, locale, now);
  const plan = planDay(symbol, company, rows);
  const tradeDate = latestTradeDate(now);
  const asOf = new Date(now.getTime() - DATA_DELAY_MS);
  const clock = etWallClock(asOf);
  const dayEnd = sessionHours("post", tradeDate).close;
  const untilMinute = clock.date === tradeDate ? Math.min(Math.max(clock.minutes, 4 * 60 + BAR_MINUTES), dayEnd) : dayEnd;
  return { symbol, company, plan, tradeDate, untilMinute };
}

function chartFor(day: StockDay, range: StockRange): StockChart {
  const { symbol, plan, tradeDate, untilMinute, company } = day;
  const today = intradayPath(symbol, plan, tradeDate, untilMinute);

  if (range === "1d") {
    const ignition = plan.ignition && plan.ignition.minute <= untilMinute ? plan.ignition : null;
    return {
      range,
      intraday: true,
      points: today.map((p) => ({ time: wallClockSeconds(tradeDate, p.minute), price: roundPrice(p.price), volume: p.volume })),
      ignition: ignition
        ? { time: wallClockSeconds(tradeDate, Math.floor(ignition.minute / BAR_MINUTES) * BAR_MINUTES), clock: ignition.row.ignition!.time }
        : null,
      previousClose: plan.previousClose,
    };
  }

  if (range === "5d") {
    const days = tradingDaysUntil(tradeDate, 5);
    // The four days before today, ending at the previous close.
    const history = dailyHistory(symbol, days.slice(0, -1), plan.previousClose, company);
    const points: StockChartPoint[] = [];
    days.slice(0, -1).forEach((day, d) => {
      const random = seededRandom(`5d:${symbol}:${day}`);
      const open = d === 0 ? history[0].price * 1.02 : history[d - 1].price;
      const close = history[d].price;
      const keys: [number, number][] = [
        [4 * 60, open],
        [4 * 60 + random.int(200, 500), Math.max(open, close) * random.between(1.0, 1.12)],
        [19 * 60 + 30, close],
      ];
      for (const p of walkThrough(random, keys, 30, 0.015)) {
        points.push({ time: wallClockSeconds(day, p.minute), price: roundPrice(p.price), volume: Math.round(history[d].volume / 32) });
      }
    });
    for (let i = 0; i < today.length; i += 6) {
      const bucket = today.slice(i, i + 6);
      points.push({
        time: wallClockSeconds(tradeDate, bucket[0].minute),
        price: roundPrice(bucket[bucket.length - 1].price),
        volume: bucket.reduce((sum, p) => sum + p.volume, 0),
      });
    }
    return { range, intraday: true, points, ignition: null, previousClose: null };
  }

  const lastPrice = today[today.length - 1].price;
  const todayVolume = today.reduce((sum, p) => sum + p.volume, 0);
  if (range === "all") {
    // Weekly closes over five years.
    const weeks = 260;
    const random = seededRandom(`weekly:${symbol}`);
    const closes = [lastPrice];
    for (let i = 1; i < weeks; i++) closes.push(closes[i - 1] * Math.exp(0.012 + random.normal() * 0.12));
    closes.reverse();
    return {
      range,
      intraday: false,
      points: closes.map((price, i) => ({
        time: dateSeconds(addDays(tradeDate, -7 * (weeks - 1 - i))),
        price: roundPrice(price),
        volume: Math.round(company.avgVolume30d * 5 * Math.exp(random.normal() * 0.7)),
      })),
      ignition: null,
      previousClose: null,
    };
  }

  const days = tradingDaysUntil(tradeDate, RANGE_DAYS[range]);
  const history = dailyHistory(symbol, tradingDaysUntil(previousTradingDay(tradeDate), RANGE_DAYS["1y"]), plan.previousClose, company).slice(-(days.length - 1));
  return {
    range,
    intraday: false,
    points: [
      ...history.map((d) => ({ time: dateSeconds(d.day), price: d.price, volume: d.volume })),
      { time: dateSeconds(tradeDate), price: roundPrice(lastPrice), volume: todayVolume },
    ],
    ignition: null,
    previousClose: null,
  };
}

/** The chart for one time range. */
export function mockStockChart(symbol: string, range: StockRange, locale: Locale, now: Date): StockChart {
  return chartFor(stockDay(symbol, locale, now), range);
}

// ── Featured stock: the design's KRVX ───────────────────────────────────────

interface Featured {
  formerSymbols: string[];
  corporateActions: CorporateAction[];
  earnings: StockEarnings;
  dilution: StockDilution;
  poll: StockDetail["poll"];
  commentTotal: number;
  /** [clock "HH:mm" today, or a date], form, source key, title. */
  news: readonly (readonly [string, FilingForm | null, SourceKey, Text])[];
  comments: readonly (readonly [Stance, number, number, number, Text])[];
}

type SourceKey = "sec" | "wire" | "editors";

const SOURCES: Record<SourceKey, Text> = {
  sec: { zh: "SEC EDGAR", en: "SEC EDGAR" },
  wire: { zh: "海港通讯社", en: "Harbor Wire" },
  editors: { zh: "妖镜编辑部", en: "Yaojing editors" },
};

const FEATURED: Record<string, Featured> = {
  KRVX: {
    formerSymbols: ["ORVB"],
    corporateActions: [
      { date: "2026-10-28", kind: "reverseSplit", ratio: 20, fromSymbol: null, toSymbol: null, closeBefore: 0.07, openAfter: 1.38, after30dPct: -18.0 },
      { date: "2025-06-12", kind: "rename", ratio: null, fromSymbol: "ORVB", toSymbol: "KRVX", closeBefore: null, openAfter: null, after30dPct: null },
      { date: "2024-11-04", kind: "reverseSplit", ratio: 10, fromSymbol: null, toSymbol: null, closeBefore: 0.11, openAfter: 1.02, after30dPct: -46.1 },
    ],
    earnings: {
      next: { date: "2027-03-18", timing: "post", estimated: true },
      quarters: [
        { quarter: "2026 Q3", revenue: 400_000, netIncome: -6_800_000, cash: 9_200_000, runwayMonths: 4 },
        { quarter: "2026 Q2", revenue: 300_000, netIncome: -7_100_000, cash: 15_600_000, runwayMonths: 7 },
        { quarter: "2026 Q1", revenue: 500_000, netIncome: -6_200_000, cash: 11_000_000, runwayMonths: 5 },
        { quarter: "2025 Q4", revenue: 200_000, netIncome: -5_900_000, cash: 6_400_000, runwayMonths: 3 },
      ],
    },
    dilution: {
      risk: "high",
      shelf: { total: 50_000_000, remaining: 38_000_000 },
      atm: { active: true, lastUsed: "2026-10-24" },
      warrants: { shares: 2_400_000, strike: 1.8 },
      authorizedUnissued: 93_100_000,
    },
    poll: { bulls: 819, bears: 385, yesterday: { upSharePct: 68, actualPct: -12.4 } },
    commentTotal: 326,
    news: [
      ["06:45", "8-K", "sec", { zh: "Kravix 与 AI 制药公司达成联合开发协议", en: "Kravix agrees to co-develop drugs with an AI biotech" }],
      ["06:52", null, "wire", { zh: "Kravix：KRV-201 二期临床中期数据达到主要终点", en: "Kravix: KRV-201 phase 2 interim data meet the primary endpoint" }],
      ["2026-10-30", null, "editors", { zh: "Kravix 1:20 合股生效后首周走势回顾", en: "Kravix's first week after its 1:20 reverse split" }],
      ["2026-10-24", "424B5", "sec", { zh: "Kravix 提交 450 万美元注册直接发行招股补充文件", en: "Kravix files a prospectus supplement for a $4.5 million registered direct offering" }],
      ["2026-10-21", "8-K", "sec", { zh: "股东大会批准反向拆股授权", en: "Shareholders approve a reverse split authorization" }],
      ["2026-09-30", "S-3", "sec", { zh: "提交 S-3 货架注册，额度 5,000 万美元", en: "Files a $50 million S-3 shelf registration" }],
      ["2026-11-13", "10-Q", "sec", { zh: "提交 2026 年第三季度 10-Q：现金 920 万美元", en: "Files its Q3 2026 10-Q: $9.2 million in cash" }],
      ["2025-06-12", "8-K", "sec", { zh: "公司更名为 Kravix Therapeutics，代码由 ORVB 改为 KRVX", en: "Renamed Kravix Therapeutics; ticker changes from ORVB to KRVX" }],
    ],
    // stance, minutes ago, accuracy %, likes, text
    comments: [
      ["bull", 3, 64, 18, { zh: "点火后回踩没破 2.40，量还在，等 VWAP 上方再看。", en: "Held 2.40 on the pullback after ignition and volume is still there; waiting for it to get back above VWAP." }],
      ["bear", 9, 58, 31, { zh: "上周刚做完 424B5 增发，现金只够四个月，冲高大概率有人出货。", en: "They just did a 424B5 offering and cash lasts four months; someone will sell into any spike." }],
      ["neutral", 22, 51, 12, { zh: "流通盘只有 6.2M，合股后第一次放量，波动会很大，仓位小一点。", en: "The float is only 6.2M and this is the first big volume since the split; expect wild swings, size down." }],
      ["bull", 41, 70, 9, { zh: "AI 合作是实打实的 8-K，不是 PR 稿。", en: "The AI deal is a real 8-K, not just a press release." }],
    ],
  },
};

// ── Generated stock pages ───────────────────────────────────────────────────

const GENERIC_STORIES: readonly (readonly [FilingForm | null, SourceKey, Text])[] = [
  ["10-Q", "sec", { zh: "提交季度报告 10-Q", en: "Files its quarterly report (10-Q)" }],
  ["8-K", "sec", { zh: "8-K：董事会成员变动", en: "8-K: board of directors changes" }],
  [null, "wire", { zh: "公司将参加年度小盘股投资者大会", en: "The company will present at an annual small-cap investor conference" }],
  ["S-3", "sec", { zh: "提交 S-3 货架注册", en: "Files an S-3 shelf registration" }],
  [null, "editors", { zh: "近期走势回顾：成交量明显放大", en: "Recent trading: volume has picked up sharply" }],
  ["8-K", "sec", { zh: "8-K：签订新的商业合作协议", en: "8-K: enters a new commercial agreement" }],
  ["424B5", "sec", { zh: "提交招股补充文件，拟增发普通股", en: "Files a prospectus supplement to sell common stock" }],
  [null, "wire", { zh: "公司发布致股东信，介绍新一年计划", en: "Letter to shareholders outlines the year ahead" }],
];

const GENERIC_COMMENTS: readonly (readonly [Stance, Text])[] = [
  ["bull", { zh: "量比起来了，回踩不破前高就继续拿着。", en: "Relative volume is up; holding as long as the pullback stays above the prior high." }],
  ["bear", { zh: "货架注册还在，涨多了小心增发砸盘。", en: "The shelf is still open; careful, they can sell stock into strength." }],
  ["neutral", { zh: "先观察开盘半小时，不追高。", en: "Watching the first half hour; not chasing." }],
  ["bull", { zh: "这家公司的新闻是实打实的 8-K，比纯 PR 靠谱。", en: "The news is an actual 8-K, more solid than a press release." }],
  ["bear", { zh: "流通盘这么小，跌起来也很快，止损要设好。", en: "With a float this small it falls fast too; set your stop." }],
  ["neutral", { zh: "成交额还不够大，等放量确认。", en: "Dollar volume is still thin; waiting for volume to confirm." }],
  ["bull", { zh: "盘前就有人抢筹，今天可能有第二波。", en: "Buyers were in early pre-market; there may be a second wave today." }],
  ["bear", { zh: "上次点火后第二天就回吐了大半，别恋战。", en: "Last time it gave back most of the move the next day; don't overstay." }],
  ["neutral", { zh: "合股后的票波动大，仓位控制最重要。", en: "Stocks after a reverse split swing hard; position size matters most." }],
  ["bull", { zh: "空头比例不低，有轧空的可能。", en: "Short interest is high; a squeeze is possible." }],
];

function generatedFeatured(symbol: string, plan: DayPlan, tradeDate: string): Featured {
  const random = seededRandom(`featured:${symbol}`);
  const corporateActions: CorporateAction[] = [];
  if (random.chance(0.5)) {
    const ratio = random.pick([5, 10, 15, 20, 25]);
    const closeBefore = round(random.between(0.05, 0.4), 2);
    corporateActions.push({
      date: addDays(tradeDate, -random.int(20, 400)),
      kind: "reverseSplit",
      ratio,
      fromSymbol: null,
      toSymbol: null,
      closeBefore,
      openAfter: round(closeBefore * ratio * random.between(0.85, 1.05), 2),
      after30dPct: round(random.between(-70, 15), 1),
    });
  }
  const formerSymbols: string[] = [];
  if (random.chance(0.3)) {
    const former = `${symbol.slice(0, 2)}${random.pick(["Q", "X", "B", "L"])}${random.pick(["A", "N", "T", "S"])}`;
    if (former !== symbol) {
      formerSymbols.push(former);
      corporateActions.push({
        date: addDays(tradeDate, -random.int(60, 700)),
        kind: "rename",
        ratio: null,
        fromSymbol: former,
        toSymbol: symbol,
        closeBefore: null,
        openAfter: null,
        after30dPct: null,
      });
    }
  }
  corporateActions.sort((a, b) => b.date.localeCompare(a.date));

  const quarters: EarningsQuarter[] = ["2026 Q3", "2026 Q2", "2026 Q1", "2025 Q4"].map((quarter) => {
    const revenue = Math.round(random.between(0.1, 6) * 10) / 10 * 1_000_000;
    const profitable = random.chance(0.12);
    const netIncome = (profitable ? 1 : -1) * Math.round(random.between(0.3, 8) * 10) / 10 * 1_000_000;
    const cash = Math.round(random.between(1, 30) * 10) / 10 * 1_000_000;
    return {
      quarter,
      revenue,
      netIncome,
      cash,
      runwayMonths: netIncome < 0 ? Math.max(1, Math.round(cash / (-netIncome / 3))) : null,
    };
  });

  const shelfTotal = random.chance(0.6) ? random.pick([25, 50, 75, 100]) * 1_000_000 : null;
  const atmActive = shelfTotal !== null && random.chance(0.6);
  const risk: DilutionRisk = atmActive && quarters[0].runwayMonths !== null && quarters[0].runwayMonths < 6 ? "high" : shelfTotal ? "medium" : "low";
  const bulls = random.int(40, 900);

  const stories = [...GENERIC_STORIES].sort(() => random.next() - 0.5).slice(0, random.int(3, 6));
  let date = tradeDate;
  const news: Featured["news"] = stories.map(([form, source, title]) => {
    date = addDays(date, -random.int(3, 40));
    return [date, form, source, title] as const;
  });
  const commentTotal = random.int(6, 140);
  return {
    formerSymbols,
    corporateActions,
    earnings: { next: { date: addDays(tradeDate, random.int(20, 100)), timing: random.chance(0.5) ? "pre" : "post", estimated: true }, quarters },
    dilution: {
      risk,
      shelf: shelfTotal ? { total: shelfTotal, remaining: Math.round(shelfTotal * random.between(0.3, 1) / 100_000) * 100_000 } : null,
      atm: { active: atmActive, lastUsed: atmActive ? addDays(tradeDate, -random.int(3, 60)) : null },
      warrants: random.chance(0.6) ? { shares: Math.round(random.between(0.3, 6) * 10) / 10 * 1_000_000, strike: round(plan.previousClose * random.between(0.8, 2.5), 2) } : null,
      authorizedUnissued: Math.round(random.between(20, 200) * 10) / 10 * 1_000_000,
    },
    poll: { bulls, bears: random.int(40, 900), yesterday: random.chance(0.7) ? { upSharePct: random.int(30, 80), actualPct: round(random.between(-25, 25), 1) } : null },
    commentTotal,
    news,
    comments: [],
  };
}

// ── Assembling the page ─────────────────────────────────────────────────────

function newsItems(symbol: string, featured: Featured, tradeDate: string, locale: Locale, boardHeadline: { text: string; minute: number } | null): StockNewsItem[] {
  const items: StockNewsItem[] = featured.news.map(([when, form, source, title], i) => ({
    id: `${symbol}-n${i}`,
    publishedAt: (when.includes(":") ? etInstant(tradeDate, minutesOf(when)) : etInstant(when, 8 * 60)).toISOString(),
    title: title[locale],
    form,
    source: SOURCES[source][locale],
  }));
  // A generated page leads with the headline that put the stock on today's board.
  if (boardHeadline && !(symbol in FEATURED)) {
    items.unshift({
      id: `${symbol}-board`,
      publishedAt: etInstant(tradeDate, boardHeadline.minute).toISOString(),
      title: boardHeadline.text,
      form: null,
      source: SOURCES.wire[locale],
    });
  }
  return items.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

const AUTHORS: Text[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((letter) => ({ zh: `[用户 ${letter}]`, en: `[User ${letter}]` }));

/** Every comment on a stock, newest first. */
function allComments(symbol: string, featured: Featured, locale: Locale, now: Date): StockComment[] {
  const random = seededRandom(`comments:${symbol}`);
  const comments: StockComment[] = featured.comments.map(([stance, minutesAgo, accuracyPct, likes, text], i) => ({
    id: `${symbol}-c${i}`,
    author: AUTHORS[i][locale],
    stance,
    postedAt: new Date(now.getTime() - minutesAgo * 60_000).toISOString(),
    accuracyPct,
    text: text[locale],
    likes,
  }));
  let minutesAgo = featured.comments.at(-1)?.[1] ?? 0;
  for (let i = comments.length; i < featured.commentTotal; i++) {
    minutesAgo += random.int(4, 90);
    const [stance, text] = random.pick(GENERIC_COMMENTS);
    comments.push({
      id: `${symbol}-c${i}`,
      author: AUTHORS[(i * 7) % AUTHORS.length][locale],
      stance,
      postedAt: new Date(now.getTime() - minutesAgo * 60_000).toISOString(),
      accuracyPct: random.int(38, 82),
      text: text[locale],
      likes: Math.floor(Math.pow(random.next(), 3) * 60),
    });
  }
  return comments;
}

/** One page of comments, newest or most liked first; `cursor` is the offset handed back by the previous page. */
export function mockStockComments(symbol: string, locale: Locale, sort: CommentSort, cursor: string | null, now: Date): StockCommentsPage {
  const day = stockDay(symbol, locale, now);
  const featured = FEATURED[symbol] ?? generatedFeatured(symbol, day.plan, day.tradeDate);
  const comments = allComments(symbol, featured, locale, now);
  if (sort === "top") comments.sort((a, b) => b.likes - a.likes || b.postedAt.localeCompare(a.postedAt));
  const offset = Math.max(0, Number(cursor ?? 0) || 0);
  const page = comments.slice(offset, offset + COMMENTS_PAGE_SIZE);
  const next = offset + COMMENTS_PAGE_SIZE;
  return { total: comments.length, comments: page, nextCursor: next < comments.length ? String(next) : null };
}

function peersOf(symbol: string, company: Company, locale: Locale, now: Date): StockPeer[] {
  const day = mockMoversDay(locale, now)!;
  const group = sectorGroup(company.sector);
  const random = seededRandom(`peers:${symbol}`);
  const seen = new Set([symbol]);
  const peers: StockPeer[] = [];
  for (const row of [...day.boards.regular.rows, ...day.boards.post.rows, ...day.boards.pre.rows]) {
    if (peers.length === 3) break;
    if (seen.has(row.symbol) || sectorGroup(companyFor(row.symbol).sector) !== group) continue;
    seen.add(row.symbol);
    peers.push({ symbol: row.symbol, name: row.name, price: row.price, changePct: row.changePct });
  }
  // Fill up with a quiet stock or two from the same corner of the market.
  while (peers.length < 3) {
    const peerSymbol = `${String.fromCharCode(65 + random.int(0, 25))}${symbol.slice(1, 3)}${String.fromCharCode(65 + random.int(0, 25))}`;
    if (seen.has(peerSymbol)) continue;
    seen.add(peerSymbol);
    const peerDay = stockDay(peerSymbol, locale, now);
    peers.push({ symbol: peerSymbol, name: peerDay.company.name, price: peerDay.plan.regular.price, changePct: peerDay.plan.regular.changePct });
  }
  return peers;
}

/** Everything the stock page shows, or null for something that is not a ticker. */
export function mockStockDetail(rawSymbol: string, locale: Locale, now: Date): StockDetail | null {
  const symbol = normalizeTicker(rawSymbol);
  if (!symbol) return null;
  const day = stockDay(symbol, locale, now);
  const { company, plan, tradeDate } = day;
  const featured = FEATURED[symbol] ?? generatedFeatured(symbol, plan, tradeDate);
  const rows = findOnLatestBoards(symbol, locale, now);

  // Which price leads depends on where the (delayed) trading day is.
  const asOf = new Date(now.getTime() - DATA_DELAY_MS);
  const phase = etWallClock(asOf).date === tradeDate ? marketPhase(asOf) : "closed";
  const pre = phase === "pre";
  const headline = pre ? plan.pre : plan.regular;
  const price = headline.price;
  const change = round(price - plan.previousClose, price < 1 ? 4 : 2);
  const extended: StockDetail["quote"]["extended"] =
    phase === "regular"
      ? { session: "pre", price: plan.pre.price, changePct: plan.pre.changePct }
      : (phase === "post" || phase === "closed") && plan.post
        ? { session: "post", price: plan.post.price, changePct: plan.post.changePct }
        : null;

  const chart = chartFor(day, "1d");
  const regularHours = sessionHours("regular", tradeDate);
  const regularPoints = chart.points.filter((p) => {
    const minute = (p.time / MINUTE) % 1440;
    return minute >= regularHours.open && minute < regularHours.close;
  });
  const sessionPoints = pre ? chart.points : regularPoints;
  const volume = pre ? plan.pre.volume : plan.regular.volume;

  const yearChart = chartFor(day, "1y");
  const yearPrices = [...yearChart.points.map((p) => p.price), plan.regular.high, plan.regular.low];
  const ignitionRow = plan.ignition?.row;
  const boardRow = rows.regular ?? rows.pre ?? rows.post;

  return {
    generatedAt: now.getTime(),
    tradeDate,
    profile: {
      symbol,
      name: company.name,
      exchange: company.exchange,
      listing: company.listing,
      sector: sectorName(company.sector, locale),
      marketCap: Math.round(price * company.sharesOutstanding),
      float: company.float,
      sharesOutstanding: company.sharesOutstanding,
      shortInterestPct: company.shortInterestPct,
      institutionalPct: company.institutionalPct,
      avgVolume30d: company.avgVolume30d,
      week52: { low: roundPrice(Math.min(...yearPrices)), high: roundPrice(Math.max(...yearPrices)) },
    },
    quote: {
      price,
      priceKind: pre ? "pre" : phase === "regular" ? "regular" : "close",
      change,
      changePct: headline.changePct,
      extended,
      // High and low as far as the delayed chart has got, so the two always agree.
      open: sessionPoints[0]?.price ?? plan.pre.price,
      high: sessionPoints.length ? Math.max(...sessionPoints.map((p) => p.price)) : price,
      low: sessionPoints.length ? Math.min(...sessionPoints.map((p) => p.price)) : price,
      previousClose: plan.previousClose,
      volume,
      turnover: pre ? Math.round(volume * price) : plan.regular.turnover,
      relativeVolume: pre ? (rows.pre?.relativeVolume ?? round(volume / company.avgVolume30d, 1)) : plan.regular.relativeVolume,
      turnoverRatePct: Math.round((volume / company.float) * 100),
      asOf: asOf.toISOString(),
    },
    ignition: ignitionRow?.ignition ? { kind: ignitionRow.ignition.kind, time: ignitionRow.ignition.time, stage: ignitionRow.stage } : null,
    formerSymbols: featured.formerSymbols,
    chart,
    news: newsItems(symbol, featured, tradeDate, locale, boardRow ? { text: boardRow.news, minute: plan.ignition?.minute ?? minutesOf(boardRow.foundAt) } : null),
    corporateActions: featured.corporateActions,
    earnings: featured.earnings,
    dilution: featured.dilution,
    peers: peersOf(symbol, company, locale, now),
    poll: featured.poll,
    comments: mockStockComments(symbol, locale, "latest", null, now),
  };
}

/** The tickers worth prerendering: everything in the top ten of the latest boards. */
export function featuredTickers(now: Date): string[] {
  const day = mockMoversDay("zh", now)!;
  return [...new Set(Object.values(day.boards).flatMap((board) => board.rows.slice(0, 10).map((row) => row.symbol)))];
}
