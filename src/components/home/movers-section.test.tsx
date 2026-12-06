import { screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { topOfBoards } from "@/lib/api/boards";
import { moversDayFromApi } from "@/lib/api/from-api";
import { mockMoversSnapshot } from "@/lib/api/mock/movers";
import { MOVERS, MOVERS_WITHOUT_MINUTE_BARS } from "@/test/api-v1-examples";
import { renderWithProviders } from "@/test/render";
import { MoversSection } from "./movers-section";

vi.mock("@/i18n/navigation", () => import("@/test/navigation-mock"));

afterEach(() => {
  vi.useRealTimers();
});

/** Renders the board as a reader would see it at the given instant. */
function renderAt(iso: string, locale: "zh" | "en" = "zh") {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(iso));
  const now = Date.now();
  renderWithProviders(<MoversSection snapshot={mockMoversSnapshot(locale, new Date(now))} renderedAt={now} />, { locale });
}

const panel = (name: string) => within(screen.getByRole("heading", { level: 2, name }).parentElement!.parentElement!);

describe("MoversSection", () => {
  it("emphasises the regular session during market hours", () => {
    renderAt("2026-12-01T15:42:00Z"); // Tuesday 10:42 ET
    expect(screen.getByText("盘中进行中")).toBeInTheDocument();
    expect(panel("盘中").getByRole("table")).toBeInTheDocument();
    expect(panel("盘中").getByText("进行中")).toBeInTheDocument();
    expect(panel("盘前").queryByRole("table")).not.toBeInTheDocument();
    expect(panel("盘前").getByText("已结束 · 最终榜")).toBeInTheDocument();
    expect(panel("盘后").getByText("未开始 · 上一交易日")).toBeInTheDocument();
  });

  it("shows the top three as cards with ignition, high, found time, mark and headline", () => {
    renderAt("2026-12-01T15:42:00Z");
    const first = within(panel("盘中").getByText("KRVX").closest("a")!);
    expect(first.getByText("+57.3%")).toBeInTheDocument();
    expect(first.getByText("新闻 06:56 ×3")).toBeInTheDocument();
    expect(first.getByText("最高 +257.9% · 发现 09:31:05")).toBeInTheDocument();
    expect(first.getByText("跌破")).toBeInTheDocument();
    expect(first.getByText("Kravix 与 AI 制药公司达成联合开发协议（8-K）")).toBeInTheDocument();
  });

  it("lists the rest of the board in the table, from rank 4", () => {
    renderAt("2026-12-01T15:42:00Z");
    const table = within(panel("盘中").getByRole("table"));
    const rows = table.getAllByRole("row");
    expect(rows).toHaveLength(1 + 7);
    const fourth = within(rows[1]);
    expect(fourth.getByText("4")).toBeInTheDocument();
    expect(fourth.getByText("PXRB")).toBeInTheDocument();
    expect(fourth.getByText("$1.36")).toBeInTheDocument();
    expect(fourth.getByText("候选药物获 FDA 快速通道认定")).toBeInTheDocument();
    expect(fourth.getByText("+48.2%")).toBeInTheDocument();
    expect(fourth.getByText("+86.2%")).toBeInTheDocument();
    expect(fourth.getByText("新闻 10:40")).toBeInTheDocument();
    expect(fourth.getByText("+4")).toBeInTheDocument();
    expect(fourth.getByText("10:42:03")).toBeInTheDocument();
    expect(fourth.getByText("平台")).toBeInTheDocument();
    // NRFE never ignited: both its ignition and its stage say so, and its news scores bearish.
    const last = within(rows[7]);
    expect(last.getAllByText("未点火")).toHaveLength(2);
    expect(last.getByText("−1")).toBeInTheDocument();
  });

  it("shows side boards as compact lists with ignition, marks and headline", () => {
    renderAt("2026-12-01T15:42:00Z");
    const pre = panel("盘前");
    expect(pre.getByText("代码 / 新闻")).toBeInTheDocument();
    const brql = within(pre.getByText("BRQL").closest("a")!);
    expect(brql.getByText("新闻 04:34 ×2")).toBeInTheDocument();
    expect(brql.getByText("活跃低")).toBeInTheDocument();
    expect(brql.getByText("+15.7%")).toBeInTheDocument();
  });

  it("emphasises the after-hours final board when the market is closed", () => {
    renderAt("2026-11-26T15:00:00Z"); // Thanksgiving
    expect(screen.getByText("休市")).toBeInTheDocument();
    expect(panel("盘后").getByRole("table")).toBeInTheDocument();
    expect(panel("盘后").getByText("已结束 · 最终榜")).toBeInTheDocument();
    expect(panel("盘后").getByText("LUMQ")).toBeInTheDocument();
  });

  it("shows the API's latest day as that day's final boards, with what it lacks left blank", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-04T15:00:00Z")); // Friday 10:00 ET, the boards are Thursday's
    const snapshot = topOfBoards(moversDayFromApi(MOVERS, Date.now()));
    renderWithProviders(<MoversSection snapshot={snapshot} renderedAt={Date.now()} />, { locale: "zh" });
    expect(screen.getByText("12/3 最终榜")).toBeInTheDocument();
    expect(screen.queryByText(/示例数据|延迟 15 分钟/)).not.toBeInTheDocument();
    expect(panel("盘后").getByText("已结束 · 最终榜")).toBeInTheDocument();
    expect(panel("盘后").getByText("这个时段没有上榜的股票。")).toBeInTheDocument();
    expect(panel("盘后").getByText(/截至 12\/3 20:00/)).toBeInTheDocument();
    // Ignited, but what set it off is not known yet.
    const first = within(panel("盘中").getByText("KRVX").closest("a")!);
    expect(first.getByText("点火 09:44 ×3")).toBeInTheDocument();
    expect(first.getByText("+57.3%")).toBeInTheDocument();
  });

  it("shows a day whose minute bars have not arrived, with dashes for what is missing", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-05T15:00:00Z")); // Saturday
    const snapshot = topOfBoards(moversDayFromApi(MOVERS_WITHOUT_MINUTE_BARS, Date.now()));
    renderWithProviders(<MoversSection snapshot={snapshot} renderedAt={Date.now()} />, { locale: "zh" });
    const premarket = within(panel("盘前").getByText("ZNTQ").closest("a")!);
    expect(premarket.getByText("点火 07:10")).toBeInTheDocument();
    expect(premarket.getByText("—")).toBeInTheDocument();
    expect(panel("盘后").getByText("这个时段没有上榜的股票。")).toBeInTheDocument();
  });

  it("speaks English", () => {
    renderAt("2026-12-01T12:00:00Z", "en"); // 07:00 ET, pre-market
    expect(screen.getByText("Pre-market open")).toBeInTheDocument();
    const pre = panel("Pre-market");
    expect(pre.getByText("Gap 04:00")).toBeInTheDocument();
    expect(pre.getByText("High +112.0% · Found 04:01:12")).toBeInTheDocument();
    const table = within(pre.getByRole("table"));
    expect(table.getByText("Breakout 08:40")).toBeInTheDocument();
    expect(table.getByText("Interrupted")).toBeInTheDocument();
    expect(table.getByText("No news; day 3 after a 1:20 reverse split")).toBeInTheDocument();
  });
});
