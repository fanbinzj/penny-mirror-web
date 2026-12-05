/**
 * The stock page's sections in page order, as the section navigation lists them. Kept out of the
 * navigation's client module so the server-rendered page can read the list itself.
 */
export const STOCK_SECTIONS = ["news", "splits", "earnings", "discussion"] as const;
export type StockSection = (typeof STOCK_SECTIONS)[number];
