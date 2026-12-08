import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchNewsDetail } from "@/lib/api/client";
import type { NewsDetail, StockNewsItem } from "@/lib/api/types";
import { renderWithProviders } from "@/test/render";
import { NewsList } from "./news-list";

vi.mock("@/lib/api/client", () => ({ fetchNewsDetail: vi.fn() }));
const fetchDetail = vi.mocked(fetchNewsDetail);

// Braces: a function beforeEach returns runs after the test, and mockReset returns the mock.
beforeEach(() => {
  fetchDetail.mockReset();
});

const EDGAR = "https://www.sec.gov/Archives/edgar/data/1234567/000119312526123456/0001193125-26-123456-index.htm";

function item(id: string, form: StockNewsItem["form"], source: string, more: Partial<StockNewsItem> = {}): StockNewsItem {
  return { id, publishedAt: "2026-12-03T08:00:00-05:00", title: `Title ${id}`, form, source, url: null, hasExcerpt: false, ...more };
}

const EIGHT_K = item("sec-1", "8-K", "SEC EDGAR", { url: EDGAR, hasExcerpt: true });

const DETAIL: NewsDetail = {
  id: "sec-1",
  filingItems: [
    { number: "1.01", title: "签订重大协议" },
    { number: "9.01", title: "财务报表和附件" },
  ],
  excerpt: {
    paragraphs: ["公司宣布签订证券购买协议。", "纽约，2026年12月3日——公司与机构投资者签订了证券购买协议。"],
    language: "zh",
    truncated: false,
  },
};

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

  it("links an SEC filing to its original in a new window; an item with a title alone, or a link alone, does not open", () => {
    const quarterly = item("sec-2", "10-Q", "SEC EDGAR", { url: EDGAR });
    renderWithProviders(<NewsList news={[item("dj-1", null, "Dow Jones"), quarterly]} tradeDate="2026-12-04" />);
    const link = screen.getByRole("link", { name: "查看原文（在新窗口打开）" });
    expect(link).toHaveAttribute("href", EDGAR);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText("Title dj-1")).toBeInTheDocument();
    expect(screen.getByText("Title sec-2")).toBeInTheDocument();
  });

  it("opens an 8-K to its items and the start of its text, and closes it again", async () => {
    const user = userEvent.setup();
    fetchDetail.mockResolvedValue(DETAIL);
    renderWithProviders(<NewsList news={[EIGHT_K]} tradeDate="2026-12-04" />);
    const title = screen.getByRole("button", { name: "Title sec-1" });
    expect(title).toHaveAttribute("aria-expanded", "false");

    await user.click(title);
    expect(title).toHaveAttribute("aria-expanded", "true");
    const panel = document.getElementById(title.getAttribute("aria-controls")!)!;
    expect(await within(panel).findByText("8-K 事项")).toBeInTheDocument();
    expect(within(panel).getAllByRole("listitem").map((row) => row.textContent)).toEqual(["1.01签订重大协议", "9.01财务报表和附件"]);
    expect(within(panel).getByText("正文开头（译自英文原文）")).toBeInTheDocument();
    // The translation in its paragraphs, each a paragraph of its own.
    const lead = within(panel).getByText("公司宣布签订证券购买协议。");
    expect(lead.tagName).toBe("P");
    expect(within(panel).getByText("纽约，2026年12月3日——公司与机构投资者签订了证券购买协议。").tagName).toBe("P");
    expect(lead.parentElement).toHaveAttribute("lang", "zh-CN");
    expect(fetchDetail).toHaveBeenCalledWith("zh", "sec-1");

    await user.click(title);
    expect(title).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("8-K 事项")).not.toBeInTheDocument();
  });

  it("shows the English start of the text while it is not translated, ending a cut one with an ellipsis and a link to the rest", async () => {
    const user = userEvent.setup();
    fetchDetail.mockResolvedValue({ id: "sec-1", filingItems: null, excerpt: { paragraphs: ["We are offering 2,500,000 shares"], language: "en", truncated: true } });
    renderWithProviders(<NewsList news={[item("sec-1", "424B5", "SEC EDGAR", { url: EDGAR, hasExcerpt: true })]} tradeDate="2026-12-04" />);
    await user.click(screen.getByRole("button", { name: "Title sec-1" }));

    expect(await screen.findByText("正文开头（英文原文，还没有中文译文）")).toBeInTheDocument();
    const text = screen.getByText((_, node) => node?.tagName === "P" && node.parentElement?.getAttribute("lang") === "en-US");
    expect(text.textContent).toBe("We are offering 2,500,000 shares… 到 EDGAR 看全文（在新窗口打开）");
    expect(within(text).getByRole("link")).toHaveAttribute("href", EDGAR);
    expect(screen.queryByText("8-K 事项")).not.toBeInTheDocument();
  });

  it("ends a cut translation's last paragraph with the ellipsis", async () => {
    const user = userEvent.setup();
    fetchDetail.mockResolvedValue({ id: "dj-1", filingItems: null, excerpt: { paragraphs: ["导语。", "正文停在"], language: "zh", truncated: true } });
    renderWithProviders(<NewsList news={[item("dj-1", null, "Dow Jones", { hasExcerpt: true })]} tradeDate="2026-12-04" />);
    await user.click(screen.getByRole("button", { name: "Title dj-1" }));

    expect(await screen.findByText("正文开头（译自英文原文）")).toBeInTheDocument();
    expect(screen.getByText("导语。").tagName).toBe("P");
    // A story has nowhere to read the rest.
    expect(screen.getByText("正文停在…").tagName).toBe("P");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("opens a news story that has the start of its text, in English on the English pages", async () => {
    const user = userEvent.setup();
    fetchDetail.mockResolvedValue({ id: "dj-1", filingItems: null, excerpt: { paragraphs: ["The company issued a letter."], language: "en", truncated: false } });
    renderWithProviders(<NewsList news={[item("dj-1", null, "Dow Jones", { hasExcerpt: true })]} tradeDate="2026-12-04" />, { locale: "en" });
    await user.click(screen.getByRole("button", { name: "Title dj-1" }));

    expect(await screen.findByText("Beginning of the text")).toBeInTheDocument();
    expect(screen.getByText("The company issued a letter.")).toBeInTheDocument();
    // A story has no public address, so nothing links out.
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(fetchDetail).toHaveBeenCalledWith("en", "dj-1");
  });

  it("says when there is nothing more, and when the details cannot be loaded", async () => {
    const user = userEvent.setup();
    fetchDetail.mockImplementation((_locale, id) => (id === "sec-1" ? Promise.resolve(null) : Promise.reject(new Error("HTTP 502"))));
    renderWithProviders(<NewsList news={[EIGHT_K, item("dj-1", null, "Dow Jones", { hasExcerpt: true })]} tradeDate="2026-12-04" />);
    await user.click(screen.getByRole("button", { name: "Title sec-1" }));
    expect(await screen.findByText("这条没有更多内容。")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Title dj-1" }));
    expect(await screen.findByText("详情加载失败，请稍后再试。")).toBeInTheDocument();
  });
});
