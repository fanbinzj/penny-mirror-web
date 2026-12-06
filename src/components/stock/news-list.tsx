"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import type { FilingForm, StockNewsItem } from "@/lib/api/types";
import { formatMonthDay } from "@/lib/format";
import { etWallClock, formatEtClock } from "@/lib/market/session";

const SHOWN = 5;
/** Forms that register or sell new shares, labelled 增发, amendments ("S-1/A") included; the others (8-K, 6-K, 10-Q) show the form alone. */
const OFFERING_FORMS: ReadonlySet<string> = new Set<FilingForm>(["424B5", "S-1", "S-3", "F-1", "F-3"]);
const isOffering = (form: string) => OFFERING_FORMS.has(form.replace(/\/A$/, ""));

/** 新闻与公告: news and SEC filings, newest first; today's items show the time, older ones the date. */
export function NewsList({ news, tradeDate }: { news: StockNewsItem[]; tradeDate: string }) {
  const t = useTranslations("Stock.news");
  const [all, setAll] = useState(false);
  const shown = all ? news : news.slice(0, SHOWN);

  if (news.length === 0) return <p className="py-6 text-muted-foreground">{t("empty")}</p>;

  return (
    <>
      <ul>
        {shown.map((item) => {
          const published = new Date(item.publishedAt);
          const day = etWallClock(published).date;
          return (
            <li key={item.id} className="flex gap-4 border-b border-border py-3.5">
              <time dateTime={item.publishedAt} className="w-[72px] flex-none pt-0.5 text-xs text-muted-foreground">
                {day === tradeDate ? formatEtClock(published) : formatMonthDay(day)}
              </time>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <p className="text-[15px] leading-[1.5] font-medium">{item.title}</p>
                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                  {item.form ? (
                    <Badge variant={isOffering(item.form) ? "warn" : "info"} size="tag" className="font-medium">
                      {isOffering(item.form) ? t("offeringForm", { form: item.form }) : item.form}
                    </Badge>
                  ) : (
                    <Badge variant="neutral" size="tag" className="font-medium">
                      {t("newsTag")}
                    </Badge>
                  )}
                  {item.source}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      {news.length > SHOWN ? (
        <button
          type="button"
          aria-expanded={all}
          onClick={() => setAll((value) => !value)}
          className="mt-3 text-[13px] font-medium text-primary-text hover:underline"
        >
          {all ? t("showLess") : t("showAll")}
        </button>
      ) : null}
    </>
  );
}
