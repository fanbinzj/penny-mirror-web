"use client";

import { useTranslations } from "next-intl";
import type { FormEvent } from "react";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { useRouter } from "@/i18n/navigation";

const TICKER = /^[A-Za-z][A-Za-z0-9.-]{0,9}$/;

/** Ticker search: a symbol opens its stock page. Company-name search needs the backend and comes later. */
export function HeaderSearch() {
  const t = useTranslations("Header");
  const router = useRouter();

  function openStock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    if (TICKER.test(query)) router.push(`/stock/${query.toUpperCase()}`);
  }

  return (
    <form role="search" onSubmit={openStock} className="min-w-[248px]">
      <InputGroup className="h-10 gap-2 rounded-full border-0 bg-card px-3.5 dark:bg-card">
        <InputGroupAddon className="p-0">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="stroke-muted-foreground">
            <circle cx="7" cy="7" r="5" fill="none" strokeWidth="1.5" />
            <path d="M11 11 L14 14" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </InputGroupAddon>
        <InputGroupInput
          name="q"
          type="search"
          autoComplete="off"
          aria-label={t("searchLabel")}
          placeholder={t("searchPlaceholder")}
          className="h-full px-0 text-sm md:text-sm"
        />
      </InputGroup>
    </form>
  );
}
