import { expect, test } from "@playwright/test";
import { FEATURES } from "../src/lib/features";
import { watchConsole } from "./console";

/** The home page's sections after the movers, by element id, and whether each is switched on. */
const SECTIONS = [
  { id: "votes", on: FEATURES.polls },
  { id: "replay", on: FEATURES.replay },
  { id: "history", on: FEATURES.onThisDay },
  { id: "ai-stats", on: FEATURES.statsLab },
  { id: "ai-strategy", on: FEATURES.strategy },
];

test("the home page renders without console errors", async ({ page }) => {
  const problems = watchConsole(page);
  await page.goto("/");
  await expect(page).toHaveTitle("妖镜");
  await expect(page.getByRole("heading", { level: 1, name: "异动榜" })).toBeVisible();
  await expect(page.getByRole("contentinfo")).toContainText("不构成任何投资建议");
  await page.waitForLoadState("networkidle");
  expect(problems).toEqual([]);
});

test("the home page shows the movers and only what is switched on, in both languages", async ({ page }) => {
  for (const [path, signIn] of [
    ["/", "登录"],
    ["/en", "Log in"],
  ]) {
    await page.goto(path);
    await expect(page.locator("#movers")).toBeVisible();
    await expect(page.getByRole("banner").getByRole("button", { name: signIn, exact: true })).toHaveCount(FEATURES.signIn ? 1 : 0);
    for (const { id, on } of SECTIONS) {
      await expect(page.locator(`#${id}`), `section #${id} on ${path}`).toHaveCount(on ? 1 : 0);
      await expect(page.getByRole("banner").locator(`a[href$="#${id}"]`), `link to #${id} on ${path}`).toHaveCount(on ? 1 : 0);
    }
  }
});

test("the movers board follows the US Eastern clock", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-01T15:42:00Z") }); // Tuesday 10:42 ET
  await page.goto("/");
  await expect(page.getByText("盘中进行中", { exact: true })).toBeVisible();
  await expect(page.locator("#movers table")).toHaveCount(1);
  // The top three are cards above the table; the table starts at rank 4.
  await expect(page.locator("#movers ol").first()).toContainText("KRVX");
  await expect(page.locator("#movers table")).toContainText("PXRB");
});

test("long headlines never push a row's change out of its panel", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-01T15:42:00Z") });
  await page.goto("/");
  await expect(page.getByText("盘中进行中", { exact: true })).toBeVisible();
  const overflowing = await page.evaluate(() =>
    [...document.querySelectorAll("#movers h2")].flatMap((heading) => {
      const panel = heading.parentElement!.parentElement!;
      const edge = panel.getBoundingClientRect().right;
      return [...panel.querySelectorAll("ol a")]
        .filter((row) => row.lastElementChild!.getBoundingClientRect().right > edge + 0.5)
        .map((row) => row.textContent);
    }),
  );
  expect(overflowing).toEqual([]);
});

test("the movers board shows the final after-hours board on a market holiday", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-11-26T15:00:00Z") }); // Thanksgiving
  await page.goto("/");
  await expect(page.getByText("休市", { exact: true })).toBeVisible();
  await expect(page.locator("#movers table")).toContainText("KRVX");
  await expect(page.locator("#movers")).toContainText("LUMQ");
});

test("switches between Chinese and English", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "切换语言" }).click();
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.getByRole("heading", { level: 1, name: "Movers" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en-US");
  await page.getByRole("link", { name: "Switch language" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "异动榜" })).toBeVisible();
  await expect(page).not.toHaveURL(/\/en/);
});

test("theme and up/down colours apply at once and survive a reload", async ({ page }) => {
  await page.goto("/");
  const html = page.locator("html");
  await page.getByRole("group", { name: "主题" }).getByRole("button", { name: "浅色" }).click();
  await page.getByRole("group", { name: "涨跌颜色" }).getByRole("button", { name: "红涨绿跌" }).click();
  await expect(html).toHaveAttribute("data-theme", "light");
  await expect(html).toHaveAttribute("data-updown", "red-up");

  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "light");
  await expect(html).toHaveAttribute("data-updown", "red-up");
  await expect(page.getByRole("group", { name: "主题" }).getByRole("button", { name: "浅色" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("a vote is counted and can be changed", async ({ page }) => {
  test.skip(!FEATURES.polls, "the polls are switched off (src/lib/features.ts)");
  await page.goto("/");
  const poll = page.locator("#votes li").filter({ hasText: "KRVX" });
  await poll.getByRole("button", { name: "看涨" }).click();
  await expect(poll.getByRole("button", { name: "看涨" })).toHaveAttribute("aria-pressed", "true");
  await expect(poll).toContainText("1,205 人");
  await poll.getByRole("button", { name: "看跌" }).click();
  await expect(poll.getByRole("button", { name: "看涨" })).toHaveAttribute("aria-pressed", "false");
});

test("rebuilding a strategy calls the strategy API", async ({ page }) => {
  test.skip(!FEATURES.strategy, "the AI strategy is switched off (src/lib/features.ts)");
  await page.goto("/");
  const response = page.waitForResponse((r) => r.url().endsWith("/api/strategy") && r.request().method() === "POST");
  await page.getByRole("button", { name: "重新生成" }).click();
  expect((await response).ok()).toBe(true);
  await expect(page.locator("#ai-strategy")).toContainText("买入价 −8%");
});

test("searching a ticker opens its stock page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("searchbox", { name: "搜索股票" }).fill("xaaa");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/stock\/XAAA$/);
  await expect(page.getByRole("heading", { level: 1, name: "XAAA" })).toBeVisible();
});

test("unknown paths get a localized 404", async ({ page }) => {
  const response = await page.goto("/en/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
});
