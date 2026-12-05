import { TRADING_SESSIONS } from "@/lib/market/session";
import type { MoversDay, MoversSnapshot } from "./types";

/** Rows the home page shows per session. */
export const HOME_ROWS = 10;

/** The home page's boards: the top of each of a day's three boards. */
export function topOfBoards(day: MoversDay, rows = HOME_ROWS): MoversSnapshot {
  const boards = {} as MoversSnapshot["boards"];
  for (const session of TRADING_SESSIONS) {
    const board = day.boards[session];
    boards[session] = { ...board, rows: board.rows.slice(0, rows) };
  }
  return { source: day.source, tradeDate: day.tradeDate, asOf: day.asOf, boards };
}

/** The tickers worth building pages for ahead of time: everything in the top ten of a day's boards, once each. */
export function topTickers(day: MoversDay, rows = HOME_ROWS): string[] {
  return [...new Set(TRADING_SESSIONS.flatMap((session) => day.boards[session].rows.slice(0, rows).map((row) => row.symbol)))];
}
