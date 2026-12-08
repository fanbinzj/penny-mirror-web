import { useTranslations } from "next-intl";
import { STAGE_TONE } from "@/components/market/tones";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/i18n/navigation";
import type { CorporateAction, StockDetail } from "@/lib/api/types";
import { formatMonthDay, formatPrice, formatSignedPercent, formatSignedPrice } from "@/lib/format";
import { formatAsOf, formatEtTimeOn } from "@/lib/market/boards-clock";
import { addDays } from "@/lib/market/calendar";
import { etDateOf } from "@/lib/market/session";
import { cn } from "@/lib/utils";
import { StockActions } from "./stock-actions";

/** A reverse split this recent still shows as a tag. */
const RECENT_SPLIT_DAYS = 90;
/** Floats below this are flagged 超低流通盘. */
const LOW_FLOAT = 5_000_000;

type SplitAction = Extract<CorporateAction, { sharesBefore: number }>;

/**
 * Breadcrumb, who the company is, its risk tags, and the delayed price, with the session it is from and
 * what time it is as of: from the API, during the day, today's so far (an intraday or pre-market price),
 * otherwise the latest close.
 */
export function StockHeader({ detail, watchlist }: { detail: StockDetail; watchlist: boolean }) {
  const t = useTranslations("Stock");
  const nav = useTranslations("Nav");
  const stages = useTranslations("Movers.stages");
  const { profile, quote, ignition, corporateActions, formerSymbols, dilution, tradeDate } = detail;

  // A recent or announced reverse split.
  const split = corporateActions.find(
    (action): action is SplitAction => action.kind === "reverseSplit" && action.date >= addDays(tradeDate, -RECENT_SPLIT_DAYS),
  );
  // The API's ignition stays the day before's during the day, until today's daily bar arrives (docs/api.md §5.1). One
  // from another day than the quote's says which day, and leaves out its stage: judged at that day's close, it may not
  // hold for today's price.
  const ignitionOnQuoteDay = ignition !== null && etDateOf(ignition.at) === tradeDate;
  const ignitionTime = ignition ? formatEtTimeOn(ignition.at, tradeDate) : "";
  const tags = [
    ignition && {
      key: "ignition",
      tone: STAGE_TONE.continuing,
      text:
        ignition.stage && ignitionOnQuoteDay
          ? t("tags.ignition", { time: ignitionTime, stage: stages(ignition.stage) })
          : t("tags.ignitionAt", { time: ignitionTime }),
    },
    split && {
      key: "split",
      tone: "warn" as const,
      text: t("tags.reverseSplit", { before: split.sharesBefore, after: split.sharesAfter, date: formatMonthDay(split.date) }),
    },
    formerSymbols[0] && { key: "former", tone: "neutral" as const, text: t("tags.formerSymbol", { symbol: formerSymbols[0] }) },
    profile.float !== null && profile.float < LOW_FLOAT && { key: "float", tone: "info" as const, text: t("tags.lowFloat") },
    // A risk, not a price move: warn, so it never turns green for readers who use red for up.
    dilution?.atm.active && { key: "atm", tone: "warn" as const, text: t("tags.atm") },
  ].filter(Boolean) as { key: string; tone: "up" | "warn" | "neutral" | "info"; text: string }[];

  const extended = quote?.extended;
  const move = quote
    ? [
        quote.change !== null ? formatSignedPrice(quote.change, quote.price) : null,
        quote.changePct !== null ? `(${formatSignedPercent(quote.changePct)})` : null,
      ]
        .filter(Boolean)
        .join(" ")
    : "";
  const rising = (quote?.changePct ?? quote?.change ?? 0) >= 0;
  // When the data was generated stands in for now: whether the quote is today's decides how its time reads.
  const clock = quote ? t("clock", { time: formatAsOf(quote.asOf, new Date(detail.generatedAt)), source: detail.source }) : null;

  return (
    <div>
      <nav aria-label={t("breadcrumb")} className="flex gap-2 text-[13px] text-muted-foreground">
        <Link href="/">{nav("home")}</Link>
        <span aria-hidden="true">/</span>
        <Link href="/movers">{nav("movers")}</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page" className="text-foreground">
          {profile.symbol}
        </span>
      </nav>

      <div className="mt-4 flex flex-wrap items-end gap-6 border-b border-border pb-5">
        <div className="flex min-w-0 flex-[1_1_420px] items-center gap-4">
          <span
            aria-hidden="true"
            className="flex size-[52px] shrink-0 items-center justify-center rounded-full bg-primary-soft text-xl font-bold text-primary-text"
          >
            {profile.symbol[0]}
          </span>
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="text-[30px] font-bold">{profile.symbol}</h1>
              <span className="text-base text-muted-foreground">{profile.name}</span>
              <span className="rounded-sm border border-border px-1.5 py-px text-xs text-muted-foreground">{profile.exchange}</span>
            </div>
            {tags.length ? (
              <ul className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <li key={tag.key}>
                    <Badge variant={tag.tone} size="tag" className="font-medium">
                      {tag.text}
                    </Badge>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>

        {quote ? (
          <div className="flex flex-col items-end gap-1">
            <div className="flex items-baseline gap-3">
              <span className="text-4xl font-bold">{formatPrice(quote.price)}</span>
              {move ? <span className={cn("text-lg font-semibold", rising ? "text-up" : "text-down")}>{move}</span> : null}
            </div>
            <span className="text-right text-[13px] text-muted-foreground">
              {quote.priceKind ? `${t(`priceKind.${quote.priceKind}`)} · ` : null}
              {extended ? (
                <>
                  {`${t(`extendedSession.${extended.session}`)} ${formatPrice(extended.price)}`}
                  {extended.changePct !== null ? (
                    <>
                      {" "}
                      <span className={extended.changePct >= 0 ? "text-up" : "text-down"}>{formatSignedPercent(extended.changePct)}</span>
                    </>
                  ) : null}
                  {" · "}
                </>
              ) : null}
              {clock}
            </span>
          </div>
        ) : (
          <span className="text-[13px] text-muted-foreground">{t("noQuote")}</span>
        )}

        <StockActions symbol={profile.symbol} title={`${profile.symbol} ${profile.name}`} watchlist={watchlist} />
      </div>
    </div>
  );
}
