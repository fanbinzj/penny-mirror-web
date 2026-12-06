import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { moversDayFromApi } from "@/lib/api/from-api";
import { mockMoversDates, mockMoversDay } from "@/lib/api/mock/movers";
import type { MoversDay } from "@/lib/api/types";
import { MOVERS_WITHOUT_MINUTE_BARS } from "@/test/api-v1-examples";
import { renderWithProviders } from "@/test/render";
import { MoversBoard } from "./movers-board";

vi.mock("@/i18n/navigation", () => import("@/test/navigation-mock"));

const TUESDAY_MORNING = "2026-12-01T15:42:00Z"; // 10:42 ET

beforeEach(() => {
  window.history.replaceState(null, "", "/movers");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/**
 * Renders the page as a reader would see it at the given instant, with `search` in the URL: the latest
 * sample day unless `day` is given, and the sample's trading days unless `dates` are.
 */
function renderAt(
  iso: string,
  { search = "", locale = "zh", day, dates }: { search?: string; locale?: "zh" | "en"; day?: MoversDay; dates?: string[] } = {},
) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(iso));
  window.history.replaceState(null, "", `/movers${search}`);
  const initialDay = day ?? mockMoversDay(locale, new Date())!;
  renderWithProviders(<MoversBoard initialDay={initialDay} dates={dates ?? mockMoversDates(new Date())} renderedAt={initialDay.generatedAt} />, { locale });
  return initialDay;
}

const tab = (name: RegExp) => screen.getByRole("tab", { name });
const header = (sortLabel: string) => screen.getByRole("button", { name: sortLabel }).closest("th");
const bodyRows = () => within(screen.getByRole("table")).getAllByRole("row").slice(1);
const firstCells = () => bodyRows().map((row) => within(row).getAllByRole("cell")[1].querySelector("span span")!.textContent);

