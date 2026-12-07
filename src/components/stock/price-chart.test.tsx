import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchStockChart } from "@/lib/api/client";
import type { StockChart } from "@/lib/api/types";
import { DAY_CHART, EMPTY_DAY_CHART_RESPONSE, FIVE_DAY_CHART_ENDING_EARLY, MONTH_CHART } from "@/test/api-v1-examples";
import { renderWithProviders } from "@/test/render";
import { PriceChart } from "./price-chart";

// The library draws on a canvas, which jsdom lacks: a stand-in records what the component hands it.
// The end-to-end tests cover the drawing in a real browser.
const drawn = vi.hoisted(() => ({ series: [] as { type: string; data: unknown[] }[] }));

vi.mock("lightweight-charts", () => {
  const addSeries = (type: string) => {
    const record = { type, data: [] as unknown[] };
    drawn.series.push(record);
    return {
      applyOptions: vi.fn(),
      setData: (data: unknown[]) => {
        record.data = data;
      },
      createPriceLine: vi.fn(() => ({})),
      removePriceLine: vi.fn(),
    };
  };
  return {
    AreaSeries: "Area",
    HistogramSeries: "Histogram",
    ColorType: { Solid: "solid" },
    CrosshairMode: { Magnet: 1 },
    LineStyle: { Dashed: 2 },
    createChart: () => ({
      addSeries,
      applyOptions: vi.fn(),
      priceScale: () => ({ applyOptions: vi.fn() }),
      timeScale: () => ({ fitContent: vi.fn() }),
      remove: vi.fn(),
    }),
    createSeriesMarkers: () => ({ setMarkers: vi.fn() }),
  };
});

vi.mock("@/lib/api/client", () => ({ fetchStockChart: vi.fn() }));
const fetchChart = vi.mocked(fetchStockChart);

beforeEach(() => {
  drawn.series.length = 0;
  fetchChart.mockReset();
});

/** The chart as the stock page renders it, with data fresh enough that the charts it came with are not asked for again. */
function renderChart(charts: { initial: StockChart; fallback?: StockChart }, tradeDate: string, locale: "zh" | "en" = "zh") {
  return renderWithProviders(<PriceChart symbol="KRVX" {...charts} tradeDate={tradeDate} generatedAt={Date.now()} />, { locale });
}

const selectedTab = () => screen.getByRole("tab", { selected: true }).textContent;
const pointsOf = (type: string) => drawn.series.find((series) => series.type === type)?.data ?? [];

describe("PriceChart", () => {
  it("opens on the 1-day chart, with the previous close and the ignition in the legend", () => {
    renderChart({ initial: DAY_CHART }, "2026-12-03");
    expect(selectedTab()).toBe("1日");
    expect(screen.getByRole("img", { name: "KRVX 1日走势：从 $1.60 到 $2.05，最高 $2.05，最低 $1.60" })).toBeInTheDocument();
    expect(screen.getByText("昨收 $1.57")).toBeInTheDocument();
    expect(screen.getByText("点火点")).toBeInTheDocument();
    expect(pointsOf("Area")).toHaveLength(3);
    expect(pointsOf("Histogram")).toHaveLength(3);
    expect(fetchChart).not.toHaveBeenCalled();
  });

  it("opens on the shortest range with prices when the day's minute bars are not in yet, and says where it stops", () => {
    renderChart({ initial: EMPTY_DAY_CHART_RESPONSE, fallback: FIVE_DAY_CHART_ENDING_EARLY }, "2026-12-04");
    expect(selectedTab()).toBe("5日");
    expect(screen.getByRole("img", { name: /^KRVX 5日走势：从 \$1\.50 到 \$2\.71/ })).toBeInTheDocument();
    expect(screen.getByText("走势到 12/3 为止，之后的分钟线还没有")).toBeInTheDocument();
    expect(pointsOf("Area")).toHaveLength(3);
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
    expect(pointsOf("Area")).toHaveLength(0);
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
    expect(await screen.findByRole("img", { name: /^KRVX 1月走势：从 \$1\.57 到 \$2\.30/ })).toBeInTheDocument();
    expect(fetchChart).toHaveBeenCalledWith("zh", "KRVX", "1m");
    // Daily bars include the latest day, so there is nothing to add.
    expect(screen.queryByText(/为止/)).not.toBeInTheDocument();
    expect(pointsOf("Area")).toHaveLength(3);

    await user.click(screen.getByRole("tab", { name: "6月" }));
    expect(await screen.findByText("这段时间没有价格数据。")).toBeInTheDocument();
    await waitFor(() => expect(pointsOf("Area")).toHaveLength(0));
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
