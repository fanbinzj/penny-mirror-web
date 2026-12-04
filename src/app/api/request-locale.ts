import { hasLocale } from "next-intl";
import type { NextRequest } from "next/server";
import { routing, type Locale } from "@/i18n/routing";

/** The `locale` query parameter, or the default locale. */
export function requestLocale(request: NextRequest): Locale {
  const requested = request.nextUrl.searchParams.get("locale");
  return hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
}
