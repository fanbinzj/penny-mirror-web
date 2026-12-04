import { cacheLife } from "next/cache";
import type { Locale } from "@/i18n/routing";
import { mockMoversDay, mockMoversSnapshot } from "./mock/movers";
import type { MoversDay, MoversSnapshot } from "./types";

/** The top of the pre-market / regular / after-hours boards, refreshed about once a minute. Reads the mock until the API exists. */
export async function getMoversSnapshot(locale: Locale): Promise<MoversSnapshot> {
  "use cache";
  cacheLife("minutes");
  return mockMoversSnapshot(locale, new Date());
}

/**
 * Every row of a trading day's boards: the latest day (refreshed about once a minute) when `date`
 * is omitted. Null when the date is not a trading day in the available history.
 */
export async function getMoversDay(locale: Locale, date?: string): Promise<MoversDay | null> {
  "use cache";
  cacheLife("minutes");
  return mockMoversDay(locale, new Date(), date);
}
