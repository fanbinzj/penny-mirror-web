/**
 * US equity market holidays and early closes, from the NYSE schedule (Nasdaq follows it):
 * https://www.nyse.com/markets/hours-calendars
 *
 * A stopgap until the backend serves the trading calendar; extend it each year from that page.
 * Dates are US Eastern trading dates (YYYY-MM-DD).
 */
const FULL_DAY_HOLIDAYS = new Set<string>([
  // 2026
  "2026-01-01", "2026-01-19", "2026-02-16", "2026-04-03", "2026-05-25",
  "2026-06-19", "2026-07-03", "2026-09-07", "2026-11-26", "2026-12-25",
  // 2027
  "2027-01-01", "2027-01-18", "2027-02-15", "2027-03-26", "2027-05-31",
  "2027-06-18", "2027-07-05", "2027-09-06", "2027-11-25", "2027-12-24",
  // 2028: no New Year's Day holiday, because January 1 falls on a Saturday.
  "2028-01-17", "2028-02-21", "2028-04-14", "2028-05-29", "2028-06-19",
  "2028-07-04", "2028-09-04", "2028-11-23", "2028-12-25",
]);

/** The core session closes at 13:00 ET on these days and late trading at 17:00 ET. */
const EARLY_CLOSES = new Set<string>(["2026-11-27", "2026-12-24", "2027-11-26", "2028-07-03", "2028-11-24"]);

export function isMarketHoliday(etDate: string): boolean {
  return FULL_DAY_HOLIDAYS.has(etDate);
}

export function isEarlyClose(etDate: string): boolean {
  return EARLY_CLOSES.has(etDate);
}

/** Whether `value` is a real day written YYYY-MM-DD: "2026-02-30" is not. */
export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** Shifts a YYYY-MM-DD date by whole days. */
export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** 0 = Sunday … 6 = Saturday. */
export function weekdayOf(isoDate: string): number {
  return new Date(`${isoDate}T00:00:00Z`).getUTCDay();
}

/** Whether US equities trade on a date: a weekday that is not a market holiday. */
export function isTradingDay(isoDate: string): boolean {
  const weekday = weekdayOf(isoDate);
  return weekday !== 0 && weekday !== 6 && !isMarketHoliday(isoDate);
}

/** The last trading day before a date. */
export function previousTradingDay(isoDate: string): string {
  let date = addDays(isoDate, -1);
  while (!isTradingDay(date)) date = addDays(date, -1);
  return date;
}

/** The `count` trading days up to and including `isoDate` (which must be a trading day), oldest first. */
export function tradingDaysUntil(isoDate: string, count: number): string[] {
  const days = [isoDate];
  while (days.length < count) days.push(previousTradingDay(days[days.length - 1]));
  return days.reverse();
}
