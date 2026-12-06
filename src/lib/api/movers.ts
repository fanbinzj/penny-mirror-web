import { cacheLife } from "next/cache";
import type { Locale } from "@/i18n/routing";
import { isIsoDate } from "@/lib/market/calendar";
import { apiOrigin, getV1 } from "./backend";
import { topOfBoards } from "./boards";
import { moversDayFromApi } from "./from-api";
import { mockMoversDates, mockMoversDay, mockMoversSnapshot } from "./mock/movers";
import type { MoversDay, MoversSnapshot } from "./types";
import type { MoversDatesResponse, MoversResponse } from "./v1";

/**
 * The top of the pre-market / regular / after-hours boards for the home page, refreshed about once a
 * minute. Version 1 of the API has no live boards, so with the API these are the latest day's.
 */
export async function getMoversSnapshot(locale: Locale): Promise<MoversSnapshot> {
  "use cache";
  cacheLife("minutes");
  if (!apiOrigin()) return mockMoversSnapshot(locale, new Date());
  const day = await getMoversDay(locale);
  if (!day) throw new Error("The website API has no movers boards");
  return topOfBoards(day);
}

/**
 * Every row of a trading day's boards: the latest day (refreshed about once a minute) when `date`
 * is omitted. Null when that day has no boards, or `date` is not a real day (the API's 400).
 */
export async function getMoversDay(locale: Locale, date?: string): Promise<MoversDay | null> {
  "use cache";
  cacheLife("minutes");
  if (date !== undefined && !isIsoDate(date)) return null;
  const origin = apiOrigin();
  if (!origin) return mockMoversDay(locale, new Date(), date);
  const body = await getV1<MoversResponse>(origin, "/movers", { date });
  return body && moversDayFromApi(body, Date.now(), locale);
}

/** The trading days that have boards, newest first: what the movers page's date picker offers. */
export async function getMoversDates(): Promise<string[]> {
  "use cache";
  cacheLife("minutes");
  const origin = apiOrigin();
  if (!origin) return mockMoversDates(new Date());
  return (await getV1<MoversDatesResponse>(origin, "/movers/dates"))?.dates ?? [];
}
