import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/i18n/navigation";
import type { StockDilution, StockPeer, StockProfile } from "@/lib/api/types";
import { formatCompactNumber, formatCompactUsd, formatMonthDay, formatPercent, formatPrice, formatSignedPercent } from "@/lib/format";
import { cn } from "@/lib/utils";

/** 关键数据, with where the price sits in its (split-adjusted) 52-week range. */
export function KeyStats({ profile, price }: { profile: StockProfile; price: number }) {
  const t = useTranslations("Stock.keyStats");
  const locale = useLocale();
  const rows: [string, string][] = [
    [t("marketCap"), formatCompactUsd(profile.marketCap, locale)],
    [t("float"), formatCompactNumber(profile.float, locale)],
    [t("sharesOutstanding"), formatCompactNumber(profile.sharesOutstanding, locale)],
    [t("shortInterest"), formatPercent(profile.shortInterestPct, 1)],
    [t("institutional"), formatPercent(profile.institutionalPct, 1)],
    [t("avgVolume"), formatCompactNumber(profile.avgVolume30d, locale)],
    [t("sector"), profile.sector],
    [t("listing"), profile.listing],
  ];
  const { low, high } = profile.week52;
  const position = high > low ? Math.min(100, Math.max(0, ((price - low) / (high - low)) * 100)) : 50;

  return (
    <section aria-labelledby="key-stats-heading">
      <h2 id="key-stats-heading" className="mb-2 text-[17px] font-bold">
        {t("title")}
      </h2>
      <dl>
        {rows.map(([term, value]) => (
          <div key={term} className="flex justify-between gap-3 border-b border-border py-2.5">
            <dt className="text-muted-foreground">{term}</dt>
            <dd className="text-right font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="pt-3">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{t("week52Low", { price: formatPrice(low) })}</span>
          <span>{t("week52High", { price: formatPrice(high) })}</span>
        </div>
        <div
          role="img"
          aria-label={t("week52Position", { pct: formatPercent(position) })}
          className="relative mt-2 h-1 rounded-full bg-border"
        >
          <span className="absolute -top-1 h-3 w-1 -translate-x-1/2 rounded-full bg-foreground" style={{ left: `${position}%` }} />
        </div>
        <span className="mt-1.5 block text-[11px] text-muted-foreground">{t("adjusted")}</span>
      </div>
    </section>
  );
}

const RISK_TONE = { high: "warn", medium: "info", low: "neutral" } as const;

/** 稀释雷达: how much new stock the company can issue (shelf, ATM, warrants, authorized shares). */
export function DilutionRadar({ dilution }: { dilution: StockDilution }) {
  const t = useTranslations("Stock.dilution");
  const locale = useLocale();
  const rows: [string, string][] = [
    [
      t("shelf"),
      dilution.shelf
        ? t("shelfValue", { total: formatCompactUsd(dilution.shelf.total, locale), remaining: formatCompactUsd(dilution.shelf.remaining, locale) })
        : t("none"),
    ],
    [
      t("atm"),
      dilution.atm.active
        ? dilution.atm.lastUsed
          ? t("atmUsed", { date: formatMonthDay(dilution.atm.lastUsed) })
          : t("atmActive")
        : t("none"),
    ],
    [
      t("warrants"),
      dilution.warrants
        ? t("warrantsValue", { shares: formatCompactNumber(dilution.warrants.shares, locale), strike: formatPrice(dilution.warrants.strike) })
        : t("none"),
    ],
    [t("authorized"), formatCompactNumber(dilution.authorizedUnissued, locale)],
  ];
  return (
    <section aria-labelledby="dilution-heading" className="rounded-xl border border-border px-5 py-[18px]">
      <div className="flex items-center justify-between gap-3">
        <h2 id="dilution-heading" className="text-[17px] font-bold">
          {t("title")}
        </h2>
        <Badge variant={RISK_TONE[dilution.risk]} size="tag" className="font-semibold">
          {t(`risk.${dilution.risk}`)}
        </Badge>
      </div>
      <dl className="mt-3">
        {rows.map(([term, value]) => (
          <div key={term} className="flex justify-between gap-3 border-t border-border py-[9px] text-[13px]">
            <dt className="text-muted-foreground">{term}</dt>
            <dd className="text-right font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <span className="mt-2 block text-[11px] text-muted-foreground">{t("source")}</span>
    </section>
  );
}

/** 同板块异动: movers from the same corner of the market. */
export function PeerMovers({ peers }: { peers: StockPeer[] }) {
  const t = useTranslations("Stock.peers");
  return (
    <section aria-labelledby="peers-heading">
      <h2 id="peers-heading" className="mb-1 text-[17px] font-bold">
        {t("title")}
      </h2>
      {peers.length === 0 ? <p className="py-2.5 text-muted-foreground">{t("empty")}</p> : null}
      <ul>
        {peers.map((peer) => (
          <li key={peer.symbol}>
            <Link
              href={`/stock/${peer.symbol}`}
              className="flex items-center justify-between gap-3 border-b border-border py-2.5 text-foreground"
            >
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="font-bold">{peer.symbol}</span>
                <span className="truncate text-xs text-muted-foreground">{peer.name}</span>
              </span>
              <span className="flex flex-col items-end gap-0.5">
                <span className="font-medium">{formatPrice(peer.price)}</span>
                <span className={cn("text-xs font-semibold", peer.changePct >= 0 ? "text-up" : "text-down")}>
                  {formatSignedPercent(peer.changePct)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
