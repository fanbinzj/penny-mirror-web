import { TRADING_SESSIONS, type MarketPhase, type TradingSession } from "./session";

/** live: the session running now; done: a finished session's final board; upcoming: still showing the previous trading day. */
export type PanelStatus = "live" | "done" | "upcoming";

export interface PanelLayout {
  session: TradingSession;
  /** The emphasised panel shows the full table; the others a compact list. */
  focus: boolean;
  status: PanelStatus;
  /** Flex order: earlier sessions sit left of the focused one, later sessions right. */
  order: -1 | 0 | 1;
}

/**
 * How the pre-market / regular / after-hours boards are arranged for a market phase.
 * The running session is emphasised; when the market is closed the after-hours board is,
 * since it is the most recent final board.
 */
export function layoutPanels(phase: MarketPhase): PanelLayout[] {
  const closed = phase === "closed";
  const current = closed ? TRADING_SESSIONS.length : TRADING_SESSIONS.indexOf(phase);
  const focus = closed ? TRADING_SESSIONS.length - 1 : current;
  return TRADING_SESSIONS.map((session, i) => ({
    session,
    focus: i === focus,
    status: i === current ? "live" : i < current ? "done" : "upcoming",
    order: i === focus ? 0 : i < focus ? -1 : 1,
  }));
}
