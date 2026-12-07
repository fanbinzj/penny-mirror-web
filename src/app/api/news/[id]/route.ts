import type { NextRequest } from "next/server";
import { getNewsDetail, NEWS_ID_PATTERN } from "@/lib/api/news";
import { requestLocale } from "../../request-locale";

/** GET /api/news/sec-0001193125-26-123456 — what more a news item has to read: an 8-K's items, the start of its text. */
export async function GET(request: NextRequest, { params }: RouteContext<"/api/news/[id]">) {
  const id = decoded((await params).id);
  if (id === null || !NEWS_ID_PATTERN.test(id)) return Response.json({ error: "unknown news id" }, { status: 400 });
  const detail = await getNewsDetail(requestLocale(request), id);
  if (!detail) return Response.json({ error: "no such news" }, { status: 404 });
  return Response.json(detail);
}

function decoded(segment: string): string | null {
  try {
    return decodeURIComponent(segment);
  } catch {
    return null;
  }
}
