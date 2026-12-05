/**
 * The API's answers as the pages read them: the site's own fields added, and every value the pages
 * switch on checked, since a later version of the API may send values this site does not know yet.
 */
import { TRADING_SESSIONS } from "@/lib/market/session";
import type { MoversDay, StockChart, StockDetail } from "./types";
import type * as v1 from "./v1";

const STAGES = ["gapOpen", "continuing", "platform", "weakening", "secondWave", "notIgnited"] as const satisfies readonly v1.MoverStage[];
const IGNITION_KINDS = ["news", "breakout", "gap"] as const satisfies readonly v1.IgnitionKind[];
const MARKS = ["brokeDown", "gapped", "lowActivity"] as const satisfies readonly v1.MoverMark[];
const ACTION_KINDS = ["reverseSplit", "split", "symbolChange", "rename"] as const satisfies readonly v1.CorporateAction["kind"][];

/** The value if the pages know it, otherwise null. */
function known<T extends string>(values: readonly T[], value: unknown): T | null {
  return typeof value === "string" && (values as readonly string[]).includes(value) ? (value as T) : null;
}

function moverRow(row: v1.MoverRow): v1.MoverRow {
  return {
    ...row,
    ignition: row.ignition ? { ...row.ignition, kind: known(IGNITION_KINDS, row.ignition.kind) } : null,
    trend: row.trend ?? [],
    stage: known(STAGES, row.stage),
    mark: known(MARKS, row.mark),
  };
}

/** GET /movers → the movers page's day. Every board is the response's trading day. */
export function moversDayFromApi(body: v1.MoversResponse, generatedAt: number): MoversDay {
  const boards = {} as MoversDay["boards"];
  for (const session of TRADING_SESSIONS) {
    const board = body.boards[session] ?? { session, total: 0, ignited: 0, rows: [] };
    boards[session] = { ...board, session, tradeDate: body.tradeDate, rows: board.rows.map(moverRow) };
  }
  return { source: "api", generatedAt, tradeDate: body.tradeDate, asOf: body.asOf, boards };
}

/** A 1-day chart with nothing on it, for a stock the API has no chart for. */
export const EMPTY_DAY_CHART: StockChart = { range: "1d", intraday: true, previousClose: null, points: [], ignition: null };

/**
 * GET /stocks/{symbol} and its 1-day chart → the stock page. The API only has the day after the close,
 * so the close leads and the after-hours price, if any, sits next to it. The poll and the discussion
 * come from elsewhere (`social`).
 */
export function stockDetailFromApi(
  stock: v1.StockResponse,
  chart: v1.StockChartResponse | null,
  { generatedAt, fallbackTradeDate, social }: { generatedAt: number; fallbackTradeDate: string; social: Pick<StockDetail, "poll" | "comments"> },
): StockDetail {
  const { quote, ignition, formerSymbols, corporateActions, ...profile } = stock;
  return {
    source: "api",
    generatedAt,
    tradeDate: quote?.tradeDate ?? fallbackTradeDate,
    profile,
    quote: quote
      ? {
          ...quote,
          priceKind: "close",
          extended: quote.afterHours ? { session: "post", price: quote.afterHours.price, changePct: quote.afterHours.changePct } : null,
        }
      : null,
    ignition: ignition ? { ...ignition, kind: null, stage: null } : null,
    formerSymbols: formerSymbols ?? [],
    corporateActions: (corporateActions ?? []).filter((action) => known(ACTION_KINDS, action.kind) !== null),
    chart: chart ?? EMPTY_DAY_CHART,
    ...social,
  };
}
