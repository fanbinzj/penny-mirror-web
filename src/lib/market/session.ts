import { isEarlyClose, isMarketHoliday, isTradingDay, previousTradingDay } from "./calendar";

export const ET_TIME_ZONE = "America/New_York";

export const TRADING_SESSIONS = ["pre", "regular", "post"] as const;
export type TradingSession = (typeof TRADING_SESSIONS)[number];
export type MarketPhase = TradingSession | "closed";

export function isMarketPhase(value: unknown): value is MarketPhase {
  return value === "closed" || (TRADING_SESSIONS as readonly unknown[]).includes(value);
}

/** Wall-clock reading of an instant in New York. */
export interface EtWallClock {
  /** Trading date, YYYY-MM-DD. */
  date: string;
  /** 0 = Sunday … 6 = Saturday. */
  weekday: number;
  /** Minutes since midnight. */
  minutes: number;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const etParts = new Intl.DateTimeFormat("en-US", {
  timeZone: ET_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function etWallClock(instant: Date): EtWallClock {
  const parts = Object.fromEntries(etParts.formatToParts(instant).map((p) => [p.type, p.value]));
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    weekday: WEEKDAYS.indexOf(parts.weekday),
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

const PRE_MARKET_OPEN = 4 * 60;
const REGULAR_OPEN = 9 * 60 + 30;
const REGULAR_CLOSE = 16 * 60;
const EARLY_CLOSE = 13 * 60;
/** Late trading runs four hours after the core close: to 20:00, or 17:00 on early-close days. */
const LATE_TRADING = 4 * 60;

/** Which session US equities are in at an instant: pre-market, regular, after-hours, or closed. */
export function marketPhase(instant: Date): MarketPhase {
  const { date, weekday, minutes } = etWallClock(instant);
  if (weekday === 0 || weekday === 6 || isMarketHoliday(date)) return "closed";
  const close = isEarlyClose(date) ? EARLY_CLOSE : REGULAR_CLOSE;
  if (minutes < PRE_MARKET_OPEN) return "closed";
  if (minutes < REGULAR_OPEN) return "pre";
  if (minutes < close) return "regular";
  if (minutes < close + LATE_TRADING) return "post";
  return "closed";
}

const etClock = new Intl.DateTimeFormat("en-US", {
  timeZone: ET_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** "HH:mm" in New York. */
export function formatEtClock(instant: Date): string {
  return etClock.format(instant);
}

const etClockSeconds = new Intl.DateTimeFormat("en-US", {
  timeZone: ET_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

/** "09:31" (or "09:31:05" with seconds): the New York wall clock of an ISO 8601 instant, as the API sends times. */
export function formatEtTime(iso: string, withSeconds = false): string {
  return (withSeconds ? etClockSeconds : etClock).format(new Date(iso));
}

/** The New York date of an ISO 8601 instant, YYYY-MM-DD. */
export function etDateOf(iso: string | Date): string {
  return etWallClock(typeof iso === "string" ? new Date(iso) : iso).date;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * An instant as the API writes it: ISO 8601 with New York's offset, "2026-12-03T09:31:05-05:00".
 * Whole seconds; New York's offsets are whole minutes, so the seconds read the same in any zone.
 */
export function formatEtIso(instant: Date): string {
  const { date, minutes } = etWallClock(instant);
  const minuteStart = Math.floor(instant.getTime() / 60_000) * 60_000;
  const wallAsUtc = Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)), 0, minutes);
  const offset = Math.round((wallAsUtc - minuteStart) / 60_000);
  const sign = offset < 0 ? "-" : "+";
  const zone = `${sign}${pad2(Math.floor(Math.abs(offset) / 60))}:${pad2(Math.abs(offset) % 60)}`;
  return `${date}T${pad2(Math.floor(minutes / 60))}:${pad2(minutes % 60)}:${pad2(instant.getUTCSeconds())}${zone}`;
}

let localClock: Intl.DateTimeFormat | undefined;

/** "HH:mm" in the runtime's own time zone; call it in the browser to get the reader's local time. */
export function formatLocalClock(instant: Date): string {
  localClock ??= new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return localClock.format(instant);
}

/**
 * The trading day whose boards are the latest at an instant: today once pre-market has opened,
 * otherwise the previous trading day.
 */
export function latestTradeDate(instant: Date): string {
  const { date, minutes } = etWallClock(instant);
  return isTradingDay(date) && minutes >= PRE_MARKET_OPEN ? date : previousTradingDay(date);
}

/** Minutes after midnight in New York at which a session opens and closes on a trading date. */
export function sessionHours(session: TradingSession, isoDate: string): { open: number; close: number } {
  const close = isEarlyClose(isoDate) ? EARLY_CLOSE : REGULAR_CLOSE;
  if (session === "pre") return { open: PRE_MARKET_OPEN, close: REGULAR_OPEN };
  if (session === "regular") return { open: REGULAR_OPEN, close };
  return { open: close, close: close + LATE_TRADING };
}

/** The instant a New York wall-clock time (minutes after midnight) occurs on a date. */
export function etInstant(isoDate: string, minutes: number): Date {
  // Start from the UTC reading and correct by the zone offset found there; a second pass covers DST changes.
  let guess = Date.UTC(
    Number(isoDate.slice(0, 4)),
    Number(isoDate.slice(5, 7)) - 1,
    Number(isoDate.slice(8, 10)),
    0,
    minutes,
  );
  for (let i = 0; i < 2; i++) {
    const seen = etWallClock(new Date(guess));
    // Where the guess reads on the date's own clock: a reading on the day before is a day's minutes earlier.
    const seenMinutes = seen.minutes + (seen.date === isoDate ? 0 : seen.date < isoDate ? -1440 : 1440);
    guess += (minutes - seenMinutes) * 60_000;
  }
  return new Date(guess);
}
