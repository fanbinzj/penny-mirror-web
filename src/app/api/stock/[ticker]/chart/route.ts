import type { NextRequest } from "next/server";
import { getStockChart } from "@/lib/api/stock";
import { STOCK_RANGES, type StockRange } from "@/lib/api/types";
import { normalizeTicker } from "@/lib/tickers";
import { requestLocale } from "../../../request-locale";

/** GET /api/stock/KRVX/chart?range=5d — the price chart for one time range. */
export async function GET(request: NextRequest, { params }: RouteContext<"/api/stock/[ticker]/chart">) {
  const symbol = normalizeTicker(decodeURIComponent((await params).ticker));
  const range = request.nextUrl.searchParams.get("range") as StockRange | null;
  if (!symbol || !range || !STOCK_RANGES.includes(range)) {
    return Response.json({ error: "unknown ticker or range" }, { status: 400 });
  }
  const chart = await getStockChart(requestLocale(request), symbol, range);
  if (!chart) return Response.json({ error: "no such stock" }, { status: 404 });
  return Response.json(chart);
}
