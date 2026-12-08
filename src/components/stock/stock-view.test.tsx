import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { stockDetailFromApi } from "@/lib/api/from-api";
import { mockStockComments, mockStockDetail, mockStockSocial } from "@/lib/api/mock/stock";
import { FEATURES, type Features } from "@/lib/features";
import type { StockResponse } from "@/lib/api/v1";
import {
  DAY_CHART,
  EMPTY_DAY_CHART_RESPONSE,
  NEWS,
  STOCK,
  STOCK_BEFORE_THE_OPEN,
  STOCK_DURING_THE_DAY,
  STOCK_IN_THE_EVENING,
  STOCK_WITHOUT_MINUTE_BARS,
} from "@/test/api-v1-examples";
import { renderWithProviders } from "@/test/render";
import { StockView } from "./stock-view";

vi.mock("@/i18n/navigation", () => import("@/test/navigation-mock"));
// The chart draws on a canvas, which jsdom lacks; the end-to-end tests cover it in a real browser.
vi.mock("./price-chart", () => ({ PriceChart: () => <div data-testid="price-chart" /> }));
// The section navigation watches scrolling, which jsdom cannot do.
vi.stubGlobal(
  "IntersectionObserver",
  class {
    observe() {}
    disconnect() {}
  },
);

const TUESDAY_MORNING = "2026-12-01T15:42:00Z"; // 10:42 ET

/** The vote and the discussion switched on, as they will be after version 1. */
const WITH_SOCIAL: Features = { ...FEATURES, polls: true, discussion: true };

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function renderStock(
  symbol: string,
  { at = TUESDAY_MORNING, locale = "zh", features }: { at?: string; locale?: "zh" | "en"; features?: Features } = {},
) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(at));
  const detail = mockStockDetail(symbol, locale, new Date())!;
  renderWithProviders(<StockView detail={detail} features={features} />, { locale });
  return detail;
}

const section = (name: string) => within(screen.getByRole("region", { name }));

