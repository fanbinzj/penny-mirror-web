import { createLocalStore } from "@/lib/local-store";

/** Tickers the reader watches, kept in the browser until accounts exist. */
export const watchlistStore = createLocalStore<string[]>("yj-watchlist", []);

export function toggleWatch(symbol: string): void {
  const current = watchlistStore.read();
  watchlistStore.write(current.includes(symbol) ? current.filter((s) => s !== symbol) : [...current, symbol]);
}
