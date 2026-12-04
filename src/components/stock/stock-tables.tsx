import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { CorporateAction, StockEarnings } from "@/lib/api/types";
import { formatCompactUsd, formatMonthDay, formatPrice, formatSignedCompactUsd, formatSignedPercent } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Cash for fewer months than this is flagged. */
const SHORT_RUNWAY_MONTHS = 5;

const th = "px-2 py-2 text-left text-xs font-medium text-muted-foreground first:pl-0 last:pr-0";
const td = "border-t border-border px-2 py-3 first:pl-0 last:pr-0";

/** 合股与改名: reverse splits and renames, and how the stock did in the 30 days after a split. */
export function CorporateActionsTable({ actions }: { actions: CorporateAction[] }) {
  const t = useTranslations("Stock.splits");
  if (actions.length === 0) return <p className="text-muted-foreground">{t("empty")}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse">
        <thead>
          <tr>
            <th scope="col" className={th}>{t("date")}</th>
            <th scope="col" className={th}>{t("event")}</th>
            <th scope="col" className={cn(th, "text-right")}>{t("closeBefore")}</th>
            <th scope="col" className={cn(th, "text-right")}>{t("openAfter")}</th>
            <th scope="col" className={cn(th, "text-right")}>{t("after30d")}</th>
          </tr>
        </thead>
        <tbody>
          {actions.map((action) => (
            <tr key={`${action.date}-${action.kind}`}>
              <td className={td}>{action.date}</td>
              <td className={td}>
                <Badge variant={action.kind === "reverseSplit" ? "warn" : "neutral"} size="tag" className="font-medium">
                  {action.kind === "reverseSplit"
                    ? t("reverseSplit", { ratio: action.ratio ?? 0 })
                    : t("rename", { from: action.fromSymbol ?? "", to: action.toSymbol ?? "" })}
                </Badge>
              </td>
              <td className={cn(td, "text-right")}>{action.closeBefore === null ? "—" : formatPrice(action.closeBefore)}</td>
              <td className={cn(td, "text-right")}>{action.openAfter === null ? "—" : formatPrice(action.openAfter)}</td>
              <td
                className={cn(
                  td,
                  "text-right font-semibold",
                  action.after30dPct === null ? "text-muted-foreground" : action.after30dPct >= 0 ? "text-up" : "text-down",
                )}
              >
                {action.after30dPct === null ? "—" : formatSignedPercent(action.after30dPct)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** 财报: the next report date and the last quarters' revenue, result, cash and how long the cash lasts. */
export function EarningsTable({ earnings, headingId }: { earnings: StockEarnings; headingId: string }) {
  const t = useTranslations("Stock.earnings");
  const sections = useTranslations("Stock.sections");
  const locale = useLocale();
  const allLosses = earnings.quarters.every((q) => q.netIncome < 0);
  return (
    <>
      <div className="mb-3 flex flex-wrap items-baseline gap-3">
        <h2 id={headingId} className="text-xl font-bold">
          {sections("earnings")}
        </h2>
        {earnings.next ? (
          <span className="text-[13px] text-muted-foreground">
            {`${t("next")} `}
            <span className="font-semibold text-foreground">
              {t("nextValue", { date: formatMonthDay(earnings.next.date), timing: t(`timing.${earnings.next.timing}`) })}
            </span>
            {earnings.next.estimated ? t("estimated") : null}
          </span>
        ) : null}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse">
          <thead>
            <tr>
              <th scope="col" className={th}>{t("quarter")}</th>
              <th scope="col" className={cn(th, "text-right")}>{t("revenue")}</th>
              <th scope="col" className={cn(th, "text-right")}>{allLosses ? t("netLoss") : t("netIncome")}</th>
              <th scope="col" className={cn(th, "text-right")}>{t("cash")}</th>
              <th scope="col" className={cn(th, "text-right")}>{t("runway")}</th>
            </tr>
          </thead>
          <tbody>
            {earnings.quarters.map((quarter) => {
              const short = quarter.runwayMonths !== null && quarter.runwayMonths < SHORT_RUNWAY_MONTHS;
              return (
                <tr key={quarter.quarter}>
                  <td className={cn(td, "font-medium")}>{quarter.quarter}</td>
                  <td className={cn(td, "text-right")}>{formatCompactUsd(quarter.revenue, locale)}</td>
                  <td className={cn(td, "text-right", quarter.netIncome < 0 ? "text-down" : "text-up")}>
                    {formatSignedCompactUsd(quarter.netIncome, locale)}
                  </td>
                  <td className={cn(td, "text-right")}>{formatCompactUsd(quarter.cash, locale)}</td>
                  <td className={cn(td, "text-right font-semibold", short && "text-warn")}>
                    {quarter.runwayMonths === null ? t("profitable") : t("runwayMonths", { months: quarter.runwayMonths })}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
