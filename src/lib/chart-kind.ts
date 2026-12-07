import { createLocalStore } from "@/lib/local-store";

/** How the stock page draws prices: candlesticks (K 线), or the closes as a line. */
export const CHART_KINDS = ["candles", "line"] as const;
export type ChartKind = (typeof CHART_KINDS)[number];

/** The reader's choice, for every stock page: candlesticks until they pick the line. */
export const chartKindStore = createLocalStore<ChartKind>("yj-chart-kind", "candles");

/** The stored choice, or candlesticks when what is stored is not one of the kinds. */
export function chartKindOf(saved: unknown): ChartKind {
  return CHART_KINDS.find((kind) => kind === saved) ?? "candles";
}
