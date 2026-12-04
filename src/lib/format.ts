import { LANGUAGE_TAGS, type Locale } from "@/i18n/routing";

const MINUS = "−";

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

/** "$2.47"; sub-dime prices keep four decimals. */
export function formatPrice(value: number): string {
  return `$${value.toFixed(value < 0.1 ? 4 : 2)}`;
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
