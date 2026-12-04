import type { NextRequest } from "next/server";
import { getMoversSnapshot } from "@/lib/api/movers";
import { requestLocale } from "../request-locale";

/** GET /api/movers?locale=zh — the top of the movers boards, which the home page polls while the market is open. */
export async function GET(request: NextRequest) {
  return Response.json(await getMoversSnapshot(requestLocale(request)));
}
