import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { StockNewsItem } from "@/lib/api/types";
import { renderWithProviders } from "@/test/render";
import { NewsList } from "./news-list";

function item(id: string, form: StockNewsItem["form"], source: string): StockNewsItem {
  return { id, publishedAt: "2026-12-03T08:00:00-05:00", title: `Title ${id}`, form, source };
}

describe("NewsList", () => {
  it("labels the foreign issuers' offering forms as offerings and 6-K by its form alone", () => {
    renderWithProviders(
      <NewsList
        news={[item("a", "F-1", "SEC"), item("b", "F-3", "SEC"), item("c", "6-K", "SEC"), item("d", null, "Dow Jones")]}
        tradeDate="2026-12-04"
      />,
    );
    expect(screen.getByText("F-1 增发")).toBeInTheDocument();
    expect(screen.getByText("F-3 增发")).toBeInTheDocument();
    expect(screen.getByText("6-K")).toBeInTheDocument();
    expect(screen.queryByText("6-K 增发")).toBeNull();
    expect(screen.getByText("Dow Jones", { exact: false })).toBeInTheDocument();
  });

  it("labels amended offering forms as offerings too", () => {
    renderWithProviders(<NewsList news={[item("a", "S-1/A", "SEC EDGAR"), item("b", "8-K/A", "SEC EDGAR")]} tradeDate="2026-12-04" />);
    expect(screen.getByText("S-1/A 增发")).toBeInTheDocument();
    expect(screen.getByText("8-K/A")).toBeInTheDocument();
  });
});
