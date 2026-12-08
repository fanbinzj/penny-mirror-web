import { expect, test } from "@playwright/test";
import { FEATURES } from "../src/lib/features";
import { TUESDAY_MORNING, watchConsole } from "./console";

test("a stock page draws its chart and switches ranges", async ({ page }) => {
  const problems = watchConsole(page);
  await page.goto("/stock/KRVX");
  await expect(page.getByRole("heading", { level: 1, name: "KRVX" })).toBeVisible();
  await expect(page.getByRole("img", { name: /^KRVX 1日走势/ }).locator("canvas").first()).toBeVisible();

  const fiveDays = page.waitForResponse((r) => r.url().includes("/api/stock/KRVX/chart") && r.url().includes("range=5d"));
  await page.getByRole("tab", { name: "5日" }).click();
  expect((await fiveDays).ok()).toBe(true);
  await expect(page.getByRole("img", { name: /^KRVX 5日走势/ })).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(problems).toEqual([]);
});

test("the chart draws candlesticks or a line, and remembers the choice", async ({ page }) => {
  const problems = watchConsole(page);
  await page.goto("/stock/KRVX");
  const kinds = page.getByRole("group", { name: "图表类型" });
  const chart = page.getByRole("img", { name: /^KRVX 1日走势/ });
  await expect(kinds.getByRole("button", { name: "K线" })).toHaveAttribute("aria-pressed", "true");
  await expect(chart.locator("canvas").first()).toBeVisible();

  await kinds.getByRole("button", { name: "线条" }).click();
  await expect(kinds.getByRole("button", { name: "线条" })).toHaveAttribute("aria-pressed", "true");
  await expect(chart.locator("canvas").first()).toBeVisible();

  await page.reload();
  await expect(kinds.getByRole("button", { name: "线条" })).toHaveAttribute("aria-pressed", "true");
  await kinds.getByRole("button", { name: "K线" }).click();
  await expect(kinds.getByRole("button", { name: "K线" })).toHaveAttribute("aria-pressed", "true");
  await expect(chart.locator("canvas").first()).toBeVisible();
  // Not waiting for the network to go idle: once a page has been reloaded, Playwright never reports it here.
  expect(problems).toEqual([]);
});

test("TradingView is credited in the footer, not on the chart, in both languages", async ({ page }) => {
  for (const [path, credit] of [
    ["/stock/KRVX", "图表：TradingView Lightweight Charts™ · Copyright (c) 2025 TradingView, Inc. https://www.tradingview.com/"],
    ["/en/stock/KRVX", "Charts: TradingView Lightweight Charts™ · Copyright (c) 2025 TradingView, Inc. https://www.tradingview.com/"],
  ]) {
    await page.goto(path);
    // "KRVX 1日走势：…" in Chinese, "KRVX, 1D: …" in English.
    await expect(page.getByRole("img", { name: /^KRVX\b/ }).locator("canvas").first()).toBeVisible();
    // The library's own logo is a link on the chart.
    await expect(page.locator("#tv-attr-logo")).toHaveCount(0);
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByText(credit)).toBeVisible();
    await expect(footer.getByRole("link", { name: "https://www.tradingview.com/" })).toHaveAttribute("href", "https://www.tradingview.com/");
  }
});

