/**
 * The API's answers as the pages read them: the site's own fields added, and every value the pages
 * switch on checked, since a later version of the API may send values this site does not know yet.
 */
import type { Locale } from "@/i18n/routing";
import { decodeEntities } from "@/lib/entities";
import { filingItem } from "@/lib/filings";
import { TRADING_SESSIONS } from "@/lib/market/session";
import type { MoversDay, NewsDetail, StockChart, StockDetail, StockNewsItem, StockQuote } from "./types";
import type * as v1 from "./v1";

const STAGES = ["gapOpen", "continuing", "platform", "weakening", "secondWave", "notIgnited"] as const satisfies readonly v1.MoverStage[];
const IGNITION_KINDS = ["news", "breakout", "gap"] as const satisfies readonly v1.IgnitionKind[];
const MARKS = ["brokeDown", "gapped", "lowActivity"] as const satisfies readonly v1.MoverMark[];
const ACTION_KINDS = ["reverseSplit", "split", "symbolChange", "rename"] as const satisfies readonly v1.CorporateAction["kind"][];
const PRICE_KINDS = ["pre", "regular", "close"] as const satisfies readonly v1.PriceKind[];

/** The value if the pages know it, otherwise null. */
function known<T extends string>(values: readonly T[], value: unknown): T | null {
  return typeof value === "string" && (values as readonly string[]).includes(value) ? (value as T) : null;
}

/**
 * The quote, with the after-hours price beside a close. During the day it is today's so far (§5.1, since
 * 2026-12-08); an API from before then leaves `priceKind` out, its quotes all being from daily bars.
 */
function stockQuote(quote: v1.StockQuote): StockQuote {
  const priceKind = quote.priceKind === undefined ? "close" : known(PRICE_KINDS, quote.priceKind);
  const { afterHours } = quote;
  return {
    ...quote,
    priceKind,
    extended: priceKind === "close" && afterHours ? { session: "post", price: afterHours.price, changePct: afterHours.changePct } : null,
  };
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
    quote: quote ? stockQuote(quote) : null,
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

/**
 * A news item as the news list shows it: the Chinese title (English until translated), or the English
 * one on the English pages. From an API before §5.4 (2026-12-07), an item has no link and nothing to open.
 */
function newsItem({ id, publishedAt, title, titleEn, form, source, url, hasExcerpt }: v1.StockNewsItem, locale: Locale): StockNewsItem {
  return { id, publishedAt, title: locale === "en" ? titleEn : title, form, source, url: url ?? null, hasExcerpt: hasExcerpt === true };
}

/**
 * The length from which the start of a text was cut (§5.4): the API cuts at 2,000 characters and then
 * drops the space the cut leaves, so a cut one is usually 1,999 or 2,000 long.
 */
const EXCERPT_CUT = 1990;

/** A text's paragraphs: the translation's are separated by line breaks, usually two (§5.4). */
const paragraphsOf = (text: string) =>
  text
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph !== "");

/**
 * A news item's detail for the page (§5.4): the Chinese pages read the translation of the start of the
 * text while there is one, and the English otherwise; the English pages read the English. A cut
 * start, and its translation, which stops at the same place, end with an ellipsis. §5.4 says the text
 * is plain, but some filings' still has HTML entities ("&rsquo;", penny_mirror_backend #38): they are
 * decoded.
 */
export function newsDetailFromApi({ id, filingItems, excerpt, excerptZh }: v1.NewsDetailResponse, locale: Locale): NewsDetail {
  const translated = locale === "zh" && excerptZh?.trim() ? excerptZh : null;
  const paragraphs = excerpt ? paragraphsOf(decodeEntities(translated ?? excerpt)) : [];
  return {
    id,
    filingItems: filingItems?.length ? filingItems.map((line) => filingItem(line, locale)) : null,
    excerpt:
      excerpt && paragraphs.length > 0
        ? { paragraphs, language: translated ? "zh" : "en", truncated: excerpt.length >= EXCERPT_CUT }
        : null,
  };
}