describe("StockView", () => {
  it("leads with the company, its risk tags and the delayed price", () => {
    renderStock("KRVX");
    expect(screen.getByRole("heading", { level: 1, name: "KRVX" })).toBeInTheDocument();
    expect(screen.getByText("Kravix Therapeutics")).toBeInTheDocument();
    expect(screen.getByText("NASDAQ")).toBeInTheDocument();
    for (const tag of ["点火 06:56 · 走弱", "合股 1:20 · 10/28 生效", "曾用代码 ORVB", "ATM 发行中"]) {
      expect(screen.getByText(tag)).toBeInTheDocument();
    }
    expect(screen.getByText("+0.90 (+57.3%)").previousElementSibling).toHaveTextContent("$2.47");
    expect(screen.getByText(/盘前 \$1\.92/)).toHaveTextContent(/^盘中价 · 盘前 \$1\.92 \+22\.3% · 美东 10:27 · 延迟 15 分钟 · 示例数据$/);
    const crumbs = within(screen.getByRole("navigation", { name: "位置" }));
    expect(crumbs.getByRole("link", { name: "异动榜" })).toHaveAttribute("href", "/movers");
  });

  it("shows the session's numbers under the chart", () => {
    renderStock("KRVX");
    const quote = section("价格走势");
    expect(quote.getByTestId("price-chart")).toBeInTheDocument();
    const value = (term: string) => quote.getByText(term).nextElementSibling;
    expect(value("开盘")).toHaveTextContent("$1.92");
    expect(value("最高")).toHaveTextContent("$5.62");
    expect(value("昨收")).toHaveTextContent("$1.57");
    expect(value("成交量")).toHaveTextContent("3410万");
    expect(value("成交额")).toHaveTextContent("$8410万");
    expect(value("量比")).toHaveTextContent("38.2");
    expect(value("换手率")).toHaveTextContent("550%");
  });

  it("lists news and filings, five at first", async () => {
    const user = userEvent.setup();
    renderStock("KRVX");
    const news = section("新闻与公告");
    expect(news.getAllByRole("listitem")).toHaveLength(5);
    expect(news.getAllByRole("listitem")[0]).toHaveTextContent("06:52Kravix：KRV-201 二期临床中期数据达到主要终点新闻海港通讯社");
    expect(news.getByText("424B5 增发")).toBeInTheDocument();
    await user.click(news.getByRole("button", { name: "查看全部新闻与 SEC 文件 →" }));
    expect(news.getAllByRole("listitem")).toHaveLength(8);
    expect(news.getByText("S-3 增发")).toBeInTheDocument();
  });

  it("tabulates reverse splits, new symbols and names, and earnings", () => {
    renderStock("KRVX");
    const splits = section("合股与改名");
    const row = (n: number) => within(splits.getAllByRole("row")[n]);
    expect(row(1).getByText("合股 1 : 20")).toBeInTheDocument();
    expect(row(1).getByText("−18.0%")).toBeInTheDocument();
    expect(row(2).getByText("改代码 ORVB → KRVX")).toBeInTheDocument();
    expect(row(2).getAllByText("—")).toHaveLength(3);
    expect(row(3).getByText("改名 Orvalyn Biosciences → Kravix Therapeutics")).toBeInTheDocument();

    const earnings = section("财报");
    expect(earnings.getByText("3/18 盘后")).toBeInTheDocument();
    const latest = within(earnings.getAllByRole("row")[1]);
    expect(latest.getByText("2026 Q3")).toBeInTheDocument();
    expect(latest.getByText("−$680万")).toBeInTheDocument();
    expect(latest.getByText("约 4 个月")).toHaveClass("text-warn");
    expect(within(earnings.getAllByRole("row")[2]).getByText("约 7 个月")).not.toHaveClass("text-warn");
  });

  it("leaves the discussion, the vote and the watchlist out of version 1", () => {
    renderStock("KRVX");
    expect(screen.getByRole("navigation", { name: "页内导航" })).toHaveTextContent(/^新闻与公告合股与改名财报$/);
    for (const name of ["讨论", "猜涨跌"]) expect(screen.queryByRole("region", { name })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "加自选" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "分享" })).toBeInTheDocument();
  });

  it("takes an up-or-down pick, shows the split, and lets the reader change it", async () => {
    const user = userEvent.setup();
    renderStock("KRVX", { features: WITH_SOCIAL });
    const vote = section("猜涨跌");
    expect(vote.getByText("1,204 人参与")).toBeInTheDocument();
    expect(vote.queryByText(/看涨 \d+%/)).not.toBeInTheDocument();
    await user.click(vote.getByRole("button", { name: "看涨" }));
    expect(vote.getByText("你选了", { exact: false })).toHaveTextContent("你选了 看涨 · 收盘后通知你结果");
    expect(vote.getByText("看涨 68%")).toBeInTheDocument();
    expect(vote.getByText("1,205 人参与")).toBeInTheDocument();
    await user.click(vote.getByRole("button", { name: "改选" }));
    expect(vote.getByRole("button", { name: "看跌" })).toBeInTheDocument();
  });

  it("adds the stock to the watchlist", async () => {
    const user = userEvent.setup();
    renderStock("KRVX", { features: { ...FEATURES, watchlist: true } });
    await user.click(screen.getByRole("button", { name: "加自选" }));
    expect(screen.getByRole("button", { name: "已自选" })).toHaveAttribute("aria-pressed", "true");
    expect(JSON.parse(window.localStorage.getItem("yj-watchlist")!)).toEqual(["KRVX"]);
  });

  it("shows key data, the dilution radar and sector movers", () => {
    renderStock("KRVX");
    const stats = section("关键数据");
    expect(stats.getByText("流通盘").nextElementSibling).toHaveTextContent("620万");
    expect(stats.getByText("行业").nextElementSibling).toHaveTextContent("生物科技");
    expect(stats.getByText("已按合股比例复权")).toBeInTheDocument();
    const dilution = section("稀释雷达");
    expect(dilution.getByText("风险偏高")).toBeInTheDocument();
    expect(dilution.getByText("有效货架注册 (S-3)").nextElementSibling).toHaveTextContent("$5000万 剩余 $3800万");
    expect(dilution.getByText("ATM 发行协议").nextElementSibling).toHaveTextContent("有 · 最近使用 10/24");
    const peers = section("同板块异动");
    expect(peers.getByRole("link", { name: /PXRB/ })).toHaveAttribute("href", "/stock/PXRB");
  });

  it("pages through the discussion and keeps posting for signed-in readers", async () => {
    const user = userEvent.setup();
    const detail = renderStock("KRVX", { features: WITH_SOCIAL });
    const next = mockStockComments("KRVX", "zh", "latest", detail.comments.nextCursor, new Date());
    const fetchMock = vi.fn(async () => Response.json(next));
    vi.stubGlobal("fetch", fetchMock);

    const discussion = section("讨论");
    expect(discussion.getAllByRole("article")).toHaveLength(4);
    expect(discussion.getAllByRole("article")[0]).toHaveTextContent("[用户 A]看涨3分钟前· 猜涨跌准确率 64%");
    await user.click(discussion.getByRole("button", { name: "加载更多" }));
    await waitFor(() => expect(discussion.getAllByRole("article")).toHaveLength(8));
    expect(fetchMock).toHaveBeenCalledWith("/api/stock/KRVX/comments?locale=zh&sort=latest&cursor=4");

    const first = within(discussion.getAllByRole("article")[0]);
    await user.click(first.getByRole("button", { name: "赞 18" }));
    expect(first.getByRole("button", { name: "赞 19" })).toHaveAttribute("aria-pressed", "true");

    await user.click(first.getByRole("button", { name: "回复" }));
    expect(discussion.getByRole("textbox", { name: "发表评论" })).toHaveValue("回复 [用户 A]：");
    await user.click(discussion.getByRole("button", { name: "发布" }));
    expect(discussion.getByRole("status")).toHaveTextContent("登录后才能发言，登录功能还没上线。");
  });

  it("shows what the API has and leaves out the sections it does not have yet", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-04T15:00:00Z")); // 10:00 ET the next day
    const now = new Date();
    const detail = stockDetailFromApi(STOCK, DAY_CHART, { generatedAt: now.getTime(), fallbackTradeDate: "2026-12-04", social: mockStockSocial("KRVX", "zh", now) });
    renderWithProviders(<StockView detail={detail} />, { locale: "zh" });

    expect(screen.getByText(/盘后 \$2\.71/)).toHaveTextContent("收盘价 · 盘后 $2.71 +9.7% · 截至美东 12/3 20:00");
    for (const tag of ["点火 06:56 · 走弱", "曾用代码 XAAA"]) expect(screen.getByText(tag)).toBeInTheDocument();
    expect(screen.queryByText(/示例数据/)).not.toBeInTheDocument();

    const quote = section("价格走势");
    expect(quote.getByText("开盘").nextElementSibling).toHaveTextContent("$1.62");
    expect(quote.getByText("换手率").nextElementSibling).toHaveTextContent("—");

    const stats = section("关键数据");
    expect(stats.getByText("流通盘").nextElementSibling).toHaveTextContent("—");
    expect(stats.getByText("行业").nextElementSibling).toHaveTextContent("Health Care");
    expect(stats.getByText("已按合股比例复权 · 数据自 10/12 起")).toBeInTheDocument();

    const splits = section("合股与改名");
    expect(splits.getByText("合股 1 : 20")).toBeInTheDocument();
    expect(splits.getByText("改代码 XAAA → KRVX")).toBeInTheDocument();

    const peers = section("同板块异动");
    expect(peers.getAllByRole("link").map((link) => [link.getAttribute("href"), link.textContent])).toEqual([
      ["/stock/PXRB", "PXRBPyxor Bio Inc$1.12+34.5%"],
      ["/stock/NVLX", "NVLXNovalix Inc$0.48+21.0%"],
      ["/stock/QTMB", "QTMBQuantum Biologics Corp——"],
    ]);

    for (const name of ["新闻与公告", "财报", "稀释雷达", "讨论", "猜涨跌"]) {
      expect(screen.queryByRole("region", { name })).not.toBeInTheDocument();
    }
    // The splits are all that is left below the chart, so there is nothing to navigate between.
    expect(screen.queryByRole("navigation", { name: "页内导航" })).not.toBeInTheDocument();
  });

  it("shows the API's news and filings, newest first, with offerings marked", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-04T15:00:00Z"));
    const now = new Date();
    const detail = stockDetailFromApi(STOCK, DAY_CHART, {
      generatedAt: now.getTime(),
      fallbackTradeDate: "2026-12-04",
      social: mockStockSocial("KRVX", "zh", now),
      news: NEWS,
    });
    renderWithProviders(<StockView detail={detail} />, { locale: "zh" });

    const news = section("新闻与公告");
    const titles = news.getAllByText(/Kravix 公布|8-K：|S-1\/A:/).map((node) => node.textContent);
    expect(titles).toEqual([
      "Kravix 公布 KRV-201 二期中期数据，达到主要终点",
      "8-K：经营业绩和财务状况；其他事项",
      "S-1/A: Registration statement amendment",
    ]);
    expect(news.getByText("S-1/A 增发")).toBeInTheDocument();
    expect(news.getByText("8-K")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "页内导航" })).toBeInTheDocument();
  });

  it("says so when no peer made the boards", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-04T15:00:00Z"));
    const now = new Date();
    const detail = stockDetailFromApi({ ...STOCK, peers: [] }, DAY_CHART, {
      generatedAt: now.getTime(),
      fallbackTradeDate: "2026-12-04",
      social: mockStockSocial("KRVX", "zh", now),
    });
    renderWithProviders(<StockView detail={detail} />, { locale: "zh" });
    expect(section("同板块异动").getByText("最近一个交易日，同板块没有异动。")).toBeInTheDocument();
  });

  it("copes with an unknown listing date and a day whose minute bars have not arrived", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-05T15:00:00Z")); // Saturday
    const now = new Date();
    const detail = stockDetailFromApi(STOCK_WITHOUT_MINUTE_BARS, EMPTY_DAY_CHART_RESPONSE, {
      generatedAt: now.getTime(),
      fallbackTradeDate: "2026-12-04",
      social: mockStockSocial("KRVX", "zh", now),
    });
    renderWithProviders(<StockView detail={detail} />, { locale: "zh" });
    expect(screen.getByRole("heading", { level: 1, name: "KRVX" })).toBeInTheDocument();
    expect(screen.getByText(/截至美东 12\/4 20:00/)).toBeInTheDocument();
    const quote = section("价格走势");
    expect(quote.getByText("成交额").nextElementSibling).toHaveTextContent("—");
    expect(quote.getByText("成交量").nextElementSibling).toHaveTextContent("6120万");
  });

  describe("the API's day so far, during the day (§5.1)", () => {
    function renderApiStock(stock: StockResponse, at: string, locale: "zh" | "en" = "zh") {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date(at));
      const now = new Date();
      const social = mockStockSocial("KRVX", locale, now);
      const detail = stockDetailFromApi(stock, DAY_CHART, { generatedAt: now.getTime(), fallbackTradeDate: "2026-12-03", social, locale });
      renderWithProviders(<StockView detail={detail} />, { locale });
    }
    const asOf = (label: RegExp) => screen.getByText(label);
    const quoteValue = (term: string) => section("价格走势").getByText(term).nextElementSibling;

    it("leads with the pre-market price before the open, the regular session's prices not there yet", () => {
      renderApiStock(STOCK_BEFORE_THE_OPEN, "2026-12-04T14:00:00Z"); // 09:00 ET
      expect(asOf(/截至美东/)).toHaveTextContent(/^盘前价 · 截至美东 08:45$/);
      expect(screen.getByText("+0.15 (+6.1%)").previousElementSibling).toHaveTextContent("$2.62");
      expect(quoteValue("开盘")).toHaveTextContent("—");
      expect(quoteValue("成交量")).toHaveTextContent("190万");
    });

    it("leads with the intraday price as of its last minute bar, with the day before's ignition dated and without its stage", () => {
      renderApiStock(STOCK_DURING_THE_DAY, "2026-12-04T15:45:00Z"); // 10:45 ET
      expect(asOf(/截至美东/)).toHaveTextContent(/^盘中价 · 截至美东 10:30$/);
      expect(screen.getByText("+0.34 (+13.8%)").previousElementSibling).toHaveTextContent("$2.81");
      // Its stage was judged at the day before's close: it may not hold for today's price.
      expect(screen.getByText("点火 12/3 06:56")).toBeInTheDocument();
      expect(screen.queryByText(/点火 .* · /)).not.toBeInTheDocument();
      expect(quoteValue("开盘")).toHaveTextContent("$2.60");
      // Part of a day's volume does not compare with whole days'.
      expect(quoteValue("量比")).toHaveTextContent("—");
    });

    it("leads with the close and the after-hours price in the evening, until the daily bar arrives", () => {
      renderApiStock(STOCK_IN_THE_EVENING, "2026-12-05T01:00:00Z"); // 20:00 ET
      expect(asOf(/截至美东/)).toHaveTextContent(/^收盘价 · 盘后 \$2\.36 \+2\.6% · 截至美东 19:30$/);
      expect(screen.getByText("点火 12/3 06:56")).toBeInTheDocument();
      expect(quoteValue("量比")).toHaveTextContent("—");
    });

    it("says the same in English", () => {
      renderApiStock(STOCK_DURING_THE_DAY, "2026-12-04T15:45:00Z", "en");
      expect(asOf(/As of/)).toHaveTextContent(/^Intraday · As of 10:30 ET$/);
      expect(screen.getByText("Ignited 12/3 06:56")).toBeInTheDocument();
      expect(screen.queryByText(/Fading/)).not.toBeInTheDocument();
    });
  });

  it("makes a page for any ticker, in English too", () => {
    const detail = renderStock("QBTX", { locale: "en", features: WITH_SOCIAL });
    expect(screen.getByRole("heading", { level: 1, name: "QBTX" })).toBeInTheDocument();
    expect(screen.getByText(detail.profile.name)).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "On this page" })).toHaveTextContent(`Discussion${detail.comments.total}`);
    expect(screen.getByRole("heading", { name: "Dilution radar" })).toBeInTheDocument();
  });
});
