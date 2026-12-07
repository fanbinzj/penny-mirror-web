"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  AreaSeries,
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
  type Time,
  type UTCTimestamp,
} from "lightweight-charts";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useClientMinute } from "@/hooks/use-market-clock";
import { usePreference } from "@/hooks/use-preference";
import { LANGUAGE_TAGS } from "@/i18n/routing";
import { fetchStockChart } from "@/lib/api/client";
import { STOCK_RANGES, type StockChart, type StockRange } from "@/lib/api/types";
import { barAt, chartSeconds } from "@/lib/charts";
import { formatMonthDay, formatPrice } from "@/lib/format";
import { etWallClock, formatEtTime } from "@/lib/market/session";
import { cn } from "@/lib/utils";

const CHART_HEIGHT = 340;

interface ChartHandles {
  chart: IChartApi;
  area: ISeriesApi<"Area">;
  volume: ISeriesApi<"Histogram">;
  markers: ISeriesMarkersPluginApi<Time>;
  previousClose: IPriceLine | null;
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

/**
 * 价格走势: the price over a chosen range (TradingView Lightweight Charts), with volume underneath,
 * the previous close and today's ignition on the 1-day view. Other ranges load on demand.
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

  const container = useRef<HTMLDivElement>(null);
  const handles = useRef<ChartHandles | null>(null);
  const theme = usePreference("theme");
  const upDown = usePreference("upDown");

  useEffect(() => {
    const chartApi = createChart(container.current!, {
      autoSize: true,
      // A summary chart: the page scrolls past it instead of the chart zooming.
      handleScroll: false,
      handleScale: false,
      crosshair: { mode: CrosshairMode.Magnet },
      rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.08, bottom: 0.24 } },
      timeScale: { borderVisible: false, fixLeftEdge: true, fixRightEdge: true, secondsVisible: false },
    });
    const area = chartApi.addSeries(AreaSeries, { lineWidth: 2, priceLineVisible: false });
    const volume = chartApi.addSeries(HistogramSeries, {
      priceScaleId: "volume",
      priceFormat: { type: "volume" },
      lastValueVisible: false,
      priceLineVisible: false,
    });
    chartApi.priceScale("volume").applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    handles.current = { chart: chartApi, area, volume, markers: createSeriesMarkers(area, []), previousClose: null };
    return () => {
      chartApi.remove();
      handles.current = null;
    };
  }, []);

  useEffect(() => {
    const h = handles.current;
    if (!h || !chart) return;
    const colors = themeColors();
    const points = chart.points;
    const reference = chart.previousClose ?? points[0]?.price ?? 0;
    const rising = (points.at(-1)?.price ?? 0) >= reference;
    const line = rising ? colors.up : colors.down;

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
    h.area.applyOptions({ lineColor: line, topColor: withAlpha(line, 0.32), bottomColor: withAlpha(line, 0.02) });
    const times = points.map(chartSeconds);
    h.area.setData(points.map((p, i) => ({ time: times[i] as UTCTimestamp, value: p.price })));
    h.volume.setData(
      points.map((p, i) => ({
        time: times[i] as UTCTimestamp,
        value: p.volume,
        color: withAlpha(p.price >= (points[i - 1]?.price ?? reference) ? colors.up : colors.down, 0.55),
      })),
    );

    if (h.previousClose) h.area.removePriceLine(h.previousClose);
    h.previousClose = chart.previousClose
      ? h.area.createPriceLine({
          price: chart.previousClose,
          color: colors.muted,
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: "",
        })
      : null;
    // Points come every few minutes and an ignition at any second: the marker sits on the bar it falls in.
    const ignitionBar = chart.ignition ? barAt(times, chartSeconds({ time: chart.ignition.at })) : null;
    h.markers.setMarkers(
      chart.ignition && ignitionBar !== null
        ? [{ time: ignitionBar as UTCTimestamp, position: "inBar", shape: "circle", color: colors.warn, text: t("ignitionMarker", { time: formatEtTime(chart.ignition.at) }), size: 1.2 }]
        : [],
    );
    h.chart.timeScale().fitContent();
  }, [chart, theme, upDown, locale, t]);

  // While another range loads, the chart keeps showing the one before.
  const loaded = chart && !isPlaceholderData ? chart : null;
  const prices = loaded?.points.map((p) => p.price) ?? [];
  // Minute bars exist only for days the board watched the stock, and arrive after the day: a range can be empty.
  const emptyMessage = !loaded || prices.length > 0 ? null : loaded.range === "1d" ? t("emptyDay", { date: formatMonthDay(tradeDate) }) : t("empty");
  // The 5-day chart is minute bars too, so it stops short of a day that has none yet.
  const lastPoint = loaded?.range === "5d" ? loaded.points.at(-1) : undefined;
  const lastDay = lastPoint ? etWallClock(new Date(lastPoint.time)).date : null;
  const endsEarly = lastDay !== null && lastDay < tradeDate ? t("endsEarly", { date: formatMonthDay(lastDay) }) : null;
  const summary = isError
    ? t("loadFailed")
    : !loaded
      ? t("loading")
      : (emptyMessage ??
        t("summary", {
          symbol,
          range: t(`ranges.${loaded.range}`),
          from: formatPrice(prices[0]),
          to: formatPrice(prices[prices.length - 1]),
          high: formatPrice(Math.max(...prices)),
          low: formatPrice(Math.min(...prices)),
        }));

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label={t("rangesLabel")} className="flex gap-0.5">
          {STOCK_RANGES.map((r) => (
            <button
              key={r}
              type="button"
              role="tab"
              aria-selected={r === range}
              onClick={() => setRange(r)}
              className={cn(
                "h-[34px] rounded-md px-3 text-[13px]",
                r === range ? "bg-primary-soft font-semibold text-primary-text" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t(`ranges.${r}`)}
            </button>
          ))}
        </div>
        {loaded?.range === "1d" && loaded.previousClose && !emptyMessage ? (
          <span className="ml-auto flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span aria-hidden="true" className="h-0.5 w-2.5 bg-muted-foreground" />
              {t("previousClose", { price: formatPrice(loaded.previousClose) })}
            </span>
            {loaded.ignition ? (
              <span className="flex items-center gap-1.5">
                <span aria-hidden="true" className="size-2 rounded-full bg-warn" />
                {t("ignitionPoint")}
              </span>
            ) : null}
          </span>
        ) : endsEarly ? (
          <span className="ml-auto text-xs text-muted-foreground">{endsEarly}</span>
        ) : null}
      </div>
      <div className="relative">
        {/* `isolate` keeps the library's canvases, which carry z-indexes, below the message that follows. */}
        <div ref={container} role="img" aria-label={summary} className="relative isolate w-full border-b border-border" style={{ height: CHART_HEIGHT }} />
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
