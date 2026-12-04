import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { StockSkeleton, StockView } from "@/components/stock/stock-view";
import { getFeaturedTickers, getStockDetail } from "@/lib/api/stock";
import { normalizeTicker } from "@/lib/tickers";

type Props = PageProps<"/[locale]/stock/[ticker]">;

/** Today's top movers are built ahead of time; any other ticker is rendered on its first visit and then cached. */
export async function generateStaticParams() {
  return (await getFeaturedTickers()).map((ticker) => ({ ticker }));
}

async function tickerOf(params: Props["params"]) {
  return normalizeTicker(decodeURIComponent((await params).ticker));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const symbol = await tickerOf(params);
  if (!symbol) return {};
  const detail = await getStockDetail(await getLocale(), symbol);
  return { title: detail ? `${symbol} ${detail.profile.name}` : symbol };
}

export default function StockPage({ params }: Props) {
  // The ticker is read inside the boundary, so a stock that was not prerendered gets the skeleton at once.
  return (
    <Suspense fallback={<StockSkeleton />}>
      <StockContent params={params} />
    </Suspense>
  );
}

async function StockContent({ params }: Pick<Props, "params">) {
  const symbol = await tickerOf(params);
  if (!symbol) notFound();
  const detail = await getStockDetail(await getLocale(), symbol);
  if (!detail) notFound();
  return <StockView detail={detail} />;
}
