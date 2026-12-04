/** Tickers as the site writes them: a letter, then up to nine letters, digits, dots or dashes. */
export const TICKER_PATTERN = /^[A-Z][A-Z0-9.-]{0,9}$/;

/** The ticker a reader typed or a URL carried, upper-cased; null if it cannot be one. */
export function normalizeTicker(raw: string): string | null {
  const ticker = raw.trim().toUpperCase();
  return TICKER_PATTERN.test(ticker) ? ticker : null;
}
