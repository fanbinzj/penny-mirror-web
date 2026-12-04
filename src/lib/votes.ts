import type { VotePoll } from "@/lib/api/types";
import { createLocalStore } from "@/lib/local-store";

export type VoteSide = "up" | "down";

/** Totals and rounded shares for a poll, counting the reader's own pick if they made one. */
export function tallyVotes(poll: Pick<VotePoll, "bulls" | "bears">, pick?: VoteSide) {
  const bulls = poll.bulls + (pick === "up" ? 1 : 0);
  const bears = poll.bears + (pick === "down" ? 1 : 0);
  const total = bulls + bears;
  const upPct = total === 0 ? 50 : Math.round((bulls / total) * 100);
  return { total, upPct, downPct: 100 - upPct };
}

/**
 * The reader's picks for one trading day, by symbol. Kept in the browser and shared by the home page
 * and the stock pages; saving them for real needs sign-in and the backend.
 */
export interface VotePicks {
  tradeDate: string;
  picks: Record<string, VoteSide>;
}

export const votePicksStore = createLocalStore<VotePicks>("yj-votes", { tradeDate: "", picks: {} });

/** The picks that count for a trading day: older days' picks are settled and no longer shown. */
export function picksFor(saved: VotePicks, tradeDate: string): Record<string, VoteSide> {
  return saved.tradeDate === tradeDate ? saved.picks : {};
}

export function savePick(tradeDate: string, symbol: string, side: VoteSide | null): void {
  const current = picksFor(votePicksStore.read(), tradeDate);
  const picks = { ...current };
  if (side) picks[symbol] = side;
  else delete picks[symbol];
  votePicksStore.write({ tradeDate, picks });
}
