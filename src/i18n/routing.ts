import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["zh", "en"],
  defaultLocale: "zh",
  // Chinese is served at "/", English at "/en".
  localePrefix: "as-needed",
  // Many overseas Chinese readers use English-language browsers, so "/" never redirects on Accept-Language.
  localeDetection: false,
  // Without detection the locale cookie would never be read.
  localeCookie: false,
});

export type Locale = (typeof routing.locales)[number];

/** BCP 47 tag for <html lang> and Intl formatters. */
export const LANGUAGE_TAGS: Record<Locale, string> = { zh: "zh-CN", en: "en-US" };
