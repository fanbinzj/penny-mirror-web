"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useLocalStore } from "@/hooks/use-local-store";
import { cn } from "@/lib/utils";
import { toggleWatch, watchlistStore } from "@/lib/watchlist";

/** 加自选 (kept in the browser until accounts exist; `watchlist` switches it on) and 分享 (the system share sheet, or copy the link). */
export function StockActions({ symbol, title, watchlist }: { symbol: string; title: string; watchlist: boolean }) {
  const t = useTranslations("Stock");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // Dismissed, or not allowed here: fall back to copying.
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.prompt(t("share"), url);
    }
  }

  return (
    <div className="relative flex gap-2">
      {watchlist ? <WatchButton symbol={symbol} /> : null}
      <Button type="button" variant="outline" size="icon" aria-label={t("share")} onClick={share} className="size-10 rounded-full">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path
            d="M8 2 V10 M4.5 5.5 L8 2 L11.5 5.5 M3 9 V13.5 H13 V9"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </Button>
      <span role="status" className={cn("absolute top-full right-0 mt-1 text-xs whitespace-nowrap text-muted-foreground", !copied && "sr-only")}>
        {copied ? t("linkCopied") : ""}
      </span>
    </div>
  );
}

/** 加自选 / 已自选, remembered in this browser. */
function WatchButton({ symbol }: { symbol: string }) {
  const t = useTranslations("Stock");
  const watching = useLocalStore(watchlistStore).includes(symbol);
  return (
    <Button
      type="button"
      variant="outline"
      size="pill"
      aria-pressed={watching}
      onClick={() => toggleWatch(symbol)}
      className={cn("gap-1.5 px-4 font-semibold", watching && "border-warn-soft bg-warn-soft text-warn hover:bg-warn-soft")}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <path
          d="M8 1.8 L9.9 5.7 L14.2 6.3 L11.1 9.3 L11.8 13.6 L8 11.6 L4.2 13.6 L4.9 9.3 L1.8 6.3 L6.1 5.7 Z"
          fill={watching ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </svg>
      {watching ? t("watching") : t("watch")}
    </Button>
  );
}
