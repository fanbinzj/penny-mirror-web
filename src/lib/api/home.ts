import { hasLocale } from "next-intl";
import { cacheLife } from "next/cache";
import * as rootParams from "next/root-params";
import { routing, type Locale } from "@/i18n/routing";
import { mockHomeData } from "./mock/home";
import { getMoversSnapshot } from "./movers";
import type { HomeData } from "./types";

/** Everything the home page shows, for the page's locale, refreshed about once a minute. */
export async function getHomeData(): Promise<HomeData> {
  "use cache";
  cacheLife("minutes");
  const locale = await pageLocale();
  // The boards come from the same cache entry the client polls through /api/movers.
  return { ...mockHomeData(locale, new Date()), movers: await getMoversSnapshot(locale) };
}

async function pageLocale(): Promise<Locale> {
  const segment = await rootParams.locale();
  return hasLocale(routing.locales, segment) ? segment : routing.defaultLocale;
}
