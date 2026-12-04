import { getTranslations } from "next-intl/server";
import { directionText } from "@/components/market/tones";
import { Link } from "@/i18n/navigation";
import type { OnThisDay } from "@/lib/api/types";
import { formatSignedPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./section-heading";

const monthName = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });

/** 历史上的今天: famous moves on this calendar day in past years, and what happened next. */
export async function OnThisDaySection({ data }: { data: OnThisDay }) {
  const t = await getTranslations("OnThisDay");
  const [year, month, day] = data.date.split("-").map(Number);
  const date = t("date", { month, day, monthName: monthName.format(Date.UTC(year, month - 1, day)) });

  return (
    <section id="history" aria-labelledby="history-heading" className="min-w-0 flex-[1_1_340px]">
      <SectionHeading id="history-heading" title={t("title")} note={date} />
      <ul>
        {data.items.map((item) => (
          <li key={`${item.year}-${item.symbol}`}>
            <Link
              href={`/stock/${item.symbol}`}
              className="flex gap-3.5 border-b border-border py-3.5 text-foreground"
            >
              <span className="w-[52px] flex-none text-xl font-bold text-muted-foreground">{item.year}</span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex items-baseline gap-2">
                  <span className="font-bold">{item.symbol}</span>
                  <span className="font-semibold text-up">
                    {t("peak", { pct: formatSignedPercent(item.peakPct, 0) })}
                  </span>
                </span>
                <span className="text-[13px] leading-[1.5] text-muted-foreground">{item.summary}</span>
                <span className="text-xs text-muted-foreground">
                  {t("after30d")}{" "}
                  <span className={cn("font-semibold", directionText(item.after30dPct))}>
                    {formatSignedPercent(item.after30dPct)}
                  </span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
