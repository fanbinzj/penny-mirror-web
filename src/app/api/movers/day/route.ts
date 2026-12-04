import type { NextRequest } from "next/server";
import { getMoversDay } from "@/lib/api/movers";
import { requestLocale } from "../../request-locale";

/**
 * GET /api/movers/day?locale=zh&date=2026-11-30 — every row of a trading day's boards (the latest day
 * without `date`). 404 when the date is not a trading day in the available history.
 */
export async function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get("date") ?? undefined;
  const day = await getMoversDay(requestLocale(request), date);
  if (!day) return Response.json({ error: "no boards for that date" }, { status: 404 });
  return Response.json(day);
}
