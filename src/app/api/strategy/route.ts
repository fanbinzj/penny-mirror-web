import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { buildStrategy, MAX_STRATEGY_DESCRIPTION } from "@/lib/api/strategy";

/** POST /api/strategy { description, locale } — builds and backtests a strategy from a plain-language idea. */
export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const { description, locale } = (body ?? {}) as { description?: unknown; locale?: unknown };
  const text = typeof description === "string" ? description.trim() : "";
  if (!text || text.length > MAX_STRATEGY_DESCRIPTION) {
    return Response.json(
      { error: `description must be 1-${MAX_STRATEGY_DESCRIPTION} characters` },
      { status: 400 },
    );
  }
  return Response.json(
    await buildStrategy({
      description: text,
      locale: hasLocale(routing.locales, locale) ? locale : routing.defaultLocale,
    }),
  );
}
