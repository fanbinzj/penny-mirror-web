"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export const STOCK_SECTIONS = ["news", "splits", "earnings", "discussion"] as const;
export type StockSection = (typeof STOCK_SECTIONS)[number];

/** Jumps to the page's sections, underlining the one being read. */
export function SectionNav({ commentCount }: { commentCount: number }) {
  const t = useTranslations("Stock.sections");
  const [active, setActive] = useState<StockSection>("news");

  useEffect(() => {
    const sections = STOCK_SECTIONS.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => el !== null);
    // A section counts as being read once its top passes the upper third of the window.
    const observer = new IntersectionObserver(
      () => {
        const line = window.innerHeight / 3;
        const current = sections.filter((el) => el.getBoundingClientRect().top <= line).at(-1);
        setActive((current?.id as StockSection | undefined) ?? "news");
      },
      { rootMargin: "0px 0px -66% 0px", threshold: [0, 1] },
    );
    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <nav aria-label={t("label")} className="flex gap-1 overflow-x-auto border-b border-border whitespace-nowrap">
      {STOCK_SECTIONS.map((id) => (
        <a
          key={id}
          href={`#${id}`}
          aria-current={active === id ? "location" : undefined}
          onClick={() => setActive(id)}
          className={cn(
            "-mb-px shrink-0 border-b-2 px-3.5 py-3 hover:no-underline",
            active === id ? "border-primary font-semibold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {t(id)}
          {id === "discussion" ? <span className="ml-1 font-normal text-muted-foreground">{commentCount}</span> : null}
        </a>
      ))}
    </nav>
  );
}
