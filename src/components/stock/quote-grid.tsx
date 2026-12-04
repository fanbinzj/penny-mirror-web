import { useLocale, useTranslations } from "next-intl";
import type { StockQuote } from "@/lib/api/types";
import { formatCompactNumber, formatCompactUsd, formatPercent, formatPrice } from "@/lib/format";

/** 开盘 / 最高 / 最低 / 昨收 / 成交量 / 成交额 / 量比 / 换手率 under the chart. */
export function QuoteGrid({ quote }: { quote: StockQuote }) {
  const t = useTranslations("Stock.quote");
  const locale = useLocale();
  const items: [string, string][] = [
    [t("open"), formatPrice(quote.open)],
    [t("high"), formatPrice(quote.high)],
    [t("low"), formatPrice(quote.low)],
    [t("previousClose"), formatPrice(quote.previousClose)],
    [t("volume"), formatCompactNumber(quote.volume, locale)],
    [t("turnover"), formatCompactUsd(quote.turnover, locale)],
    [t("relativeVolume"), quote.relativeVolume.toFixed(1)],
    [t("turnoverRate"), formatPercent(quote.turnoverRatePct)],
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