test("a news item opens in place, and an SEC filing links to its original, in both languages", async ({ page }) => {
  const problems = watchConsole(page);
  await page.goto("/stock/KRVX");
  const news = page.getByRole("region", { name: "新闻与公告" });

  // An 8-K opens to its items and the start of its text, translated.
  const deal = news.getByRole("button", { name: "Kravix 与 AI 制药公司达成联合开发协议" });
  const detail = page.waitForResponse((r) => r.url().includes("/api/news/KRVX-n0"));
  await deal.click();
  expect((await detail).ok()).toBe(true);
  await expect(deal).toHaveAttribute("aria-expanded", "true");
  await expect(news.getByText("8-K 事项")).toBeVisible();
  await expect(news.getByText("签订重大协议")).toBeVisible();
  await expect(news.getByText("正文开头（译自英文原文）")).toBeVisible();
  await expect(news.getByText(/^附件 99\.1 Kravix Therapeutics 宣布/)).toBeVisible();
  // The translation keeps its paragraphs.
  await expect(news.getByText(/^Kravix 首席执行官表示/)).toBeVisible();

  // A story with its title alone does not open; a filing's original opens in a new window.
  await expect(news.getByRole("button", { name: /KRV-201/ })).toHaveCount(0);
  await expect(news.getByText(/KRV-201 二期临床中期数据/)).toBeVisible();
  const original = news.getByRole("link", { name: /^查看原文/ }).first();
  await expect(original).toHaveAttribute("target", "_blank");
  await expect(original).toHaveAttribute("href", /^https:\/\/www\.sec\.gov\//);

  // The offering is in English until it is translated, and cut off.
  await news.getByRole("button", { name: /450 万美元注册直接发行/ }).click();
  await expect(news.getByText("正文开头（英文原文，还没有中文译文）")).toBeVisible();
  await expect(news.getByRole("link", { name: /^到 EDGAR 看全文/ })).toBeVisible();

  await page.goto("/en/stock/KRVX");
  const english = page.getByRole("region", { name: "News & filings" });
  await english.getByRole("button", { name: "Kravix agrees to co-develop drugs with an AI biotech" }).click();
  await expect(english.getByText("8-K items")).toBeVisible();
  await expect(english.getByText("Entry into a Material Definitive Agreement")).toBeVisible();
  await expect(english.getByText("Beginning of the text", { exact: true })).toBeVisible();
  await expect(english.getByText(/^Exhibit 99\.1 Kravix Therapeutics Announces/)).toBeVisible();
  expect(problems).toEqual([]);
});

test("the vote, the discussion and the watchlist show only while switched on, in both languages", async ({ page }) => {
  for (const [path, vote, discussion, watch] of [
    ["/stock/KRVX", "猜涨跌", "讨论", "加自选"],
    ["/en/stock/KRVX", "Up or down", "Discussion", "Watch"],
  ]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: "KRVX" })).toBeVisible();
    await expect(page.getByRole("button", { name: watch, exact: true }), `${watch} on ${path}`).toHaveCount(FEATURES.watchlist ? 1 : 0);
    await expect(page.getByRole("region", { name: vote, exact: true }), `${vote} on ${path}`).toHaveCount(FEATURES.polls ? 1 : 0);
    await expect(page.getByRole("region", { name: discussion, exact: true }), `${discussion} on ${path}`).toHaveCount(FEATURES.discussion ? 1 : 0);
  }
});

test("the watchlist is remembered", async ({ page }) => {
  test.skip(!FEATURES.watchlist, "the watchlist is switched off (src/lib/features.ts)");
  await page.goto("/stock/KRVX");
  await page.getByRole("button", { name: "加自选" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "已自选" })).toHaveAttribute("aria-pressed", "true");
});

test("votes are remembered, and shared with the home page", async ({ page }) => {
  test.skip(!FEATURES.polls, "the polls are switched off (src/lib/features.ts)");
  await page.goto("/stock/KRVX");
  const vote = page.getByRole("region", { name: "猜涨跌" });
  await vote.getByRole("button", { name: "看涨" }).click();
  await expect(vote).toContainText("你选了 看涨");

  await page.reload();
  await expect(vote).toContainText("你选了 看涨");

  await page.goto("/");
  const poll = page.locator("#votes li").filter({ hasText: "KRVX" });
  await expect(poll.getByRole("button", { name: "看涨" })).toHaveAttribute("aria-pressed", "true");
});

test("the discussion loads more comments", async ({ page }) => {
  test.skip(!FEATURES.discussion, "the discussion is switched off (src/lib/features.ts)");
  await page.goto("/stock/KRVX");
  const discussion = page.getByRole("region", { name: "讨论" });
  await expect(discussion.getByRole("article")).toHaveCount(4);
  await discussion.getByRole("button", { name: "加载更多" }).click();
  await expect(discussion.getByRole("article")).toHaveCount(8);
});

test("a mover on the home page opens its stock page", async ({ page }) => {
  await page.clock.install({ time: TUESDAY_MORNING });
  await page.goto("/");
  await page.locator("#movers ol").first().getByRole("link", { name: /KRVX/ }).click();
  await expect(page).toHaveURL(/\/stock\/KRVX$/);
  await expect(page.getByRole("heading", { level: 1, name: "KRVX" })).toBeVisible();
});

test("a stock that was not built ahead of time renders on its first visit", async ({ page }) => {
  const problems = watchConsole(page);
  await page.goto("/en/stock/QBTX");
  await expect(page.getByRole("heading", { level: 1, name: "QBTX" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Dilution radar" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(problems).toEqual([]);
});
