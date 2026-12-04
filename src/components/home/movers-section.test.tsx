import { screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockMoversSnapshot } from "@/lib/api/mock/home";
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

  it("shows the full regular board with Chinese number formats", () => {
    renderAt("2026-12-01T15:42:00Z");
    const table = within(panel("盘中").getByRole("table"));
    const first = within(table.getAllByRole("row")[1]);
    expect(first.getByText("XAAA")).toBeInTheDocument();
    expect(first.getByText("$2.47")).toBeInTheDocument();
    expect(first.getByText("+57.3%")).toBeInTheDocument();
    expect(first.getByText("$8410万")).toBeInTheDocument();
    expect(first.getByText("走弱")).toBeInTheDocument();
    expect(table.getByText("04:34 ×2")).toBeInTheDocument();
  });

  it("emphasises the after-hours final board when the market is closed", () => {
    renderAt("2026-11-26T15:00:00Z"); // Thanksgiving
    expect(screen.getByText("休市")).toBeInTheDocument();
    expect(panel("盘后").getByRole("table")).toBeInTheDocument();
    expect(panel("盘后").getByText("已结束 · 最终榜")).toBeInTheDocument();
  });

  it("speaks English with K/M/B amounts", () => {
    renderAt("2026-12-01T12:00:00Z", "en"); // 07:00 ET, pre-market
    expect(screen.getByText("Pre-market open")).toBeInTheDocument();
    const table = within(panel("Pre-market").getByRole("table"));
    expect(table.getByText("$18.2M")).toBeInTheDocument();
    expect(table.getByText("Sample Clean Energy")).toBeInTheDocument();
  });
});
