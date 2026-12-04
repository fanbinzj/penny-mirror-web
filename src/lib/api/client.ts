/** Browser-side calls to the site's own /api routes, used through TanStack Query. */
import type { Locale } from "@/i18n/routing";
import type { MoversSnapshot, StrategyResult } from "./types";

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) throw new Error(`${response.url}: HTTP ${response.status}`);
  return (await response.json()) as T;
}

export async function fetchMoversSnapshot(locale: Locale): Promise<MoversSnapshot> {
  return readJson(await fetch(`/api/movers?locale=${locale}`));
}

export async function requestStrategy(input: { description: string; locale: Locale }): Promise<StrategyResult> {
  return readJson(
    await fetch("/api/strategy", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
    }),
  );
}
