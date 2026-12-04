"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
  { key: "home", href: "/" },
  { key: "movers", href: "/movers" },
  { key: "votes", href: { pathname: "/", hash: "votes" } },
  { key: "replay", href: { pathname: "/", hash: "replay" } },
  { key: "onThisDay", href: { pathname: "/", hash: "history" } },
  { key: "statsLab", href: { pathname: "/", hash: "ai-stats" } },
  { key: "strategy", href: { pathname: "/", hash: "ai-strategy" } },
] as const;

/** The main navigation, highlighting the current page. */
export function MainNav() {
  return <NavLinks pathname={usePathname()} />;
}

/**
 * The navigation for a known pathname, or with nothing highlighted while the pathname is unknown
 * (the Suspense fallback on routes whose URL is only known at request time).
 */
export function NavLinks({ pathname }: { pathname: string | null }) {
  const t = useTranslations("Nav");

  return (
    <nav aria-label={t("label")} className="flex flex-wrap gap-1 text-[15px]">
      {ITEMS.map(({ key, href }) => {
        const current =
          pathname !== null && (key === "home" ? pathname === "/" : key === "movers" && pathname.startsWith("/movers"));
        return (
          <Link
            key={key}
            href={href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "rounded-md px-3 py-2",
              current ? "bg-accent font-semibold text-foreground" : "text-muted-foreground",
            )}
          >
            {t(key)}
          </Link>
        );
      })}
    </nav>
  );
}
