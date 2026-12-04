import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PlaceholderPage } from "@/components/layout/placeholder-page";

type Props = PageProps<"/[locale]/stock/[ticker]">;

const tickerOf = async (params: Props["params"]) => decodeURIComponent((await params).ticker).toUpperCase();

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: await tickerOf(params) };
}

export default function StockPage({ params }: Props) {
  // Any ticker can be requested, so the param is read inside a Suspense boundary.
  return (
    <Suspense fallback={<main className="flex-1" />}>
      <StockPlaceholder params={params} />
    </Suspense>
  );
}

async function StockPlaceholder({ params }: Pick<Props, "params">) {
  const t = await getTranslations("Placeholder");
  return (
    <PlaceholderPage
      title={t("stockTitle", { ticker: await tickerOf(params) })}
      body={t("stockBody")}
      backLabel={t("backHome")}
    />
  );
}
