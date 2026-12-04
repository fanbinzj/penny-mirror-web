"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Link, usePathname } from "@/i18n/navigation";
import { LANGUAGE_TAGS } from "@/i18n/routing";
import { cn } from "@/lib/utils";

/** 中 / EN: a link to the same page in the other language, keeping the page's view (the movers page's filters, say). */
export function LocaleSwitch() {
  return <LocaleLink pathname={usePathname()} query={Object.fromEntries(useSearchParams())} />;
}

/** The switch for a given pathname; the Suspense fallback points at the home page until the URL is known. */
export function LocaleLink({ pathname, query }: { pathname: string; query?: Record<string, string> }) {
  const t = useTranslations("Header");
  const locale = useLocale();
  const other = locale === "zh" ? "en" : "zh";

  return (
    <Link
      href={{ pathname, query }}
      locale={other}
      hrefLang={LANGUAGE_TAGS[other]}
      aria-label={t("switchLanguage")}
      className="inline-flex h-10 items-center gap-1 rounded-md px-3 text-muted-foreground hover:no-underline"
    >
      <span className={cn(locale === "zh" && "text-foreground")}>中</span>
      <span aria-hidden="true">/</span>
      <span className={cn(locale === "en" && "text-foreground")}>EN</span>
    </Link>
  );
}
