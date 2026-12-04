import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test/render";
import { VotesSection } from "./votes-section";

vi.mock("@/i18n/navigation", () => import("@/test/navigation-mock"));

const polls = [
  { symbol: "XAAA", price: 2.47, bulls: 819, bears: 385 },
  { symbol: "XBBB", price: 0.83, bulls: 353, bears: 509 },
];

function row(symbol: string) {
  return within(screen.getByText(symbol).closest("li")!);
}

describe("VotesSection", () => {
  it("shows each poll's price, voters and split", () => {
    renderWithProviders(<VotesSection polls={polls} leaders={[]} />);
    expect(row("XAAA").getByText("现价 $2.47 · 1,204 人")).toBeInTheDocument();
    expect(row("XAAA").getByText("看涨 68%")).toBeInTheDocument();
    expect(row("XAAA").getByText("看跌 32%")).toBeInTheDocument();
  });

  it("records the reader's pick and lets them change it", async () => {
    const user = userEvent.setup();
    renderWithProviders(<VotesSection polls={polls} leaders={[]} />);
    const up = row("XAAA").getByRole("button", { name: "看涨" });
    const down = row("XAAA").getByRole("button", { name: "看跌" });
    expect(up).toHaveAttribute("aria-pressed", "false");

    await user.click(up);
    expect(up).toHaveAttribute("aria-pressed", "true");
    expect(row("XAAA").getByText("现价 $2.47 · 1,205 人")).toBeInTheDocument();

    await user.click(down);
    expect(up).toHaveAttribute("aria-pressed", "false");
    expect(down).toHaveAttribute("aria-pressed", "true");
    expect(row("XAAA").getByText("现价 $2.47 · 1,205 人")).toBeInTheDocument();

    // Other polls are untouched.
    expect(row("XBBB").getByRole("button", { name: "看涨" })).toHaveAttribute("aria-pressed", "false");
  });
});
