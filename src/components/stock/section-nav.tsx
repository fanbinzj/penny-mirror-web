"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import type { StockSection } from "./sections";

/** Jumps to the page's sections (`sections`, in page order), underlining the one being read. */
export function SectionNav({ sections, commentCount }: { sections: readonly StockSection[]; commentCount: number }) {
  const t = useTranslations("Stock.sections");
  const first = sections[0] ?? "discussion";
  const [active, setActive] = useState<StockSection>(first);
  const ids = sections.join(" ");

  useEffect(() => {
    const elements = ids
      .split(" ")
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    // A section counts as being read once its top passes the upper third of the window.
    const observer = new IntersectionObserver(
      () => {
        const line = window.innerHeight / 3;
        const current = elements.filter((el) => el.getBoundingClientRect().top <= line).at(-1);
        setActive((current?.id as StockSection | undefined) ?? first);
      },
      { rootMargin: "0px 0px -66% 0px", threshold: [0, 1] },
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [ids, first]);

  return (
    <nav aria-label={t("label")} className="flex gap-1 overflow-x-auto border-b border-border whitespace-nowrap">
      {sections.map((id) => (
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
