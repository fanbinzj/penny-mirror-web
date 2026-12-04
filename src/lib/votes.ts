import type { VotePoll } from "@/lib/api/types";

export type VoteSide = "up" | "down";

/** Totals and rounded shares for a poll, counting the reader's own pick if they made one. */
export function tallyVotes(poll: VotePoll, pick?: VoteSide) {
  const bulls = poll.bulls + (pick === "up" ? 1 : 0);
  const bears = poll.bears + (pick === "down" ? 1 : 0);
  const total = bulls + bears;
  const upPct = total === 0 ? 50 : Math.round((bulls / total) * 100);
  return { total, upPct, downPct: 100 - upPct };
}
