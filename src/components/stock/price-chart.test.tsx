import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchStockChart } from "@/lib/api/client";
import type { StockChart } from "@/lib/api/types";
import { DAY_CHART, EMPTY_DAY_CHART_RESPONSE, FIVE_DAY_CHART_ENDING_EARLY, MONTH_CHART } from "@/test/api-v1-examples";
import { renderWithProviders } from "@/test/render";
import { PriceChart } from "./price-chart";

// The library draws on a canvas, which jsdom lacks: a stand-in records what the component hands it.
// The end-to-end tests cover the drawing in a real browser.
const drawn = vi.hoisted(() => ({
  charts: [] as { options: Record<string, unknown>; applied: Record<string, unknown>[]; removed: boolean }[],
  series: [] as { type: string; data: unknown[]; api: object }[],
  crosshair: null as ((event: { time?: unknown; seriesData: Map<object, unknown> }) => void) | null,
  markers: [] as unknown[],
}));

vi.mock("lightweight-charts", () => {
  const addSeries = (type: string) => {
    const api = {
      applyOptions: vi.fn(),
      setData: (data: unknown[]) => {
        record.data = data;
      },
      createPriceLine: vi.fn(() => ({})),
      removePriceLine: vi.fn(),
    };
    const record = { type, data: [] as unknown[], api };
    drawn.series.push(record);
    return api;
  };
  return {
    AreaSeries: "Area",
    CandlestickSeries: "Candlestick",
    HistogramSeries: "Histogram",
    ColorType: { Solid: "solid" },
    CrosshairMode: { Normal: 0, Magnet: 1 },
    LineStyle: { Dashed: 2 },
    createChart: (_container: HTMLElement, options: Record<string, unknown>) => {
      const chart = { options, applied: [] as Record<string, unknown>[], removed: false };
      drawn.charts.push(chart);
      return {
        addSeries,
        applyOptions: (applied: Record<string, unknown>) => {
          chart.applied.push(applied);
        },
        priceScale: () => ({ applyOptions: vi.fn() }),
        timeScale: () => ({ fitContent: vi.fn() }),
        subscribeCrosshairMove: (handler: typeof drawn.crosshair) => {
          drawn.crosshair = handler;
        },
        remove: () => {
          chart.removed = true;
        },
      };
    },
    createSeriesMarkers: () => ({
      setMarkers: (markers: unknown[]) => {
        drawn.markers = markers;
      },
    }),
  };
});

vi.mock("@/lib/api/client", () => ({ fetchStockChart: vi.fn() }));
const fetchChart = vi.mocked(fetchStockChart);

beforeEach(() => {
  drawn.charts.length = 0;
  drawn.series.length = 0;
  drawn.crosshair = null;
  drawn.markers = [];
  fetchChart.mockReset();
});

/** The chart as the stock page renders it, with data fresh enough that the charts it came with are not asked for again. */
function renderChart(charts: { initial: StockChart; fallback?: StockChart }, tradeDate: string, locale: "zh" | "en" = "zh") {
  return renderWithProviders(<PriceChart symbol="KRVX" {...charts} tradeDate={tradeDate} generatedAt={Date.now()} />, { locale });
}

const selectedTab = () => screen.getByRole("tab", { selected: true }).textContent;
/** The series of a type on the chart that is on the page now (the switch replaces the chart). */
const seriesOf = (type: string) => drawn.series.findLast((series) => series.type === type);
const pointsOf = (type: string) => seriesOf(type)?.data ?? [];
const pressed = (name: string) => screen.getByRole("button", { name }).getAttribute("aria-pressed");
/** The 1-day chart with its ignition at another instant. */
const dayChartIgnitedAt = (at: string): StockChart => ({ ...(DAY_CHART as Extract<StockChart, { intraday: true }>), ignition: { at } });

/** Points as the API sent them before the four prices (docs/api.md §5.2): the close alone. */
function withoutBars(chart: StockChart): StockChart {
  const points = chart.points.map((point) => {
    const copy: Partial<typeof point> = { ...point };
    delete copy.open;
    delete copy.high;
    delete copy.low;
    delete copy.close;
    return copy;
  });
  return { ...chart, points } as StockChart;
}

