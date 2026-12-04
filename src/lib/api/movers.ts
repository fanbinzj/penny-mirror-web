import { cacheLife } from "next/cache";
import type { Locale } from "@/i18n/routing";
import { mockMoversSnapshot } from "./mock/home";
import type { MoversSnapshot } from "./types";

/** The pre-market / regular / after-hours boards, refreshed about once a minute. Reads the mock until the API exists. */
export async function getMoversSnapshot(locale: Locale): Promise<MoversSnapshot> {
  "use cache";
  cacheLife("minutes");
  return mockMoversSnapshot(locale, new Date());
}
