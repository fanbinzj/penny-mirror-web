import { cacheLife } from "next/cache";
import type { Locale } from "@/i18n/routing";
import { latestTradeDate } from "@/lib/market/session";
import { apiOrigin, getV1 } from "./backend";
import { topTickers } from "./boards";
import { moversDayFromApi, stockDetailFromApi } from "./from-api";
import { featuredTickers, mockStockChart, mockStockComments, mockStockDetail, mockStockSocial } from "./mock/stock";
import type { CommentSort, StockChart, StockCommentsPage, StockDetail, StockRange } from "./types";
import type { MoversResponse, StockChartResponse, StockNewsResponse, StockResponse } from "./v1";

const stockPath = (symbol: string) => `/stocks/${encodeURIComponent(symbol)}`;

/**
 * Everything the stock page shows, refreshed about once a minute; null when there is no such stock.
 * When the API found the stock under a former symbol, `profile.symbol` is the current one (and there is no chart).
 */
export async function getStockDetail(locale: Locale, symbol: string): Promise<StockDetail | null> {
  "use cache";
  cacheLife("minutes");
  const now = new Date();
  const origin = apiOrigin();
  if (!origin) return mockStockDetail(symbol, locale, now);
  const stock = await getV1<StockResponse>(origin, stockPath(symbol));
  if (!stock) return null;
  const [charts, news] = await Promise.all([
    stock.symbol === symbol ? getOpeningCharts(origin, symbol) : { chart: null, fallbackChart: null },
    getStockNews(origin, stock.symbol),
  ]);
  return stockDetailFromApi(stock, charts.chart, {
    generatedAt: now.getTime(),
    fallbackTradeDate: latestTradeDate(now),
    fallbackChart: charts.fallbackChart,
    news,
    locale,
    // The API has no polls or discussion yet: they stay sample data.
    social: mockStockSocial(stock.symbol, locale, now),
  });
}

/**
 * The ranges to try, shortest first, when the 1-day chart has no points. 1m is the latest 21 daily
 * bars, so when even that is empty the longer ranges are too.
 */
const LONGER_RANGES = ["5d", "1m"] as const satisfies readonly StockRange[];

/**
 * The 1-day chart and, when it has no points, the shortest longer range that has some, for the page
 * to open on. A day's minute bars reach the database after the day (§7), and only for stocks the board
 * watched (§5.2), so the latest day's chart is often empty while the daily bars are already there.
 */
async function getOpeningCharts(origin: string, symbol: string) {
  const chartOf = (range: StockRange) => getV1<StockChartResponse>(origin, `${stockPath(symbol)}/chart`, { range });
  const chart = await chartOf("1d");
  if (chart?.points.length) return { chart, fallbackChart: null };
  for (const range of LONGER_RANGES) {
    const longer = await chartOf(range);
    if (longer?.points.length) return { chart, fallbackChart: longer };
  }
  return { chart, fallbackChart: null };
}

/**
 * The stock's news (§5.3), or null when the API cannot give it: the page then leaves the news section
 * out instead of failing, since the rest of the page does not depend on it.
 */
async function getStockNews(origin: string, symbol: string): Promise<StockNewsResponse | null> {
  try {
    return await getV1<StockNewsResponse>(origin, `${stockPath(symbol)}/news`);
  } catch (error) {
    console.error(`No news for ${symbol}:`, error instanceof Error ? error.message : error);
    return null;
  }
}

/** The price chart for a time range; null when there is no such stock. */
export async function getStockChart(locale: Locale, symbol: string, range: StockRange): Promise<StockChart | null> {
  "use cache";
  cacheLife("minutes");
  const origin = apiOrigin();
  if (!origin) return mockStockChart(symbol, range, locale, new Date());
  return getV1<StockChartResponse>(origin, `${stockPath(symbol)}/chart`, { range });
}

/** A page of the stock's discussion. Sample data until there is sign-in and an API to store comments. */
export async function getStockComments(
  locale: Locale,
  symbol: string,
  sort: CommentSort,
  cursor: string | null,
): Promise<StockCommentsPage> {
  "use cache";
  cacheLife("minutes");
  return mockStockComments(symbol, locale, sort, cursor, new Date());
}

/** Stocks whose pages are worth building ahead of time: the top of the latest boards. Never empty. */
export async function getFeaturedTickers(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  const origin = apiOrigin();
  if (!origin) return featuredTickers(new Date());
  const body = await getV1<MoversResponse>(origin, "/movers");
  const tickers = body ? topTickers(moversDayFromApi(body, Date.now())) : [];
  // With Cache Components a dynamic route must build at least one page.
  if (tickers.length === 0) throw new Error("The website API has no movers to build stock pages for");
  return tickers;
}
