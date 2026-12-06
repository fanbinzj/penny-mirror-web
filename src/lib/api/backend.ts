/**
 * The website API (penny_mirror_backend; its docs/api.md is the contract, mirrored in ./v1.ts). Only the
 * site's server reads it, through the readers in this folder; the browser never calls it.
 *
 * PENNY_API_URL is the API's origin, e.g. http://localhost:8080. Set it for `npm run build` as well as
 * `npm start`: the build prerenders pages from it. Without it the site runs on the sample data in ./mock.
 */

/** The API's origin without a trailing slash; null while the site runs on sample data. */
export function apiOrigin(): string | null {
  const origin = process.env.PENNY_API_URL?.trim().replace(/\/+$/, "");
  return origin || null;
}

const TIMEOUT_MS = 10_000;

/**
 * GETs a version 1 endpoint: "/movers" is {origin}/api/v1/movers. A 404 (no such stock, no boards that
 * day) is null. Any other failure throws, so the readers' caches never keep it as data. That includes a
 * 400 (a malformed symbol, date or range): the readers check those the way the API does before they
 * ask (TICKER_PATTERN, isIsoDate, STOCK_RANGES), so a 400 means the site itself sent something wrong.
 */
export async function getV1<T>(origin: string, path: string, query: Record<string, string | undefined> = {}): Promise<T | null> {
  const url = new URL(`${origin}/api/v1${path}`);
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) url.searchParams.set(key, value);
  }
  let response: Response;
  try {
    response = await fetch(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (cause) {
    throw new Error(`The website API did not answer at ${url.href}`, { cause });
  }
  if (response.status === 404) return null;
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const detail = body && typeof body === "object" && "error" in body ? `: ${String(body.error)}` : "";
    throw new Error(`The website API answered ${response.status} for ${url.pathname}${detail}`);
  }
  return (await response.json()) as T;
}
