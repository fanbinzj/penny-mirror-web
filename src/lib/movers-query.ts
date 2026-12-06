/**
 * The movers page's view: session tab, trading day, filters, sort and page. It lives in the URL
 * (only what differs from the defaults), so a filtered board can be bookmarked or shared.
 */
import type { MoverRow, MoverStage } from "@/lib/api/types";
import { isIsoDate } from "@/lib/market/calendar";
import { TRADING_SESSIONS, type TradingSession } from "@/lib/market/session";

export const PRICE_FILTERS = ["under1", "1to5", "5to20"] as const;
export const FLOAT_FILTERS = ["under5m", "under10m", "under20m"] as const;
export const RVOL_FILTERS = ["5", "10", "20"] as const;
/** The stage chips, in the design's order (第二波 joined the board after the draft). */
export const STAGE_FILTERS = ["continuing", "weakening", "platform", "gapOpen", "secondWave", "notIgnited"] as const satisfies readonly MoverStage[];

export type PriceFilter = (typeof PRICE_FILTERS)[number];
export type FloatFilter = (typeof FLOAT_FILTERS)[number];
export type RvolFilter = (typeof RVOL_FILTERS)[number];

export const SORTABLE_COLUMNS = [
  "rank", "price", "changePct", "highPct", "relativeVolume", "volume", "turnover", "float", "newsScore", "foundAt",
] as const;
export type SortableColumn = (typeof SORTABLE_COLUMNS)[number];

export interface MoversSort {
  id: SortableColumn;
  desc: boolean;
}

export interface MoversQuery {
  /** Null: the tab that fits the market clock. */
  session: TradingSession | null;
  /** Null: the latest trading day. */
  date: string | null;
  price: PriceFilter | null;
  float: FloatFilter | null;
  rvol: RvolFilter | null;
  stage: MoverStage | null;
  sort: MoversSort;
  /** From 1. */
  page: number;
}

export const DEFAULT_SORT: MoversSort = { id: "changePct", desc: true };

export const PAGE_SIZE = 20;

function oneOf<T extends string>(values: readonly T[], value: string | null): T | null {
  return value !== null && (values as readonly string[]).includes(value) ? (value as T) : null;
}

/** Reads the view from URL search parameters, ignoring anything it does not recognise. */
export function parseMoversQuery(params: URLSearchParams): MoversQuery {
  const [sortId, direction] = (params.get("sort") ?? "").split(".");
  const sortColumn = oneOf(SORTABLE_COLUMNS, sortId);
  const date = params.get("date");
  const page = Number(params.get("page"));
  return {
    session: oneOf(TRADING_SESSIONS, params.get("session")),
    date: date && isIsoDate(date) ? date : null,
    price: oneOf(PRICE_FILTERS, params.get("price")),
    float: oneOf(FLOAT_FILTERS, params.get("float")),
    rvol: oneOf(RVOL_FILTERS, params.get("rvol")),
    stage: oneOf(STAGE_FILTERS, params.get("stage")),
    sort: sortColumn ? { id: sortColumn, desc: direction !== "asc" } : DEFAULT_SORT,
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

/** The search string for a view, leaving out defaults: "?session=pre&stage=continuing". */
export function serializeMoversQuery(query: MoversQuery): string {
  const params = new URLSearchParams();
  if (query.session) params.set("session", query.session);
  if (query.date) params.set("date", query.date);
  if (query.price) params.set("price", query.price);
  if (query.float) params.set("float", query.float);
  if (query.rvol) params.set("rvol", query.rvol);
  if (query.stage) params.set("stage", query.stage);
  if (query.sort.id !== DEFAULT_SORT.id || query.sort.desc !== DEFAULT_SORT.desc) {
    params.set("sort", `${query.sort.id}.${query.sort.desc ? "desc" : "asc"}`);
  }
  if (query.page > 1) params.set("page", String(query.page));
  const search = params.toString();
  return search ? `?${search}` : "";
}

/** Applies a change to the view; anything but a page turn starts again from page 1. */
export function updateMoversQuery(query: MoversQuery, change: Partial<MoversQuery>): MoversQuery {
  return { ...query, page: 1, ...change };
}

const M = 1_000_000;

const PRICE_RANGES: Record<PriceFilter, [number, number]> = { under1: [0, 1], "1to5": [1, 5], "5to20": [5, 20] };
const FLOAT_LIMITS: Record<FloatFilter, number> = { under5m: 5 * M, under10m: 10 * M, under20m: 20 * M };

/** The rows that pass the price, float, relative-volume and stage filters. A row without the number a filter needs does not pass it. */
export function filterMovers(rows: readonly MoverRow[], query: Pick<MoversQuery, "price" | "float" | "rvol" | "stage">): MoverRow[] {
  return rows.filter((row) => {
    if (query.price) {
      const [low, high] = PRICE_RANGES[query.price];
      if (row.price === null || row.price < low || row.price >= high) return false;
    }
    if (query.float && (row.float === null || row.float >= FLOAT_LIMITS[query.float])) return false;
    if (query.rvol && (row.relativeVolume === null || row.relativeVolume < Number(query.rvol))) return false;
    if (query.stage && row.stage !== query.stage) return false;
    return true;
  });
}

/** Whether any filter is set. */
export function hasFilters(query: MoversQuery): boolean {
  return Boolean(query.price || query.float || query.rvol || query.stage);
}
