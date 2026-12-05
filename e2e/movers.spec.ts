import fs from "node:fs";
import { expect, test } from "@playwright/test";
import { previousTradingDay } from "../src/lib/market/calendar";
import { TUESDAY_MORNING, watchConsole } from "./console";

test("the movers page opens on the running session and keeps its view in the URL", async ({ page }) => {
  const problems = watchConsole(page);
  await page.clock.install({ time: TUESDAY_MORNING });
  await page.goto("/movers");
  await expect(page.getByRole("tab", { name: /盘中/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByText("显示 1–20 · 共 79 只")).toBeVisible();

  await page.getByRole("tab", { name: /盘前/ }).click();
  await page.getByRole("button", { name: "延续" }).click();
  await expect(page).toHaveURL(/\/movers\?session=pre&stage=continuing$/);
  await page.reload();
  await expect(page.getByRole("tab", { name: /盘前/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("button", { name: "延续" })).toHaveAttribute("aria-pressed", "true");

  // The other language keeps the view.
  await page.getByRole("link", { name: "切换语言" }).click();
  await expect(page).toHaveURL(/\/en\/movers\?session=pre&stage=continuing$/);
  await expect(page.getByRole("button", { name: "Continuing" })).toHaveAttribute("aria-pressed", "true");
  await page.waitForLoadState("networkidle");
  expect(problems).toEqual([]);
});

test("the home page's board links open the matching tab", async ({ page }) => {
  await page.clock.install({ time: TUESDAY_MORNING });
  await page.goto("/");
  await page.getByRole("link", { name: "查看完整盘中榜 →" }).click();
  await expect(page).toHaveURL(/\/movers\?session=regular$/);
  await expect(page.getByRole("tab", { name: /盘中/ })).toHaveAttribute("aria-selected", "true");
});

test("sorting and paging work together", async ({ page }) => {
  await page.goto("/movers?session=regular");
  await page.getByRole("button", { name: "按量比排序" }).click();
  await expect(page).toHaveURL(/sort=relativeVolume\.desc/);
  await expect(page.locator("tbody tr").first()).toContainText("ZNTQ"); // relative volume 112.5
  await page.getByRole("button", { name: "下一页" }).click();
  await expect(page.getByText("显示 21–40 · 共 79 只")).toBeVisible();
  await expect(page).toHaveURL(/page=2/);
});

test("exports the board as CSV", async ({ page }) => {
  await page.goto("/movers?session=pre");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "导出 CSV" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^yaojing-movers-\d{4}-\d{2}-\d{2}-pre\.csv$/);
  const lines = fs.readFileSync(await file.path(), "utf8").replace(/^﻿/, "").split("\r\n");
  expect(lines).toHaveLength(1 + 31);
  expect(lines[1]).toMatch(/^1,ZNTQ,Zentiq Systems,0.83,88.4,/);
});

test("loads an earlier trading day", async ({ page }) => {
  await page.goto("/movers");
  const picker = page.getByRole("combobox", { name: "交易日" });
  const earlier = previousTradingDay(previousTradingDay(await picker.inputValue()));
  // The picker offers only the days that have boards.
  await expect(picker.locator(`option[value="${earlier}"]`)).toHaveCount(1);
  const response = page.waitForResponse((r) => r.url().includes(`/api/movers/day?locale=zh&date=${earlier}`));
  await picker.selectOption(earlier);
  expect((await response).ok()).toBe(true);
  await expect(page.getByText(`${earlier} 的最终榜 · 示例数据`)).toBeVisible();
  await expect(page.locator("tbody tr").first()).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`date=${earlier}`));
});
