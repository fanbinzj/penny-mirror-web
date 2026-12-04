import type { Page } from "@playwright/test";

/** Collects console errors and warnings (hydration mismatches included) and page errors. */
export function watchConsole(page: Page) {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  return problems;
}

/** Tuesday 10:42 in New York: the regular session is running. */
export const TUESDAY_MORNING = new Date("2026-12-01T15:42:00Z");
