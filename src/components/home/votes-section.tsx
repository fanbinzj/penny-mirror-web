"use client";

import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useLocalStore } from "@/hooks/use-local-store";
import { useClientMinute } from "@/hooks/use-market-clock";
import { Link } from "@/i18n/navigation";
import type { VoteLeader, VotePoll } from "@/lib/api/types";
import { formatCount, formatPercent, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { latestTradeDate } from "@/lib/market/session";
import { picksFor, savePick, tallyVotes, votePicksStore, type VoteSide } from "@/lib/votes";
import { SectionHeading } from "./section-heading";

/**
 * 猜涨跌: will today's close be above or below the current price?
 * Picks are kept in the browser for now (shared with the stock pages); saving them needs sign-in and the backend.
 */
export function VotesSection({ polls, leaders }: { polls: VotePoll[]; leaders: VoteLeader[] }) {
  const t = useTranslations("Votes");
  const locale = useLocale();
  const now = useClientMinute();
  const saved = useLocalStore(votePicksStore);
  // Picks count for one trading day; the reader's day is only known in the browser.
  const tradeDate = now ? latestTradeDate(now) : null;
  const picks = tradeDate ? picksFor(saved, tradeDate) : {};

  const pick = (symbol: string, side: VoteSide) => {
    if (tradeDate) savePick(tradeDate, symbol, side);
  };

  return (
    <section id="votes" aria-labelledby="votes-heading" className="min-w-0 flex-[1_1_340px]">
      <SectionHeading id="votes-heading" title={t("title")} note={t("subtitle")} />
      <ul>
        {polls.map((poll) => {
          const mine = picks[poll.symbol];
          const tally = tallyVotes(poll, mine);
          return (
            <li key={poll.symbol} className="flex flex-col gap-2 border-b border-border py-3">
              <div className="flex items-center gap-2.5">
                <Link href={`/stock/${poll.symbol}`} className="flex flex-1 flex-col gap-px text-foreground">
                  <span className="font-bold">{poll.symbol}</span>
                  <span className="text-xs text-muted-foreground">
                    {t("meta", { price: formatPrice(poll.price), count: formatCount(tally.total, locale) })}
                  </span>
                </Link>
                <VoteButton side="up" pressed={mine === "up"} onPress={() => pick(poll.symbol, "up")}>
                  {t("up")}
                </VoteButton>
                <VoteButton side="down" pressed={mine === "down"} onPress={() => pick(poll.symbol, "down")}>
                  {t("down")}
                </VoteButton>
              </div>
              <span aria-hidden="true" className="flex h-1 overflow-hidden rounded-xs bg-down">
                <span className="bg-up" style={{ width: `${tally.upPct}%` }} />
              </span>
              <span className="flex justify-between text-xs">
                <span className="text-up">{t("upShare", { pct: `${tally.upPct}%` })}</span>
                <span className="text-down">{t("downShare", { pct: `${tally.downPct}%` })}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <div className="mt-3.5 flex flex-col gap-2">
        <h3 className="text-[13px] font-semibold">{t("leaderboard")}</h3>
        <ol className="flex flex-col gap-2">
          {leaders.map((leader) => (
            <li key={leader.rank} className="flex items-center gap-2.5 text-[13px]">
              <span className="w-[18px] text-muted-foreground">{leader.rank}</span>
              <span className="flex-1">{leader.user}</span>
              <span className="text-muted-foreground">{t("calls", { count: leader.calls })}</span>
              <span className="w-11 text-right font-semibold">{formatPercent(leader.accuracyPct)}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function VoteButton({
  side,
  pressed,
  onPress,
  children,
}: {
  side: VoteSide;
  pressed: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="pill-sm"
      aria-pressed={pressed}
      onClick={onPress}
      className={cn(
        "min-w-[60px] px-3 font-semibold",
        side === "up"
          ? pressed
            ? "border-up bg-up text-on-color hover:bg-up"
            : "text-up"
          : pressed
            ? "border-down bg-down text-on-color hover:bg-down"
            : "text-down",
      )}
    >
      {children}
    </Button>
  );
}
