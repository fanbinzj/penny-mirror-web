import { cacheLife } from "next/cache";
import type { Locale } from "@/i18n/routing";
import { featuredTickers, mockStockChart, mockStockComments, mockStockDetail } from "./mock/stock";
import type { CommentSort, StockChart, StockCommentsPage, StockDetail, StockRange } from "./types";

/** Everything the stock page shows, refreshed about once a minute; null when the symbol is not a stock. */
export async function getStockDetail(locale: Locale, symbol: string): Promise<StockDetail | null> {
  "use cache";
  cacheLife("minutes");
  return mockStockDetail(symbol, locale, new Date());
}

/** The price chart for a time range. */
export async function getStockChart(locale: Locale, symbol: string, range: StockRange): Promise<StockChart> {
  "use cache";
  cacheLife("minutes");
  return mockStockChart(symbol, range, locale, new Date());
}

/** A page of the stock's discussion. */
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

/** Stocks whose pages are worth building ahead of time: today's top movers. */
export async function getFeaturedTickers(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  return featuredTickers(new Date());
}
