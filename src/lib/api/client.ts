/** Browser-side calls to the site's own /api routes, used through TanStack Query. */
import type { Locale } from "@/i18n/routing";
import type {
  CommentSort,
  MoversDay,
  MoversSnapshot,
  NewsDetail,
  StockChart,
  StockCommentsPage,
  StockRange,
  StrategyResult,
} from "./types";

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) throw new Error(`${response.url}: HTTP ${response.status}`);
  return (await response.json()) as T;
}

export async function fetchMoversSnapshot(locale: Locale): Promise<MoversSnapshot> {
  return readJson(await fetch(`/api/movers?locale=${locale}`));
}

/** A trading day's full boards; null when the market was closed that day. */
export async function fetchMoversDay(locale: Locale, date: string | null): Promise<MoversDay | null> {
  const query = new URLSearchParams({ locale, ...(date ? { date } : {}) });
  const response = await fetch(`/api/movers/day?${query}`);
  if (response.status === 404) return null;
  return readJson(response);
}

export async function fetchStockChart(locale: Locale, symbol: string, range: StockRange): Promise<StockChart> {
  return readJson(await fetch(`/api/stock/${encodeURIComponent(symbol)}/chart?${new URLSearchParams({ locale, range })}`));
}

/** What more a news item has to read; null when the item is no longer there. */
export async function fetchNewsDetail(locale: Locale, id: string): Promise<NewsDetail | null> {
  const response = await fetch(`/api/news/${encodeURIComponent(id)}?${new URLSearchParams({ locale })}`);
  if (response.status === 404) return null;
  return readJson(response);
}

export async function fetchStockComments(
  locale: Locale,
  symbol: string,
  sort: CommentSort,
  cursor: string | null,
): Promise<StockCommentsPage> {
  const query = new URLSearchParams({ locale, sort, ...(cursor ? { cursor } : {}) });
  return readJson(await fetch(`/api/stock/${encodeURIComponent(symbol)}/comments?${query}`));
}

export async function requestStrategy(input: { description: string; locale: Locale }): Promise<StrategyResult> {
  return readJson(
    await fetch("/api/strategy", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
    }),
  );
}
