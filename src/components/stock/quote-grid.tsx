import { useLocale, useTranslations } from "next-intl";
import type { StockQuote } from "@/lib/api/types";
import { formatCompactNumber, formatCompactUsd, formatOptional, formatPercent, formatPrice } from "@/lib/format";

/** 开盘 / 最高 / 最低 / 昨收 / 成交量 / 成交额 / 量比 / 换手率 under the chart, "—" for what the data does not have. */
export function QuoteGrid({ quote, float }: { quote: StockQuote; float: number | null }) {
  const t = useTranslations("Stock.quote");
  const locale = useLocale();
  // 换手率: the day's volume as a share of the float.
  const turnoverRate = quote.volume !== null && float ? (quote.volume / float) * 100 : null;
  const items: [string, string][] = [
    [t("open"), formatOptional(quote.open, formatPrice)],
    [t("high"), formatOptional(quote.high, formatPrice)],
    [t("low"), formatOptional(quote.low, formatPrice)],
    [t("previousClose"), formatOptional(quote.previousClose, formatPrice)],
    [t("volume"), formatOptional(quote.volume, (shares) => formatCompactNumber(shares, locale))],
    [t("turnover"), formatOptional(quote.turnover, (dollars) => formatCompactUsd(dollars, locale))],
    [t("relativeVolume"), formatOptional(quote.relativeVolume, (rvol) => rvol.toFixed(1))],
    [t("turnoverRate"), formatOptional(turnoverRate, (pct) => formatPercent(pct))],
  ];
  return (
    <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3.5 sm:grid-cols-4">
      {items.map(([term, value]) => (
        <div key={term} className="flex justify-between gap-2 border-b border-border pb-2">
          <dt className="text-[13px] text-muted-foreground">{term}</dt>
          <dd className="font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
