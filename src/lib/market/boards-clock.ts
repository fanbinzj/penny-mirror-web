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
  const time = formatEtTime(iso);
  const date = etDateOf(iso);
  return date === etDateOf(now) ? time : `${formatMonthDay(date)} ${time}`;
}
