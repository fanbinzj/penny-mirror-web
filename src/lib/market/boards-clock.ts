import type { DataSource } from "@/lib/api/types";
import { formatMonthDay } from "@/lib/format";
import { etDateOf, formatEtTime, marketPhase, type MarketPhase } from "./session";

/**
 * The phase the movers boards are shown in. The sample data plays a live feed, so its boards follow
 * the market clock. The API's boards follow it when they are today's; an earlier day's boards (all the
 * API has until it serves live boards) are that day's final boards, shown as if the market were closed.
 * `stale` means the market is open meanwhile.
 */
export function boardsPhase(
  { source, tradeDate }: { source: DataSource; tradeDate: string },
  now: Date,
  override: MarketPhase | null = null,
): { phase: MarketPhase; stale: boolean } {
  if (override) return { phase: override, stale: false };
  const market = marketPhase(now);
  if (source === "sample" || tradeDate === etDateOf(now)) return { phase: market, stale: false };
  return { phase: "closed", stale: market !== "closed" };
}

/** When the data is as of: "10:27", or "12/3 20:00" when that is not today in New York. */
export function formatAsOf(iso: string, now: Date): string {
  return formatEtTimeOn(iso, etDateOf(now));
}

/** A New York time, "10:27" on `day` (a New York date) and "12/3 20:00" on another. */
export function formatEtTimeOn(iso: string, day: string): string {
  const date = etDateOf(iso);
  return date === day ? formatEtTime(iso) : `${formatMonthDay(date)} ${formatEtTime(iso)}`;
}
