"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  createChart,
  createSeriesMarkers,
  CrosshairMode,
  HistogramSeries,
  LineStyle,
  type IChartApi,
  type IPriceLine,
  type ISeriesApi,
  type ISeriesMarkersPluginApi,
  type MouseEventParams,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useLocalStore } from "@/hooks/use-local-store";
import { useClientMinute } from "@/hooks/use-market-clock";
import { usePreference } from "@/hooks/use-preference";
import { LANGUAGE_TAGS } from "@/i18n/routing";
import { fetchStockChart } from "@/lib/api/client";
import { STOCK_RANGES, type BarPrices, type StockChart, type StockRange } from "@/lib/api/types";
import { CHART_KINDS, chartKindOf, chartKindStore, type ChartKind } from "@/lib/chart-kind";
import { barAt, chartSeconds, hasBars } from "@/lib/charts";
import { formatCompactNumber, formatMonthDay, formatPrice } from "@/lib/format";
import { etWallClock, formatEtTime } from "@/lib/market/session";
import { cn } from "@/lib/utils";

const CHART_HEIGHT = 340;

/** How long a point of the 1-day chart, the one chart with an ignition, is: 5 minutes (docs/api.md §5.2). */
const DAY_BAR_SECONDS = 5 * 60;

/**
 * The bar the ignition goes on, or null when there is none or the chart does not reach it yet: during the
 * day the minute bars come in rounds every 2 hours, so the ignition can be later than the last of them
 * (docs/api.md §5.2, §7).
 */
function ignitionBarOf(chart: StockChart, times: readonly number[] = chart.points.map(chartSeconds)): number | null {
  return chart.ignition ? barAt(times, chartSeconds({ time: chart.ignition.at }), DAY_BAR_SECONDS) : null;
}

/** The series that draws the prices: candlesticks, or the closes as a line over an area. */
type PriceSeries = { kind: "candles"; series: ISeriesApi<"Candlestick"> } | { kind: "line"; series: ISeriesApi<"Area"> };

interface ChartHandles {
  chart: IChartApi;
  prices: PriceSeries;
  volume: ISeriesApi<"Histogram">;
  markers: ISeriesMarkersPluginApi<Time>;
  previousClose: IPriceLine | null;
}

/** What the crosshair is on: a candle's four prices, or the line's price (`bar` is then null), and the volume. */
interface Hovered {
  bar: BarPrices | null;
  price: number;
  volume: number | null;
}

/** The theme's colours, read from the CSS tokens so the chart follows the reader's theme and up/down setting. */
function themeColors() {
  const style = getComputedStyle(document.documentElement);
  const token = (name: string) => style.getPropertyValue(name).trim();
  return {
    up: token("--up"),
    down: token("--down"),
    border: token("--border"),
    muted: token("--muted-foreground"),
    warn: token("--warn"),
    background: token("--background"),
    font: getComputedStyle(document.body).fontFamily,
  };
}