describe("PriceChart", () => {
  it("opens on the 1-day chart as candlesticks, with the previous close and the ignition", () => {
    renderChart({ initial: DAY_CHART }, "2026-12-03");
    expect(selectedTab()).toBe("1日");
    expect(pressed("K线")).toBe("true");
    expect(pressed("线条")).toBe("false");
    // Candlesticks reach from the first open to the last close, through the highest high and the lowest low.
    expect(screen.getByRole("img", { name: "KRVX 1日走势：从 $1.58 到 $2.05，最高 $2.10，最低 $1.57" })).toBeInTheDocument();
    expect(pointsOf("Candlestick")).toEqual([
      { time: expect.any(Number), open: 1.58, high: 1.62, low: 1.57, close: 1.6 },
      { time: expect.any(Number), open: 1.6, high: 1.78, low: 1.59, close: 1.75 },
      { time: expect.any(Number), open: 1.75, high: 2.1, low: 1.74, close: 2.05 },
    ]);
    expect(pointsOf("Histogram")).toHaveLength(3);
    expect(seriesOf("Area")).toBeUndefined();
    expect(screen.getByText("昨收 $1.57")).toBeInTheDocument();
    expect(screen.getByText("点火点")).toBeInTheDocument();
    expect(drawn.markers).toEqual([expect.objectContaining({ position: "aboveBar", text: "点火 06:56" })]);
    // The library's logo stays off the chart: the site footer credits it.
    expect(drawn.charts[0].options).toMatchObject({ layout: { attributionLogo: false } });
    expect(fetchChart).not.toHaveBeenCalled();
  });

  it("leaves the price axis unlabelled below 0, where the room kept for the volume can reach on a wide range", () => {
    renderChart({ initial: DAY_CHART }, "2026-12-03");
    const localization = drawn.charts[0].applied.findLast((options) => options.localization)?.localization as {
      tickmarksPriceFormatter: (prices: number[]) => string[];
    };
    expect(localization.tickmarksPriceFormatter([-0.2, 5.551115123125783e-17, 0.2])).toEqual(["", "0.00", "0.20"]);
  });

  it("puts an ignition the day's minute bars do not reach yet in the legend, not on the last bar (§5.2)", () => {
    // During the day the minute bars come every 2 hours, the ignition as it happens: the last bar is 07:00–07:05.
    const { unmount } = renderChart({ initial: dayChartIgnitedAt("2026-12-03T07:04:59-05:00") }, "2026-12-03");
    expect(drawn.markers).toEqual([expect.objectContaining({ text: "点火 07:04" })]);
    expect(screen.getByText("点火点")).toBeInTheDocument();
    unmount();

    renderChart({ initial: dayChartIgnitedAt("2026-12-03T07:05:00-05:00") }, "2026-12-03");
    expect(drawn.markers).toEqual([]);
    expect(screen.queryByText("点火点")).not.toBeInTheDocument();
    expect(screen.getByText("点火 07:05，走势还没到那时")).toBeInTheDocument();
  });

  it("says so in English too", () => {
    renderChart({ initial: dayChartIgnitedAt("2026-12-03T08:40:00-05:00") }, "2026-12-03", "en");
    expect(drawn.markers).toEqual([]);
    expect(screen.getByText("Ignited 08:40; the chart does not reach it yet")).toBeInTheDocument();
  });

  it("switches to a line of the closes and back, and remembers the choice for every stock page", async () => {
    const user = userEvent.setup();
    const { unmount } = renderChart({ initial: DAY_CHART }, "2026-12-03");
    await user.click(screen.getByRole("button", { name: "线条" }));

    expect(pressed("线条")).toBe("true");
    expect(pointsOf("Area")).toEqual([
      { time: expect.any(Number), value: 1.6 },
      { time: expect.any(Number), value: 1.75 },
      { time: expect.any(Number), value: 2.05 },
    ]);
    expect(drawn.charts.filter((chart) => !chart.removed)).toHaveLength(1);
    expect(screen.getByRole("img", { name: "KRVX 1日走势：从 $1.60 到 $2.05，最高 $2.05，最低 $1.60" })).toBeInTheDocument();
    expect(drawn.markers).toEqual([expect.objectContaining({ position: "inBar" })]);
    expect(JSON.parse(window.localStorage.getItem("yj-chart-kind")!)).toBe("line");

    unmount();
    renderChart({ initial: DAY_CHART }, "2026-12-03");
    expect(pressed("线条")).toBe("true");
    await user.click(screen.getByRole("button", { name: "K线" }));
    expect(pressed("K线")).toBe("true");
    expect(pointsOf("Candlestick")).toHaveLength(3);
  });

  it("draws the line, and offers no switch, when the API sends no bars", () => {
    renderChart({ initial: withoutBars(DAY_CHART) }, "2026-12-03");
    expect(screen.queryByRole("group", { name: "图表类型" })).not.toBeInTheDocument();
    expect(seriesOf("Candlestick")).toBeUndefined();
    expect(pointsOf("Area")).toHaveLength(3);
    expect(screen.getByRole("img", { name: "KRVX 1日走势：从 $1.60 到 $2.05，最高 $2.05，最低 $1.60" })).toBeInTheDocument();
  });

  it("reads out the bar under the crosshair", () => {
    renderChart({ initial: DAY_CHART }, "2026-12-03");
    const bars = seriesOf("Candlestick")!.api;
    const volume = seriesOf("Histogram")!.api;
    act(() =>
      drawn.crosshair!({
        time: 1,
        seriesData: new Map<object, unknown>([
          [bars, { time: 1, open: 1.6, high: 1.78, low: 1.59, close: 1.75 }],
          [volume, { time: 1, value: 480000 }],
        ]),
      }),
    );
    expect(screen.getByText((_, node) => node?.tagName === "P" && node.textContent === "开 1.60高 1.78低 1.59收 1.75量 48万")).toBeInTheDocument();

    act(() => drawn.crosshair!({ seriesData: new Map() }));
    expect(screen.queryByText(/^开/)).not.toBeInTheDocument();
  });

  it("opens on the shortest range with prices when the day's minute bars are not in yet, and says where it stops", () => {
    renderChart({ initial: EMPTY_DAY_CHART_RESPONSE, fallback: FIVE_DAY_CHART_ENDING_EARLY }, "2026-12-04");
    expect(selectedTab()).toBe("5日");
    expect(screen.getByRole("img", { name: "KRVX 5日走势：从 $1.52 到 $2.71，最高 $2.75，最低 $1.48" })).toBeInTheDocument();
    expect(screen.getByText("走势到 12/3 为止，之后的分钟线还没有")).toBeInTheDocument();
    expect(pointsOf("Candlestick")).toHaveLength(3);
    expect(fetchChart).not.toHaveBeenCalled();
  });

  it("says on the 1-day tab that the day's minute bars are not in yet, instead of drawing an empty chart without a word", async () => {
    const user = userEvent.setup();
    renderChart({ initial: EMPTY_DAY_CHART_RESPONSE, fallback: FIVE_DAY_CHART_ENDING_EARLY }, "2026-12-04");
    await user.click(screen.getByRole("tab", { name: "1日" }));

    expect(selectedTab()).toBe("1日");
    const message = "12/4 的分钟线还没有，暂时没有 1 日走势。";
    expect(screen.getByText(message)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: message })).toBeInTheDocument();
    // An empty day has nothing for the legend to explain.
    expect(screen.queryByText("昨收 $1.57")).not.toBeInTheDocument();
    expect(screen.queryByText("点火点")).not.toBeInTheDocument();
    expect(pointsOf("Candlestick")).toHaveLength(0);
    expect(fetchChart).not.toHaveBeenCalled();
  });

  it("keeps the 1-day tab when nothing has prices", () => {
    renderChart({ initial: EMPTY_DAY_CHART_RESPONSE }, "2026-12-04", "en");
    expect(selectedTab()).toBe("1D");
    expect(screen.getByText("The minute bars for 12/4 are not in yet, so there is no 1-day chart for now.")).toBeInTheDocument();
  });

  it("loads the other ranges when they are chosen", async () => {
    const user = userEvent.setup();
    const emptyHalfYear: StockChart = { range: "6m", intraday: false, previousClose: null, points: [], ignition: null };
    fetchChart.mockImplementation(async (_locale, _symbol, range) => (range === "1m" ? MONTH_CHART : emptyHalfYear));
    renderChart({ initial: EMPTY_DAY_CHART_RESPONSE, fallback: FIVE_DAY_CHART_ENDING_EARLY }, "2026-12-04");

    await user.click(screen.getByRole("tab", { name: "1月" }));
    expect(await screen.findByRole("img", { name: "KRVX 1月走势：从 $1.60 到 $2.30，最高 $5.62，最低 $1.52" })).toBeInTheDocument();
    expect(fetchChart).toHaveBeenCalledWith("zh", "KRVX", "1m");
    // Daily bars include the latest day, so there is nothing to add.
    expect(screen.queryByText(/为止/)).not.toBeInTheDocument();
    expect(pointsOf("Candlestick")).toHaveLength(3);

    await user.click(screen.getByRole("tab", { name: "6月" }));
    expect(await screen.findByText("这段时间没有价格数据。")).toBeInTheDocument();
    await waitFor(() => expect(pointsOf("Candlestick")).toHaveLength(0));
  });

  it("says so when a range cannot be loaded", async () => {
    const user = userEvent.setup();
    fetchChart.mockRejectedValue(new Error("HTTP 502"));
    renderChart({ initial: DAY_CHART }, "2026-12-03");
    await user.click(screen.getByRole("tab", { name: "5日" }));
    expect(await screen.findByText("走势加载失败，请稍后再试。")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "走势加载失败，请稍后再试。" })).toBeInTheDocument();
  });
});
