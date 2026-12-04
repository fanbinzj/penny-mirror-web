"use client";

import { useLocale, useTranslations } from "next-intl";
import { useLocalStore } from "@/hooks/use-local-store";
import { useClientMinute } from "@/hooks/use-market-clock";
import type { StockPoll } from "@/lib/api/types";
import { formatCount, formatPercent, formatPrice, formatSignedPercent } from "@/lib/format";
import { latestTradeDate } from "@/lib/market/session";
import { cn } from "@/lib/utils";
import { picksFor, savePick, tallyVotes, votePicksStore, type VoteSide } from "@/lib/votes";

/** 猜涨跌 for one stock: pick a side, then see how others voted (the split stays hidden until you vote). */
export function StockVote({ symbol, price, poll }: { symbol: string; price: number; poll: StockPoll }) {
  const t = useTranslations("Stock.vote");
  const locale = useLocale();
  const now = useClientMinute();
  const saved = useLocalStore(votePicksStore);
  // Picks count for one trading day; the reader's day is only known in the browser.
  const tradeDate = now ? latestTradeDate(now) : null;
  const mine = tradeDate ? picksFor(saved, tradeDate)[symbol] : undefined;
  const tally = tallyVotes(poll, mine);
  const pick = (side: VoteSide | null) => {
    if (tradeDate) savePick(tradeDate, symbol, side);
  };
  const yesterday = poll.yesterday;

  return (
    <section aria-labelledby="stock-vote-heading" className="rounded-xl bg-card p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="stock-vote-heading" className="text-[17px] font-bold">
          {t("title")}
        </h2>
        <span className="text-xs text-muted-foreground">{t("reveal")}</span>
      </div>
      <p className="mt-2 mb-4 text-muted-foreground">
        {t.rich("question", {
          symbol,
          price: formatPrice(price),
          b: (chunks) => <span className="font-semibold text-foreground">{chunks}</span>,
        })}
      </p>
      {mine ? (
        <div className="flex flex-col gap-2">
          <span className="text-[13px]">
            {t.rich("picked", {
              side: mine === "up" ? t("up") : t("down"),
              b: (chunks) => <span className={cn("font-bold", mine === "up" ? "text-up" : "text-down")}>{chunks}</span>,
            })}
          </span>
          <span aria-hidden="true" className="flex h-2.5 overflow-hidden rounded-full bg-down">
            <span className="bg-up" style={{ width: `${tally.upPct}%` }} />
          </span>
          <span className="flex justify-between text-[13px] font-semibold">
            <span className="text-up">{t("upShare", { pct: formatPercent(tally.upPct) })}</span>
            <span className="text-down">{t("downShare", { pct: formatPercent(tally.downPct) })}</span>
          </span>
          <button type="button" onClick={() => pick(null)} className="self-start py-1 text-[13px] text-primary-text hover:underline">
            {t("change")}
          </button>
        </div>
      ) : (
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={() => pick("up")}
            className="h-12 flex-1 rounded-[10px] bg-up text-base font-bold text-on-color hover:opacity-90"
          >
            {t("up")}
          </button>
          <button
            type="button"
            onClick={() => pick("down")}
            className="h-12 flex-1 rounded-[10px] bg-down text-base font-bold text-on-color hover:opacity-90"
          >
            {t("down")}
          </button>
        </div>
      )}
      <div className="mt-3.5 flex flex-wrap justify-between gap-x-3 gap-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
        <span>{t("participants", { count: formatCount(tally.total, locale) })}</span>
        {yesterday ? (
          <span>
            {t.rich("yesterday", {
              pct: formatPercent(yesterday.upSharePct),
              actual: formatSignedPercent(yesterday.actualPct),
              move: (chunks) => <span className={yesterday.actualPct >= 0 ? "text-up" : "text-down"}>{chunks}</span>,
            })}
          </span>
        ) : null}
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">{t("disclaimer")}</p>
    </section>
  );
}
