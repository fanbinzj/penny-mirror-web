import type { NextRequest } from "next/server";
import { getStockComments } from "@/lib/api/stock";
import { COMMENT_SORTS, type CommentSort } from "@/lib/api/types";
import { normalizeTicker } from "@/lib/tickers";
import { requestLocale } from "../../../request-locale";

/** GET /api/stock/KRVX/comments?sort=top&cursor=4 — a page of the stock's discussion. */
export async function GET(request: NextRequest, { params }: RouteContext<"/api/stock/[ticker]/comments">) {
  const symbol = normalizeTicker(decodeURIComponent((await params).ticker));
  const search = request.nextUrl.searchParams;
  const sort = (search.get("sort") ?? "latest") as CommentSort;
  if (!symbol || !COMMENT_SORTS.includes(sort)) {
    return Response.json({ error: "unknown ticker or sort" }, { status: 400 });
  }
  return Response.json(await getStockComments(requestLocale(request), symbol, sort, search.get("cursor")));
}