describe("MoversBoard", () => {
  it("opens on the running session, a page of twenty at a time", () => {
    renderAt(TUESDAY_MORNING);
    expect(tab(/盘中/)).toHaveAttribute("aria-selected", "true");
    expect(within(tab(/盘前/)).getByText("已结束")).toBeInTheDocument();
    expect(within(tab(/盘中/)).getByText("进行中")).toBeInTheDocument();
    expect(within(tab(/盘中/)).getByText("79 只")).toBeInTheDocument();
    expect(within(tab(/盘后/)).getByText("未开始")).toBeInTheDocument();
    // The reader's own time joins the line when it differs from New York's.
    expect(screen.getByText(/^美东 10:42 · (本地 \d\d:\d\d · )?盘中进行中 · 数据延迟 15 分钟 · 示例数据$/)).toBeInTheDocument();
    expect(bodyRows()).toHaveLength(20);
    expect(firstCells()[0]).toBe("KRVX");
    expect(screen.getByText("显示 1–20 · 共 79 只")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "上一页" })).toBeDisabled();
  });

  it("shows a row's company, headline, trading detail, ignition, score, stage and mark", () => {
    renderAt(TUESDAY_MORNING);
    const krvx = within(bodyRows()[0]);
    for (const text of ["Kravix Therapeutics", "Kravix 与 AI 制药公司达成联合开发协议（8-K）", "$2.47", "+57.3%", "+257.9%", "38.2", "3410万", "$8410万", "620万", "新闻 06:56 ×3", "+4", "09:31:05", "走弱", "跌破"]) {
      expect(krvx.getByText(text)).toBeInTheDocument();
    }
    expect(krvx.getByRole("img", { name: "KRVX 今日走势" })).toBeInTheDocument();
  });

  it("switches session and keeps the choice in the URL", async () => {
    const user = userEvent.setup();
    renderAt(TUESDAY_MORNING);
    await user.click(tab(/盘前/));
    expect(window.location.search).toBe("?session=pre");
    expect(tab(/盘前/)).toHaveAttribute("aria-selected", "true");
    expect(firstCells()[0]).toBe("ZNTQ");
    expect(screen.getByText("显示 1–20 · 共 31 只")).toBeInTheDocument();
  });

  it("explains that a session that has not started shows the previous day's board", async () => {
    const user = userEvent.setup();
    renderAt(TUESDAY_MORNING);
    await user.click(tab(/盘后/));
    expect(screen.getByText("盘后还没开始，下面是上一交易日（11/30）的最终榜。")).toBeInTheDocument();
    expect(firstCells()[0]).toBe("LUMQ");
  });

  it("filters by price, float, relative volume and stage", async () => {
    const user = userEvent.setup();
    const day = renderAt(TUESDAY_MORNING);
    await user.click(screen.getByRole("button", { name: "延续" }));
    expect(screen.getByRole("button", { name: "延续" })).toHaveAttribute("aria-pressed", "true");
    expect(window.location.search).toBe("?stage=continuing");
    const continuing = day.boards.regular.rows.filter((row) => row.stage === "continuing");
    expect(screen.getByText(`共 ${continuing.length} 只`)).toBeInTheDocument();
    for (const row of bodyRows()) expect(within(row).getByText("延续")).toBeInTheDocument();

    await user.selectOptions(screen.getByRole("combobox", { name: "价格" }), "under1");
    const cheap = continuing.filter((row) => row.price !== null && row.price < 1);
    expect(screen.getByText(`共 ${cheap.length} 只`)).toBeInTheDocument();
    expect(window.location.search).toBe("?price=under1&stage=continuing");

    await user.selectOptions(screen.getByRole("combobox", { name: "量比" }), "20");
    await user.selectOptions(screen.getByRole("combobox", { name: "流通盘" }), "under5m");
    expect(screen.getByText("没有符合条件的股票，换个筛选试试。")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "全部" }));
    await user.selectOptions(screen.getByRole("combobox", { name: "价格" }), "");
    await user.selectOptions(screen.getByRole("combobox", { name: "量比" }), "");
    await user.selectOptions(screen.getByRole("combobox", { name: "流通盘" }), "");
    expect(window.location.search).toBe("");
    expect(screen.getByText("共 79 只")).toBeInTheDocument();
  });

  it("sorts by a column, largest first, then smallest first", async () => {
    const user = userEvent.setup();
    const day = renderAt(TUESDAY_MORNING);
    const prices = day.boards.regular.rows.flatMap((row) => (row.price === null ? [] : [row.price]));
    await user.click(screen.getByRole("button", { name: "按价格排序" }));
    expect(window.location.search).toBe("?sort=price.desc");
    expect(header("按价格排序")).toHaveAttribute("aria-sort", "descending");
    const highest = Math.max(...prices);
    expect(within(bodyRows()[0]).getByText(`$${highest.toFixed(2)}`)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "按价格排序" }));
    expect(window.location.search).toBe("?sort=price.asc");
    expect(within(bodyRows()[0]).getByText(`$${Math.min(...prices).toFixed(2)}`)).toBeInTheDocument();
  });

  it("pages through the board", async () => {
    const user = userEvent.setup();
    renderAt(TUESDAY_MORNING);
    await user.click(screen.getByRole("button", { name: "下一页" }));
    expect(window.location.search).toBe("?page=2");
    expect(screen.getByText("显示 21–40 · 共 79 只")).toBeInTheDocument();
    expect(within(bodyRows()[0]).getAllByRole("cell")[0]).toHaveTextContent("21");
    // Changing a filter starts again from the first page.
    await user.click(screen.getByRole("button", { name: "走弱" }));
    expect(window.location.search).toBe("?stage=weakening");
  });

  it("opens the view a URL describes", () => {
    renderAt(TUESDAY_MORNING, { search: "?session=post&stage=platform&sort=changePct.asc" });
    expect(tab(/盘后/)).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("button", { name: "平台" })).toHaveAttribute("aria-pressed", "true");
    for (const row of bodyRows()) expect(within(row).getByText("平台")).toBeInTheDocument();
    expect(header("按涨幅排序")).toHaveAttribute("aria-sort", "ascending");
  });

  it("loads an earlier trading day", async () => {
    renderAt(TUESDAY_MORNING);
    const earlier = mockMoversDay("zh", new Date(), "2026-11-20")!;
    const fetchMock = vi.fn(async () => Response.json(earlier));
    vi.stubGlobal("fetch", fetchMock);

    const picker = screen.getByRole("combobox", { name: "交易日" });
    expect(picker).toHaveValue("2026-12-01");
    // Only days that have boards are offered.
    const offered = within(picker).getAllByRole<HTMLOptionElement>("option").map((option) => option.value);
    expect(offered).toEqual(mockMoversDates(new Date()));
    expect(offered).not.toContain("2026-11-26");
    fireEvent.change(picker, { target: { value: "2026-11-20" } });
    await waitFor(() => expect(screen.getByText("2026-11-20 的最终榜 · 示例数据")).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith("/api/movers/day?locale=zh&date=2026-11-20");
    expect(window.location.search).toBe("?date=2026-11-20");
    expect(tab(/盘中/)).toHaveAttribute("aria-selected", "true");
    expect(within(tab(/盘后/)).getByText("已结束")).toBeInTheDocument();
    await screen.findByRole("table");
    expect(firstCells()[0]).toBe(earlier.boards.regular.rows[0].symbol);
  });

  it("says so when the market was closed on the chosen day", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "no boards" }, { status: 404 })));
    renderAt(TUESDAY_MORNING, { search: "?date=2026-11-26" });
    expect(await screen.findByText("2026-11-26 美股休市或不在可查范围内，没有异动榜。")).toBeInTheDocument();
  });

  it("exports the filtered board as CSV", async () => {
    const user = userEvent.setup();
    renderAt(TUESDAY_MORNING, { search: "?stage=gapOpen" });
    let saved: Blob | undefined;
    vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => {
      saved = blob as Blob;
      return "blob:movers";
    });
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe("yaojing-movers-2026-12-01-regular.csv");
    });

    await user.click(screen.getByRole("button", { name: "导出 CSV" }));
    expect(click).toHaveBeenCalledOnce();
    const lines = (await saved!.text()).replace(/^﻿/, "").split("\r\n");
    expect(lines[0]).toBe("#,代码,公司,价格 ($),涨幅 (%),最高涨幅 (%),量比,成交量,成交额 ($),流通盘,点火类型,点火时间,点火次数,分数,发现,阶段,标记,新闻");
    expect(lines[1]).toBe("2,ZNTQ,Zentiq Systems,0.83,53.1,666.2,112.5,171000000,142000000,3100000,跳空,04:00,1,3,09:31:03,开盘跳空,,Zentiq 宣布与国防承包商签署无人机芯片合作备忘录");
    expect(lines.slice(1).every((line) => line.includes("开盘跳空"))).toBe(true);
  });

  it("shows the API's latest day as final boards while the market is open, without the sample note", () => {
    const monday: MoversDay = { ...mockMoversDay("zh", new Date(TUESDAY_MORNING), "2026-11-30")!, source: "api" };
    renderAt(TUESDAY_MORNING, { day: monday, dates: ["2026-11-30", "2026-11-27"] });
    expect(screen.getByText(/^美东 10:42 · (本地 \d\d:\d\d · )?11\/30 最终榜$/)).toBeInTheDocument();
    for (const name of [/盘前/, /盘中/, /盘后/]) expect(within(tab(name)).getByText("已结束")).toBeInTheDocument();
    const picker = screen.getByRole("combobox", { name: "交易日" });
    expect(picker).toHaveValue("2026-11-30");
    expect(within(picker).getAllByRole("option").map((option) => option.textContent)).toEqual(["2026-11-30", "2026-11-27"]);
  });

  it("opens on a board that has movers when the usual one is empty, and says when a board has none", async () => {
    const user = userEvent.setup();
    const sample = mockMoversDay("zh", new Date(TUESDAY_MORNING), "2026-11-30")!;
    // A day like the API's first ones, with no after-hours board.
    const day: MoversDay = { ...sample, source: "api", boards: { ...sample.boards, post: { ...sample.boards.post, total: 0, ignited: 0, rows: [] } } };
    renderAt("2026-12-01T03:00:00Z", { day, dates: ["2026-11-30"] }); // Monday 22:00 ET, closed
    expect(tab(/盘中/)).toHaveAttribute("aria-selected", "true");
    await user.click(tab(/盘后/));
    expect(screen.getByText("这个时段没有上榜的股票。")).toBeInTheDocument();
  });

  it("shows a day whose minute bars have not arrived, with dashes for what is missing", async () => {
    const user = userEvent.setup();
    const saturday = "2026-12-05T15:00:00Z";
    renderAt(saturday, { day: moversDayFromApi(MOVERS_WITHOUT_MINUTE_BARS, Date.parse(saturday)), dates: ["2026-12-04"] });
    await user.click(tab(/盘前/));
    const row = within(bodyRows()[0]);
    expect(row.getByText("ZNTQ")).toBeInTheDocument();
    // Price, change, high and turnover wait for the minute bars, as do the trend line, float, score and stage.
    expect(row.getAllByText("—")).toHaveLength(8);
    expect(row.queryByText(/NaN/)).not.toBeInTheDocument();
  });

  it("ignores a date in the URL that is not a real day", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const day = renderAt(TUESDAY_MORNING, { search: "?date=2026-02-30" });
    expect(screen.getByRole("combobox", { name: "交易日" })).toHaveValue(day.tradeDate);
    expect(fetchMock).not.toHaveBeenCalledWith(expect.stringContaining("2026-02-30"));
  });

  it("speaks English", () => {
    renderAt("2026-12-01T12:00:00Z", { locale: "en" }); // 07:00 ET, pre-market
    expect(tab(/Pre-market/)).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("button", { name: "Export CSV" })).toBeInTheDocument();
    expect(screen.getByText("Showing 1–20 of 31")).toBeInTheDocument();
    expect(within(bodyRows()[0]).getByText("21.9M")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "What the columns mean" })).toBeInTheDocument();
  });
});
