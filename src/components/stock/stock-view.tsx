import { useTranslations } from "next-intl";
import type { StockDetail } from "@/lib/api/types";
import { FEATURES, type Features } from "@/lib/features";
import { CorporateActionsTable, EarningsTable } from "./stock-tables";
import { Discussion } from "./discussion";
import { NewsList } from "./news-list";
import { PriceChart } from "./price-chart";
import { QuoteGrid } from "./quote-grid";
import { SectionNav } from "./section-nav";
import { STOCK_SECTIONS } from "./sections";
import { DilutionRadar, KeyStats, PeerMovers } from "./stock-aside";
import { StockHeader } from "./stock-header";
import { StockVote } from "./stock-vote";

/** Sections sit this far below the top when jumped to, so their heading clears the window edge. */
const SECTION = "scroll-mt-6";

/**
 * 个股页: price and chart, news and filings, splits, earnings and discussion, with votes and risk data
 * alongside. Sections the data does not have are left out: the API has no earnings or dilution yet, and
 * a stock that never made the boards has no quote. Version 1 also leaves out the discussion, the vote
 * and the watchlist button (`features`, from src/lib/features.ts).
 */
export function StockView({ detail, features = FEATURES }: { detail: StockDetail; features?: Features }) {
  const t = useTranslations("Stock");
  const { profile, quote, news, earnings, dilution, peers } = detail;
  const sections = STOCK_SECTIONS.filter((id) =>
    id === "news" ? news : id === "earnings" ? earnings : id === "discussion" ? features.discussion : true,
  );

  return (
    <main className="mx-auto w-full max-w-[1448px] flex-1 px-6 pt-5 pb-6">
      <StockHeader detail={detail} watchlist={features.watchlist} />
      <div className="flex flex-wrap items-start gap-12 pt-6">
        <div className="flex min-w-0 flex-[999_1_680px] flex-col gap-10">
          <section aria-label={t("chart.label")}>
            <PriceChart
              // A chart per stock: its range starts over on another stock's page.
              key={profile.symbol}
              symbol={profile.symbol}
              initial={detail.chart}
              fallback={detail.fallbackChart}
              tradeDate={detail.tradeDate}
              generatedAt={detail.generatedAt}
            />
            {quote ? <QuoteGrid quote={quote} float={profile.float} /> : null}
          </section>

          {/* A page with one section (the splits, as the API's stocks have now) needs no section navigation. */}
          {sections.length > 1 ? (
            <div className="flex flex-col">
              <SectionNav sections={sections} commentCount={detail.comments.total} />
              {news ? (
                <section id="news" aria-labelledby="news-heading" className={SECTION}>
                  <h2 id="news-heading" className="sr-only">
                    {t("sections.news")}
                  </h2>
                  <NewsList news={news} tradeDate={detail.tradeDate} />
                </section>
              ) : null}
            </div>
          ) : null}

          <section id="splits" aria-labelledby="splits-heading" className={SECTION}>
            <h2 id="splits-heading" className="mb-3 text-xl font-bold">
              {t("sections.splits")}
            </h2>
            <CorporateActionsTable actions={detail.corporateActions} tradeDate={detail.tradeDate} />
          </section>

          {earnings ? (
            <section id="earnings" aria-labelledby="earnings-heading" className={SECTION}>
              <EarningsTable earnings={earnings} headingId="earnings-heading" />
            </section>
          ) : null}

          {features.discussion ? (
            <section id="discussion" aria-labelledby="discussion-heading" className={SECTION}>
              <Discussion
                symbol={profile.symbol}
                initial={detail.comments}
                generatedAt={detail.generatedAt}
                headingId="discussion-heading"
              />
            </section>
          ) : null}
        </div>

        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-8">
          {features.polls && quote ? <StockVote symbol={profile.symbol} price={quote.price} poll={detail.poll} /> : null}
          <KeyStats profile={profile} price={quote?.price ?? null} tradeDate={detail.tradeDate} />
          {dilution ? <DilutionRadar dilution={dilution} /> : null}
          {peers ? <PeerMovers peers={peers} /> : null}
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
