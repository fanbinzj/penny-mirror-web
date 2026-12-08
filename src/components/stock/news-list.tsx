"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useId, useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { LANGUAGE_TAGS } from "@/i18n/routing";
import { fetchNewsDetail } from "@/lib/api/client";
import type { FilingItem, NewsExcerpt, StockNewsItem } from "@/lib/api/types";
import { isCurrentReport, isOffering } from "@/lib/filings";
import { formatMonthDay } from "@/lib/format";
import { etWallClock, formatEtClock } from "@/lib/market/session";
import { cn } from "@/lib/utils";

const SHOWN = 5;

/**
 * Whether an item opens to more than its title: the start of its text, or an 8-K's items. The API also
 * counts a link alone (§5.3), but the link is on the row already, so such an item does not open.
 */
const opens = (item: StockNewsItem) => item.hasExcerpt || (item.url !== null && isCurrentReport(item.form));

/**
 * 新闻与公告: news and SEC filings, newest first; today's items show the time, older ones the date.
 * An SEC filing links to its original on EDGAR; an item with more to read opens in place.
 */
export function NewsList({ news, tradeDate }: { news: StockNewsItem[]; tradeDate: string }) {
  const t = useTranslations("Stock.news");
  const [all, setAll] = useState(false);
  const shown = all ? news : news.slice(0, SHOWN);

  if (news.length === 0) return <p className="py-6 text-muted-foreground">{t("empty")}</p>;

  return (
    <>
      <ul>
        {shown.map((item) => (
          <NewsRow key={item.id} item={item} tradeDate={tradeDate} />
        ))}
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

function NewsRow({ item, tradeDate }: { item: StockNewsItem; tradeDate: string }) {
  const t = useTranslations("Stock.news");
  const [open, setOpen] = useState(false);
  const panel = useId();
  const published = new Date(item.publishedAt);
  const day = etWallClock(published).date;
  const title = "text-[15px] leading-[1.5] font-medium";

  return (
    <li className="flex gap-4 border-b border-border py-3.5">
      <time dateTime={item.publishedAt} className="w-[72px] flex-none pt-0.5 text-xs text-muted-foreground">
        {day === tradeDate ? formatEtClock(published) : formatMonthDay(day)}
      </time>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {opens(item) ? (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={open ? panel : undefined}
            onClick={() => setOpen((value) => !value)}
            className={cn(title, "flex items-start justify-between gap-3 text-left hover:text-primary-text")}
          >
            <span>{item.title}</span>
            <ChevronDown aria-hidden="true" className={cn("mt-1 size-4 flex-none text-muted-foreground transition-transform", open && "rotate-180")} />
          </button>
        ) : (
          <p className={title}>{item.title}</p>
        )}
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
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
          {item.url ? (
            <>
              <span aria-hidden="true">·</span>
              <OriginalLink url={item.url}>{t("viewFiling")}</OriginalLink>
            </>
          ) : null}
        </p>
        {open ? <NewsDetailPanel id={panel} item={item} /> : null}
      </div>
    </li>
  );
}

/** The original, in a new window. */
function OriginalLink({ url, children }: { url: string; children: ReactNode }) {
  const t = useTranslations("Stock.news");
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-medium text-primary-text hover:underline">
      {children}
      <ArrowUpRight aria-hidden="true" className="size-3.5" />
      <span className="sr-only">{t("newWindow")}</span>
    </a>
  );
}

/** What an opened item has to read, loaded when it is first opened. */
function NewsDetailPanel({ id, item }: { id: string; item: StockNewsItem }) {
  const t = useTranslations("Stock.news");
  const locale = useLocale();
  const { data: detail, isPending, isError } = useQuery({
    queryKey: ["news-detail", locale, item.id],
    queryFn: () => fetchNewsDetail(locale, item.id),
    staleTime: 5 * 60_000,
  });

  return (
    <div id={id} aria-busy={isPending} className="mt-1 flex flex-col gap-3 rounded-md bg-muted px-3.5 py-3 text-[13px] leading-[1.7]">
      {isError ? (
        <p className="text-down">{t("detailFailed")}</p>
      ) : isPending ? (
        <p className="text-muted-foreground">{t("detailLoading")}</p>
      ) : !detail || (!detail.filingItems && !detail.excerpt) ? (
        <p className="text-muted-foreground">{t("noDetail")}</p>
      ) : (
        <>
          {detail.filingItems ? <FilingItems items={detail.filingItems} /> : null}
          {detail.excerpt ? <Excerpt excerpt={detail.excerpt} url={item.url} /> : null}
        </>
      )}
    </div>
  );
}

function FilingItems({ items }: { items: FilingItem[] }) {
  const t = useTranslations("Stock.news");
  return (
    <div>
      <p className="mb-1 text-xs text-muted-foreground">{t("filingItems")}</p>
      <ul className="flex flex-col gap-0.5">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2.5">
            {item.number ? <span className="w-8 flex-none text-muted-foreground tabular-nums">{item.number}</span> : null}
            <span>{item.title}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * The start of the text, in its paragraphs: the page's language, or English with a word that it is not
 * translated yet. A cut one ends with an ellipsis and, for a filing, a link to the rest.
 */
function Excerpt({ excerpt, url }: { excerpt: NewsExcerpt; url: string | null }) {
  const t = useTranslations("Stock.news");
  const locale = useLocale();
  const caption = excerpt.language !== locale ? t("excerptUntranslated") : locale === "zh" ? t("excerptTranslated") : t("excerpt");
  const last = excerpt.paragraphs.length - 1;
  return (
    <div>
      <p className="mb-1 text-xs text-muted-foreground">{caption}</p>
      <div lang={LANGUAGE_TAGS[excerpt.language]} className="flex flex-col gap-2 break-words">
        {excerpt.paragraphs.map((paragraph, i) => (
          <p key={i}>
            {paragraph}
            {i === last && excerpt.truncated ? "…" : null}
            {i === last && excerpt.truncated && url ? (
              <>
                {" "}
                <OriginalLink url={url}>{t("readOn")}</OriginalLink>
              </>
            ) : null}
          </p>
        ))}
      </div>
    </div>
  );
}
