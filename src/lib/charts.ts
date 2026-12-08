import type { BarPrices } from "@/lib/api/types";
import { etWallClock } from "@/lib/market/session";

/** Linear map from a data domain onto a pixel range. A zero-width domain maps to the range start. */
export function scaleLinear(domain: readonly [number, number], range: readonly [number, number]) {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const span = d1 - d0 || 1;
  return (value: number) => r0 + ((value - d0) / span) * (r1 - r0);
}

const coordinate = (n: number) => n.toFixed(1);

/** SVG polyline points for a sparkline in a width × height box, keeping 2px clear at the top and bottom. */
export function sparklinePoints(values: readonly number[], width = 96, height = 28): string {
  const x = scaleLinear([0, values.length - 1], [0, width]);
  const y = scaleLinear([Math.min(...values), Math.max(...values)], [height - 2, 2]);
  return values.map((v, i) => `${coordinate(x(i))},${coordinate(y(v))}`).join(" ");
}

/** A price path over minutes, drawn between `top` and `bottom`, plus the x of a marker minute. */
export function pricePathGeometry(
  path: readonly { minute: number; price: number }[],
  markerMinute: number,
  { width = 300, top = 16, bottom = 70 } = {},
) {
  const minutes = path.map((p) => p.minute);
  const prices = path.map((p) => p.price);
  const x = scaleLinear([Math.min(...minutes), Math.max(...minutes)], [0, width]);
  const y = scaleLinear([Math.min(...prices), Math.max(...prices)], [bottom, top]);
  return {
    points: path.map((p) => `${coordinate(x(p.minute))},${coordinate(y(p.price))}`).join(" "),
    markerX: Number(coordinate(x(markerMinute))),
  };
}

/**
 * An equity curve (cumulative return per step) with its zero line. Drawn at a fixed scale
 * (`unitPx` per percentage point, zero at `zeroY`) so small moves are not blown up; a curve
 * too large for that box is fitted between `top` and `bottom` instead.
 */
export function equityCurveGeometry(
  values: readonly number[],
  { width = 400, top = 8, bottom = 86, zeroY = 70, unitPx = 2 } = {},
) {
  const high = Math.max(0, ...values);
  const low = Math.min(0, ...values);
  const fits = zeroY - high * unitPx >= top && zeroY - low * unitPx <= bottom;
  const y = fits ? (v: number) => zeroY - v * unitPx : scaleLinear([low, high], [bottom, top]);
  const x = scaleLinear([0, Math.max(values.length - 1, 1)], [0, width]);
  return {
    points: values.map((v, i) => `${coordinate(x(i))},${coordinate(y(v))}`).join(" "),
    baselineY: Number(coordinate(y(0))),
  };
}

/**
 * A chart time as Lightweight Charts stores it: the New York wall-clock reading written as if it were
 * UTC, in seconds, so the axis prints New York time with UTC getters wherever the reader is.
 * Intraday points are instants; daily points are trading days, at midnight.
 */
export function chartSeconds(point: { time: string } | { date: string }): number {
  if ("date" in point) return Date.UTC(+point.date.slice(0, 4), +point.date.slice(5, 7) - 1, +point.date.slice(8, 10)) / 1000;
  const { date, minutes } = etWallClock(new Date(point.time));
  return Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10), 0, minutes) / 1000;
}

/**
 * Whether every point carries its bar's four prices, so the chart can be drawn as candlesticks. An API
 * from before them (docs/api.md §5.2, 2026-12-07) sends the close alone, and the chart draws the line.
 */
export function hasBars(points: readonly Partial<BarPrices>[]): boolean {
  return points.every((point) => [point.open, point.high, point.low, point.close].every(Number.isFinite));
}

/**
 * The bar an instant falls in: the last of `times` (ascending) at or before it, else the first. Given how
 * long a bar is, an instant after the last bar has ended falls in none: null.
 */
export function barAt(times: readonly number[], at: number, length = Infinity): number | null {
  const last = times.at(-1);
  if (last !== undefined && at >= last + length) return null;
  let bar: number | null = times[0] ?? null;
  for (const time of times) {
    if (time > at) break;
    bar = time;
  }
  return bar;
}
