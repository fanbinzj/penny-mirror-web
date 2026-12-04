import { hasLocale } from "next-intl";
import type { NextRequest } from "next/server";
import { routing } from "@/i18n/routing";
import { getMoversSnapshot } from "@/lib/api/movers";

/** GET /api/movers?locale=zh — the movers boards the home page polls while the market is open. */
export async function GET(request: NextRequest) {
  const requested = request.nextUrl.searchParams.get("locale");
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  return Response.json(await getMoversSnapshot(locale));
}
