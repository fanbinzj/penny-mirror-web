import type { Locale } from "@/i18n/routing";
import { mockStrategyResult } from "./mock/home";
import type { StrategyResult } from "./types";

export const MAX_STRATEGY_DESCRIPTION = 2000;

/**
 * Turns a plain-language trading idea into rules and a backtest.
 * Until the backend's strategy builder exists, every idea gets the sample result.
 */
export async function buildStrategy(input: { description: string; locale: Locale }): Promise<StrategyResult> {
  return mockStrategyResult(input.locale);
}
