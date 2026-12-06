/**
 * What the site shows beyond the movers board. Version 1 is the movers board alone: the home
 * page's boards, the movers page and stock pages (the user's decision of 2026-12-06, web #2), so
 * everything here is off. The code and sample data stay: turn a section on to bring it back,
 * together with its link in the main navigation, and add it to the site's description
 * (`Metadata.description` in messages/{zh,en}.json).
 */
export const FEATURES = {
  /** 猜涨跌: the home page's polls and the stock page's up-or-down pick. */
  polls: false,
  /** 模拟复盘 on the home page. */
  replay: false,
  /** 历史上的今天 on the home page. */
  onThisDay: false,
  /** 统计实验室 on the home page. */
  statsLab: false,
  /** AI 自建策略 on the home page. It links to the replay, so turn that on with it. */
  strategy: false,
  /** 讨论 on the stock page. */
  discussion: false,
  /** 登录: the header's sign-in button. Sign-in (Clerk) is not wired up yet, and nothing in version 1 needs it. */
  signIn: false,
  /** 加自选: the stock page's watchlist button. There is no watchlist page yet. */
  watchlist: false,
};

/** The switches, each a plain boolean so tests can turn sections on. */
export type Features = typeof FEATURES;
