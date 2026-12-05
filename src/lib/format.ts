import { LANGUAGE_TAGS, type Locale } from "@/i18n/routing";

const MINUS = "−";

/** What a cell shows for a number the data does not have. */
export const NO_VALUE = "—";

/** A value through its formatter, or "—" when the data does not have it. */
export function formatOptional<T>(value: T | null | undefined, format: (value: T) => string): string {
  return value === null || value === undefined ? NO_VALUE : format(value);
}

/** "+57.3%", "−8.0%", "0.0%". */
export function formatSignedPercent(value: number, fractionDigits = 1): string {
  const magnitude = Math.abs(value).toFixed(fractionDigits);
  if (Number(magnitude) === 0) return `${magnitude}%`;
  return `${value > 0 ? "+" : MINUS}${magnitude}%`;
}

/** "41%", "−23%": a share or a loss, no plus sign. */
export function formatPercent(value: number, fractionDigits = 0): string {
  const magnitude = Math.abs(value).toFixed(fractionDigits);
  return `${value < 0 && Number(magnitude) !== 0 ? MINUS : ""}${magnitude}%`;
}

/** A news score: "+4", "−1", or "—" when there is no news. */
export function formatScore(value: number): string {
  if (value === 0) return "—";
  return `${value > 0 ? "+" : MINUS}${Math.abs(value)}`;
}

/** "$2.47"; sub-dime prices keep up to four decimals ("$0.0412", but "$0.07"). */
export function formatPrice(value: number): string {
  if (value === 0 || value >= 0.1) return `$${value.toFixed(2)}`;
  // Four decimals, less up to two trailing zeros, so there are always at least two.
  return `$${value.toFixed(4).replace(/0{1,2}$/, "")}`;
}

/** A price change: "+0.90", "−0.0012" (four decimals when the price it belongs to is under a dime). */
export function formatSignedPrice(value: number, price?: number): string {
  const magnitude = Math.abs(value).toFixed(price !== undefined && price < 0.1 ? 4 : 2);
  if (Number(magnitude) === 0) return magnitude;
  return `${value > 0 ? "+" : MINUS}${magnitude}`;
}

/** "2.6×". */
export function formatMultiple(value: number): string {
  return `${value.toFixed(1)}×`;
}

const compactFormats = new Map<Locale, Intl.NumberFormat>();
const countFormats = new Map<Locale, Intl.NumberFormat>();

/** Dollar amounts in the reader's convention: "$1820万" / "$1.42亿" in Chinese, "$18.2M" / "$142M" in English. */
export function formatCompactUsd(value: number, locale: Locale): string {
  let format = compactFormats.get(locale);
  if (!format) {
    format = new Intl.NumberFormat(LANGUAGE_TAGS[locale], { notation: "compact", maximumSignificantDigits: 3 });
    compactFormats.set(locale, format);
  }
  return `$${format.format(value)}`;
}

/** A signed dollar amount, such as a net loss: "−$680万" / "−$6.8M". */
export function formatSignedCompactUsd(value: number, locale: Locale): string {
  const magnitude = formatCompactUsd(Math.abs(value), locale);
  return value < 0 ? `${MINUS}${magnitude}` : `+${magnitude}`;
}

const shareFormats = new Map<Locale, Intl.NumberFormat>();

/** Share counts in the reader's convention: "3410万" / "1.71亿" in Chinese, "34.1M" / "171M" in English. */
export function formatCompactNumber(value: number, locale: Locale): string {
  let format = shareFormats.get(locale);
  if (!format) {
    format = new Intl.NumberFormat(LANGUAGE_TAGS[locale], { notation: "compact", maximumSignificantDigits: 3 });
    shareFormats.set(locale, format);
  }
  return format.format(value);
}

/** "1,204". */
export function formatCount(value: number, locale: Locale): string {
  let format = countFormats.get(locale);
  if (!format) {
    format = new Intl.NumberFormat(LANGUAGE_TAGS[locale]);
    countFormats.set(locale, format);
  }
  return format.format(value);
}

/** "2026-10-28" → "10/28". */
export function formatMonthDay(isoDate: string): string {
  const [, month, day] = isoDate.split("-");
  return `${Number(month)}/${Number(day)}`;
}
