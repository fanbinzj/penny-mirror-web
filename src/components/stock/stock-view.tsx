import { useTranslations } from "next-intl";
import type { StockDetail } from "@/lib/api/types";
import { CorporateActionsTable, EarningsTable } from "./stock-tables";
import { Discussion } from "./discussion";
import { NewsList } from "./news-list";
import { PriceChart } from "./price-chart";
import { QuoteGrid } from "./quote-grid";
import { SectionNav } from "./section-nav";
import { DilutionRadar, KeyStats, PeerMovers } from "./stock-aside";
import { StockHeader } from "./stock-header";
import { StockVote } from "./stock-vote";

/** Sections sit this far below the top when jumped to, so their heading clears the window edge. */
const SECTION = "scroll-mt-6";

/** 个股页: price and chart, news and filings, splits, earnings and discussion, with votes and risk data alongside. */
export function StockView({ detail }: { detail: StockDetail }) {
  const t = useTranslations("Stock");
  const { profile, quote } = detail;

  return (
    <main className="mx-auto w-full max-w-[1448px] flex-1 px-6 pt-5 pb-6">
      <StockHeader detail={detail} />
      <div className="flex flex-wrap items-start gap-12 pt-6">
        <div className="flex min-w-0 flex-[999_1_680px] flex-col gap-10">
          <section aria-label={t("chart.label")}>
            <PriceChart symbol={profile.symbol} initial={detail.chart} generatedAt={detail.generatedAt} />
            <QuoteGrid quote={quote} />
          </section>

          <div className="flex flex-col">
            <SectionNav commentCount={detail.comments.total} />
            <section id="news" aria-labelledby="news-heading" className={SECTION}>
              <h2 id="news-heading" className="sr-only">
                {t("sections.news")}
              </h2>
              <NewsList news={detail.news} tradeDate={detail.tradeDate} />
            </section>
          </div>

          <section id="splits" aria-labelledby="splits-heading" className={SECTION}>
            <h2 id="splits-heading" className="mb-3 text-xl font-bold">
              {t("sections.splits")}
            </h2>
            <CorporateActionsTable actions={detail.corporateActions} />
          </section>

          <section id="earnings" aria-labelledby="earnings-heading" className={SECTION}>
            <EarningsTable earnings={detail.earnings} headingId="earnings-heading" />
          </section>

          <section id="discussion" aria-labelledby="discussion-heading" className={SECTION}>
            <Discussion
              symbol={profile.symbol}
              initial={detail.comments}
              generatedAt={detail.generatedAt}
              headingId="discussion-heading"
            />
          </section>
        </div>

        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-8">
          <StockVote symbol={profile.symbol} price={quote.price} poll={detail.poll} />
          <KeyStats profile={profile} price={quote.price} />
          <DilutionRadar dilution={detail.dilution} />
          <PeerMovers peers={detail.peers} />
        </aside>
      </div>
    </main>
  );
}

/** What the page shows while a stock that was not prerendered loads. */
export function StockSkeleton() {
  const t = useTranslations("Stock");
  return (
    <main aria-busy="true" className="mx-auto w-full max-w-[1448px] flex-1 px-6 pt-5 pb-6">
      <p className="sr-only">{t("skeleton")}</p>
      <div aria-hidden="true" className="flex flex-col gap-6">
        <div className="h-4 w-40 rounded bg-card" />
        <div className="flex items-center gap-4 border-b border-border pb-5">
          <div className="size-[52px] rounded-full bg-card" />
          <div className="flex flex-col gap-2">
            <div className="h-8 w-48 rounded bg-card" />
            <div className="h-5 w-72 rounded bg-card" />
          </div>
        </div>
        <div className="flex flex-wrap gap-12">
          <div className="h-[420px] min-w-0 flex-[999_1_680px] rounded-xl bg-card" />
          <div className="h-[420px] min-w-0 flex-[1_1_320px] rounded-xl bg-card" />
        </div>
      </div>
    </main>
  );
}
