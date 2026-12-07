import { cacheLife } from "next/cache";
import type { Locale } from "@/i18n/routing";
import { apiOrigin, getV1 } from "./backend";
import { newsDetailFromApi } from "./from-api";
import { mockNewsDetail } from "./mock/stock";
import type { NewsDetail } from "./types";
import type { NewsDetailResponse } from "./v1";

/**
 * A news id, loosely (§5.3: "dj-" and a story number, "sec-" and an accession number; the sample data's
 * are "KRVX-n0"): the site asks for nothing else.
 */
export const NEWS_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9.-]{0,99}$/;

/** What more a news item has to read (§5.4), refreshed about once a minute; null when there is no such item. */
export async function getNewsDetail(locale: Locale, id: string): Promise<NewsDetail | null> {
  "use cache";
  cacheLife("minutes");
  const origin = apiOrigin();
  const body = origin ? await getV1<NewsDetailResponse>(origin, `/news/${encodeURIComponent(id)}`) : mockNewsDetail(id, new Date());
  return body ? newsDetailFromApi(body, locale) : null;
}
