import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DAY_CHART,
  EMPTY_DAY_CHART_RESPONSE,
  FIVE_DAY_CHART_ENDING_EARLY,
  MONTH_CHART,
  NEWS,
  STOCK,
  STOCK_WITHOUT_MINUTE_BARS,
} from "@/test/api-v1-examples";
import { getStockDetail } from "./stock";

// Outside Next.js there is no cache to configure.
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

/** A stand-in for the website API: answers by path and query, 404 otherwise. Returns the list of what was asked. */
function stubApi(answers: Record<string, unknown>): string[] {
  const asked: string[] = [];
  vi.stubEnv("PENNY_API_URL", "http://api.test:8080");
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      const key = `${url.pathname.replace("/api/v1", "")}${url.search}`;
      asked.push(key);
      return key in answers ? Response.json(answers[key]) : Response.json({ error: "not found" }, { status: 404 });
    }),
  );
  return asked;
}

const chartPath = (range: string) => `/stocks/KRVX/chart?range=${range}`;
const emptyChart = (range: "5d" | "1m") => ({ ...(range === "5d" ? FIVE_DAY_CHART_ENDING_EARLY : MONTH_CHART), points: [] });

describe("getStockDetail", () => {
  it("reads the stock, its 1-day chart and its news", async () => {
    const asked = stubApi({ "/stocks/KRVX": STOCK, [chartPath("1d")]: DAY_CHART, "/stocks/KRVX/news": NEWS });
    const detail = await getStockDetail("zh", "KRVX");
    expect(detail).toMatchObject({ source: "api", tradeDate: "2026-12-03", chart: DAY_CHART });
    expect(detail?.news).toHaveLength(3);
    expect(detail).not.toHaveProperty("fallbackChart");
    expect(asked.sort()).toEqual(["/stocks/KRVX", chartPath("1d"), "/stocks/KRVX/news"].sort());
  });

  it("adds the shortest longer range that has prices when the day's minute bars are not in yet", async () => {
    const asked = stubApi({
      "/stocks/KRVX": STOCK_WITHOUT_MINUTE_BARS,
      [chartPath("1d")]: EMPTY_DAY_CHART_RESPONSE,
      [chartPath("5d")]: FIVE_DAY_CHART_ENDING_EARLY,
      [chartPath("1m")]: MONTH_CHART,
      "/stocks/KRVX/news": NEWS,
    });
    const detail = await getStockDetail("zh", "KRVX");
    expect(detail?.chart).toEqual(EMPTY_DAY_CHART_RESPONSE);
    expect(detail?.fallbackChart).toEqual(FIVE_DAY_CHART_ENDING_EARLY);
    expect(asked).not.toContain(chartPath("1m"));
  });

  it("goes on to the daily bars for a stock without any minute bars, and gives up after them", async () => {
    stubApi({
      "/stocks/KRVX": STOCK_WITHOUT_MINUTE_BARS,
      [chartPath("1d")]: EMPTY_DAY_CHART_RESPONSE,
      [chartPath("5d")]: emptyChart("5d"),
      [chartPath("1m")]: MONTH_CHART,
    });
    expect((await getStockDetail("zh", "KRVX"))?.fallbackChart).toEqual(MONTH_CHART);

    const asked = stubApi({
      "/stocks/KRVX": STOCK_WITHOUT_MINUTE_BARS,
      [chartPath("1d")]: EMPTY_DAY_CHART_RESPONSE,
      [chartPath("5d")]: emptyChart("5d"),
      [chartPath("1m")]: emptyChart("1m"),
    });
    const detail = await getStockDetail("zh", "KRVX");
    expect(detail?.chart).toEqual(EMPTY_DAY_CHART_RESPONSE);
    expect(detail).not.toHaveProperty("fallbackChart");
    expect(asked.filter((path) => path.includes("/chart"))).toEqual([chartPath("1d"), chartPath("5d"), chartPath("1m")]);
  });

  it("is null for a stock the API does not have", async () => {
    stubApi({});
    await expect(getStockDetail("zh", "ZZZZ")).resolves.toBeNull();
  });
});
