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
