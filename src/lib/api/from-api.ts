/**
 * The API's answers as the pages read them: the site's own fields added, and every value the pages
 * switch on checked, since a later version of the API may send values this site does not know yet.
 */
import type { Locale } from "@/i18n/routing";
import { TRADING_SESSIONS } from "@/lib/market/session";
import type { MoversDay, StockChart, StockDetail, StockNewsItem } from "./types";
import type * as v1 from "./v1";

const STAGES = ["gapOpen", "continuing", "platform", "weakening", "secondWave", "notIgnited"] as const satisfies readonly v1.MoverStage[];
const IGNITION_KINDS = ["news", "breakout", "gap"] as const satisfies readonly v1.IgnitionKind[];
const MARKS = ["brokeDown", "gapped", "lowActivity"] as const satisfies readonly v1.MoverMark[];
const ACTION_KINDS = ["reverseSplit", "split", "symbolChange", "rename"] as const satisfies readonly v1.CorporateAction["kind"][];

/** The value if the pages know it, otherwise null. */
function known<T extends string>(values: readonly T[], value: unknown): T | null {
  return typeof value === "string" && (values as readonly string[]).includes(value) ? (value as T) : null;
}

/** A board row; the English pages show the news in English (`newsEn`). */
function moverRow(row: v1.MoverRow, locale: Locale): v1.MoverRow {
  return {
    ...row,
    news: locale === "en" ? (row.newsEn ?? row.news) : row.news,
    ignition: row.ignition ? { ...row.ignition, kind: known(IGNITION_KINDS, row.ignition.kind) } : null,
    trend: row.trend ?? [],
    stage: known(STAGES, row.stage),
    mark: known(MARKS, row.mark),
  };
}

/** GET /movers → the movers page's day. The API always sends all three boards; each is the response's trading day. */
export function moversDayFromApi(body: v1.MoversResponse, generatedAt: number, locale: Locale = "zh"): MoversDay {
  const boards = {} as MoversDay["boards"];
  for (const session of TRADING_SESSIONS) {
    const board = body.boards[session];
    boards[session] = { ...board, session, tradeDate: body.tradeDate, rows: board.rows.map((row) => moverRow(row, locale)) };
  }
  return { source: "api", generatedAt, tradeDate: body.tradeDate, asOf: body.asOf, boards };
}

/** A 1-day chart with nothing on it, for a stock the API has no chart for. */
export const EMPTY_DAY_CHART: StockChart = { range: "1d", intraday: true, previousClose: null, points: [], ignition: null };

/**
 * GET /stocks/{symbol} and its 1-day chart → the stock page. The API only has the day after the close,
 * so the close leads and the after-hours price, if any, sits next to it. The poll and the discussion
 * come from elsewhere (`social`).
 */
export function stockDetailFromApi(
  stock: v1.StockResponse,
  chart: v1.StockChartResponse | null,
  {
    generatedAt,
    fallbackTradeDate,
    social,
    fallbackChart = null,
    news = null,
    locale = "zh",
  }: {
    generatedAt: number;
    fallbackTradeDate: string;
    social: Pick<StockDetail, "poll" | "comments">;
    /** The chart to open on when the 1-day one (`chart`) has no points; see StockDetail.fallbackChart. */
    fallbackChart?: v1.StockChartResponse | null;
    /** GET /stocks/{symbol}/news (§5.3); null leaves the news section out, as when the API could not give it. */
    news?: v1.StockNewsResponse | null;
    locale?: Locale;
  },
): StockDetail {
  const { quote, ignition, formerSymbols, corporateActions, peers, ...profile } = stock;
  return {
    source: "api",
    generatedAt,
    tradeDate: quote?.tradeDate ?? fallbackTradeDate,
    profile,
    quote: quote
      ? {
          ...quote,
          priceKind: "close",
          extended: quote.afterHours ? { session: "post", price: quote.afterHours.price, changePct: quote.afterHours.changePct } : null,
        }
      : null,
    ignition: ignition ? { ...ignition, kind: known(IGNITION_KINDS, ignition.kind), stage: known(STAGES, ignition.stage) } : null,
    formerSymbols: formerSymbols ?? [],
    corporateActions: (corporateActions ?? []).filter((action) => known(ACTION_KINDS, action.kind) !== null),
    chart: chart ?? EMPTY_DAY_CHART,
    ...(fallbackChart ? { fallbackChart } : {}),
    // An API from before peers (§5.1) leaves them out; the page then leaves the section out too.
    ...(peers ? { peers } : {}),
    ...(news ? { news: news.items.map((item) => newsItem(item, locale)) } : {}),
    ...social,
  };
}

/** A news item as the news list shows it: the Chinese title (English until translated), or the English one on the English pages. */
function newsItem({ id, publishedAt, title, titleEn, form, source }: v1.StockNewsItem, locale: Locale): StockNewsItem {
  return { id, publishedAt, title: locale === "en" ? titleEn : title, form, source };
}