/** "#22ab94" → "rgba(34, 171, 148, 0.3)". */
function withAlpha(hex: string, alpha: number): string {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? value.replace(/(.)/g, "$1$1") : value;
  const n = Number.parseInt(full, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Chart times are New York wall-clock readings stored as UTC, so they print with UTC getters. */
function formatChartTime(seconds: number, chart: StockChart): string {
  const d = new Date(seconds * 1000);
  const date = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  const clock = `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
  if (!chart.intraday) return date;
  return chart.range === "1d" ? clock : `${pad(d.getUTCMonth() + 1)}/${pad(d.getUTCDate())} ${clock}`;
}

/** Axis and crosshair prices: four decimals only for a sub-dime stock (the axis also shows 0 on a wide range). */
const priceText = (price: number) => price.toFixed(price !== 0 && Math.abs(price) < 0.1 ? 4 : 2);

/** The range tabs and the chart-type switch look alike. */
const optionClass = (selected: boolean) =>
  cn("h-[34px] rounded-md px-3 text-[13px]", selected ? "bg-primary-soft font-semibold text-primary-text" : "text-muted-foreground hover:text-foreground");

/**
 * 价格走势: the price over a chosen range (TradingView Lightweight Charts) as candlesticks (K 线) or,
 * if the reader prefers, as a line, with volume underneath, the previous close and today's ignition on
 * the 1-day view. Other ranges load on demand; the choice of candlesticks or line is remembered.
 *
 * The 1-day chart (`initial`) has no points until the day's minute bars reach the database: the chart
 * then opens on `fallback`, the shortest longer range that has prices, and the 1-day tab says why it
 * is empty. `tradeDate` is the day the page is about.
 */
export function PriceChart({
  symbol,
  initial,
  fallback,
  tradeDate,
  generatedAt,
}: {
  symbol: string;
  initial: StockChart;
  fallback?: StockChart;
  tradeDate: string;
  generatedAt: number;
}) {
  const t = useTranslations("Stock.chart");
  const locale = useLocale();
  const [range, setRange] = useState<StockRange>(initial.points.length === 0 && fallback ? fallback.range : "1d");
  const browser = useClientMinute() !== null;
  // The charts that came with the page need no request.
  const seeded = range === "1d" ? initial : range === fallback?.range ? fallback : undefined;
  const { data: chart, isError, isPlaceholderData } = useQuery({
    queryKey: ["stock-chart", locale, symbol, range],
    queryFn: () => fetchStockChart(locale, symbol, range),
    initialData: seeded,
    initialDataUpdatedAt: seeded ? generatedAt : undefined,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    // Only in the browser: a disabled query also skips the staleness check while prerendering.
    enabled: browser,
  });

  // Candlesticks need each point's four prices; without them there is only the line, and no choice to offer.
  const drawable = !chart || hasBars(chart.points);
  const preferred = chartKindOf(useLocalStore(chartKindStore));
  const kind: ChartKind = drawable ? preferred : "line";

  const container = useRef<HTMLDivElement>(null);
  const handles = useRef<ChartHandles | null>(null);
  const [hovered, setHovered] = useState<Hovered | null>(null);
  const theme = usePreference("theme");
  const upDown = usePreference("upDown");

  useEffect(() => {
    const chartApi = createChart(container.current!, {
      autoSize: true,
      // The library's attribution is in the site footer instead (SiteFooter).
      layout: { attributionLogo: false },
      // A summary chart: the page scrolls past it instead of the chart zooming.
      handleScroll: false,
      handleScale: false,
      // On candlesticks the crosshair moves freely, to read a wick's price off the axis; on the line it follows the line.
      crosshair: { mode: kind === "candles" ? CrosshairMode.Normal : CrosshairMode.Magnet },
      // `entireTextOnly` drops a label that would be cut off at the top or bottom edge.
      rightPriceScale: { borderVisible: false, entireTextOnly: true, scaleMargins: { top: 0.08, bottom: 0.24 } },
      timeScale: { borderVisible: false, fixLeftEdge: true, fixRightEdge: true, secondsVisible: false },
    });
    const prices: PriceSeries =
      kind === "candles"
        ? { kind, series: chartApi.addSeries(CandlestickSeries, { borderVisible: false, priceLineVisible: false }) }
        : { kind, series: chartApi.addSeries(AreaSeries, { lineWidth: 2, priceLineVisible: false }) };
    const volume = chartApi.addSeries(HistogramSeries, {
      priceScaleId: "volume",
      priceFormat: { type: "volume" },
      lastValueVisible: false,
      priceLineVisible: false,
    });
    chartApi.priceScale("volume").applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });

    // The numbers under the crosshair, shown above the chart. The crosshair moves far more often than it changes bars.
    let hoveredTime: Time | undefined;
    chartApi.subscribeCrosshairMove((event: MouseEventParams<Time>) => {
      const price = event.seriesData.get(prices.series);
      const time = price ? event.time : undefined;
      if (time === hoveredTime) return;
      hoveredTime = time;
      if (!price) return setHovered(null);
      const bars = event.seriesData.get(volume);
      const traded = bars && "value" in bars ? bars.value : null;
      if ("open" in price) setHovered({ bar: { open: price.open, high: price.high, low: price.low, close: price.close }, price: price.close, volume: traded });
      else if ("value" in price) setHovered({ bar: null, price: price.value, volume: traded });
    });

    handles.current = { chart: chartApi, prices, volume, markers: createSeriesMarkers(prices.series, []), previousClose: null };
    return () => {
      chartApi.remove();
      handles.current = null;
      setHovered(null);
    };
  }, [kind]);

  useEffect(() => {
    const h = handles.current;
    if (!h || !chart) return;
    const colors = themeColors();
    const points = chart.points;
    const reference = chart.previousClose ?? points[0]?.price ?? 0;
    const times = points.map(chartSeconds);

    h.chart.applyOptions({
      layout: {
        background: { type: ColorType.Solid, color: colors.background },
        textColor: colors.muted,
        fontFamily: colors.font,
        fontSize: 11,
      },
      grid: { vertLines: { visible: false }, horzLines: { color: colors.border } },
      timeScale: { timeVisible: chart.intraday },
      localization: {
        locale: LANGUAGE_TAGS[locale],
        priceFormatter: priceText,
        timeFormatter: (time: Time) => formatChartTime(time as number, chart),
      },
    });
    if (h.prices.kind === "candles") {
      h.prices.series.applyOptions({ upColor: colors.up, downColor: colors.down, wickUpColor: colors.up, wickDownColor: colors.down });
      h.prices.series.setData(points.map((p, i) => ({ time: times[i] as UTCTimestamp, open: p.open, high: p.high, low: p.low, close: p.close })));
    } else {
      const line = (points.at(-1)?.price ?? 0) >= reference ? colors.up : colors.down;
      h.prices.series.applyOptions({ lineColor: line, topColor: withAlpha(line, 0.32), bottomColor: withAlpha(line, 0.02) });
      h.prices.series.setData(points.map((p, i) => ({ time: times[i] as UTCTimestamp, value: p.price })));
    }
    // Volume takes its candle's colour; under the line, a point is up when it is not below the one before.
    const rose = (i: number) => (h.prices.kind === "candles" ? points[i].close >= points[i].open : points[i].price >= (points[i - 1]?.price ?? reference));
    h.volume.setData(points.map((p, i) => ({ time: times[i] as UTCTimestamp, value: p.volume, color: withAlpha(rose(i) ? colors.up : colors.down, 0.55) })));

    if (h.previousClose) h.prices.series.removePriceLine(h.previousClose);
    h.previousClose = chart.previousClose
      ? h.prices.series.createPriceLine({
          price: chart.previousClose,
          color: colors.muted,
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: "",
        })
      : null;
    // Points come every few minutes and an ignition at any second: the marker sits on the bar it falls in,
    // on the line itself or above the candle. One the chart does not reach yet is in the legend instead.
    const ignitionBar = ignitionBarOf(chart, times);
    h.markers.setMarkers(
      chart.ignition && ignitionBar !== null
        ? [
            {
              time: ignitionBar as UTCTimestamp,
              position: h.prices.kind === "candles" ? "aboveBar" : "inBar",
              shape: "circle",
              color: colors.warn,
              text: t("ignitionMarker", { time: formatEtTime(chart.ignition.at) }),
              size: 1.2,
            },
          ]
        : [],
    );
    h.chart.timeScale().fitContent();
  }, [chart, kind, theme, upDown, locale, t]);

  // While another range loads, the chart keeps showing the one before.
  const loaded = chart && !isPlaceholderData ? chart : null;
  const points = loaded?.points ?? [];
  // Minute bars exist only for days the board watched the stock, and arrive after the day: a range can be empty.
  const emptyMessage = !loaded || points.length > 0 ? null : loaded.range === "1d" ? t("emptyDay", { date: formatMonthDay(tradeDate) }) : t("empty");
  // The 5-day chart is minute bars too, so it stops short of a day that has none yet.
  const lastPoint = loaded?.range === "5d" ? loaded.points.at(-1) : undefined;
  const lastDay = lastPoint ? etWallClock(new Date(lastPoint.time)).date : null;
  const endsEarly = lastDay !== null && lastDay < tradeDate ? t("endsEarly", { date: formatMonthDay(lastDay) }) : null;
  // What is drawn, in words: candlesticks reach their highs and lows, the line only the closes.
  const candles = kind === "candles";
  const summary = isError
    ? t("loadFailed")
    : !loaded
      ? t("loading")
      : (emptyMessage ??
        t("summary", {
          symbol,
          range: t(`ranges.${loaded.range}`),
          from: formatPrice(candles ? points[0].open : points[0].price),
          to: formatPrice(points[points.length - 1].price),
          high: formatPrice(Math.max(...points.map((p) => (candles ? p.high : p.price)))),
          low: formatPrice(Math.min(...points.map((p) => (candles ? p.low : p.price)))),
        }));
  const readout: (readonly [key: "open" | "high" | "low" | "close" | "price", value: number])[] = hovered?.bar
    ? [
        ["open", hovered.bar.open],
        ["high", hovered.bar.high],
        ["low", hovered.bar.low],
        ["close", hovered.bar.close],
      ]
    : hovered
      ? [["price", hovered.price]]
      : [];

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <div role="tablist" aria-label={t("rangesLabel")} className="flex gap-0.5">
          {STOCK_RANGES.map((r) => (
            <button key={r} type="button" role="tab" aria-selected={r === range} onClick={() => setRange(r)} className={optionClass(r === range)}>
              {t(`ranges.${r}`)}
            </button>
          ))}
        </div>
        {drawable ? (
          <>
            {/* Narrow screens put the switch on a line of its own, where a divider would dangle. */}
            <span aria-hidden="true" className="hidden h-4 w-px bg-border sm:block" />
            <div role="group" aria-label={t("kindLabel")} className="flex gap-0.5">
              {CHART_KINDS.map((option) => (
                <button key={option} type="button" aria-pressed={option === kind} onClick={() => chartKindStore.write(option)} className={optionClass(option === kind)}>
                  {t(`kinds.${option}`)}
                </button>
              ))}
            </div>
          </>
        ) : null}
        {loaded?.range === "1d" && loaded.previousClose && !emptyMessage ? (
          <span className="ml-auto flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span aria-hidden="true" className="h-0.5 w-2.5 bg-muted-foreground" />
              {t("previousClose", { price: formatPrice(loaded.previousClose) })}
            </span>
            {loaded.ignition ? (
              ignitionBarOf(loaded) !== null ? (
                <span className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-2 rounded-full bg-warn" />
                  {t("ignitionPoint")}
                </span>
              ) : (
                <span>{t("ignitionLater", { time: formatEtTime(loaded.ignition.at) })}</span>
              )
            ) : null}
          </span>
        ) : endsEarly ? (
          <span className="ml-auto text-xs text-muted-foreground">{endsEarly}</span>
        ) : null}
      </div>
      <div className="relative">
        {/* `isolate` keeps the library's canvases, which carry z-indexes, below what follows. */}
        <div ref={container} role="img" aria-label={summary} className="relative isolate w-full border-b border-border" style={{ height: CHART_HEIGHT }} />
        {hovered ? (
          // For the eye only: it changes with every move of the pointer.
          <p aria-hidden="true" className="pointer-events-none absolute top-0 left-0 flex flex-wrap gap-x-3 text-[11px] leading-4 text-muted-foreground tabular-nums">
            {readout.map(([key, value]) => (
              <span key={key}>
                {t(`readout.${key}`)} <span className="text-foreground">{priceText(value)}</span>
              </span>
            ))}
            {hovered.volume !== null ? (
              <span>
                {t("readout.volume")} <span className="text-foreground">{formatCompactNumber(hovered.volume, locale)}</span>
              </span>
            ) : null}
          </p>
        ) : null}
        {emptyMessage ? (
          <p className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center text-[13px] text-muted-foreground">
            {emptyMessage}
          </p>
        ) : null}
      </div>
      {isError ? <p className="pt-2 text-[13px] text-down">{t("loadFailed")}</p> : null}
    </div>
  );
}
