"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { PANEL_STATUS_TONE } from "@/components/market/tones";
import { Badge } from "@/components/ui/badge";
import { useClientMinute, useDevPhaseOverride } from "@/hooks/use-market-clock";
import { Link } from "@/i18n/navigation";
import { fetchMoversSnapshot } from "@/lib/api/client";
import type { MoverBoard, MoverRow, MoversSnapshot } from "@/lib/api/types";
import { formatPrice, formatSignedPercent } from "@/lib/format";
import { layoutPanels, type PanelLayout } from "@/lib/market/movers-layout";
import { formatEtClock, formatLocalClock, marketPhase } from "@/lib/market/session";
import { cn } from "@/lib/utils";
import { MoversTable } from "./movers-table";

const REFRESH_MS = 60_000;

/**
 * Wide screens keep the draft's chronological row (earlier | running | later). When the panels
 * wrap (the row needs about 1240px), the emphasised board comes first so readers see it without scrolling.
 */
const ORDER_CLASS: Record<PanelLayout["order"], string> = {
  [-1]: "xl:-order-1",
  0: "-order-1 xl:order-0",
  1: "xl:order-1",
};

/**
 * 异动榜: the pre-market, regular and after-hours boards side by side, with the running session
 * emphasised. Follows the US Eastern clock live and polls fresh boards while the market is open.
 */
export function MoversSection({ snapshot, renderedAt }: { snapshot: MoversSnapshot; renderedAt: number }) {
  const t = useTranslations("Movers");
  const locale = useLocale();
  const clientNow = useClientMinute();
  const now = clientNow ?? new Date(renderedAt);
  const phase = useDevPhaseOverride() ?? marketPhase(now);

  const { data } = useQuery({
    queryKey: ["movers", locale],
    queryFn: () => fetchMoversSnapshot(locale),
    initialData: snapshot,
    initialDataUpdatedAt: renderedAt,
    staleTime: REFRESH_MS,
    // Poll only in the browser. While prerendering, a disabled query also skips the staleness check
    // (which reads the current time), so the server render uses the snapshot as is.
    enabled: clientNow !== null,
    refetchInterval: phase === "closed" ? false : REFRESH_MS,
  });

  const et = formatEtClock(now);
  // The reader's own time is only known in the browser; skip it when it equals New York's.
  const local = clientNow ? formatLocalClock(clientNow) : null;
  const asOf = formatEtClock(new Date(data.asOf));

  return (
    <section id="movers" aria-labelledby="movers-heading">
      <div className="mb-4 flex flex-wrap items-end gap-x-6 gap-y-3">
        <div className="flex flex-col gap-1">
          <h1 id="movers-heading" className="text-[28px] font-black">
            {t("title")}
          </h1>
          <span className="text-[13px] text-muted-foreground">{t("hours")}</span>
        </div>
        <p className="ml-auto flex items-center gap-2 text-[13px] text-muted-foreground">
          <span
            aria-hidden="true"
            className={cn("size-2 rounded-full", phase === "closed" ? "bg-muted-foreground" : "bg-up")}
          />
          <span className="font-semibold text-foreground">
            {phase === "closed" ? t("statusClosed") : t("statusLive", { session: t(`sessions.${phase}`) })}
          </span>
          <span>{local && local !== et ? t("clockWithLocal", { et, local }) : t("clock", { et })}</span>
        </p>
      </div>
      <div className="flex flex-wrap items-stretch gap-4">
        {layoutPanels(phase).map((layout) => (
          <MoversPanel key={layout.session} layout={layout} board={data.boards[layout.session]} asOf={asOf} />
        ))}
      </div>
    </section>
  );
}

function MoversPanel({ layout, board, asOf }: { layout: PanelLayout; board: MoverBoard; asOf: string }) {
  const t = useTranslations("Movers");
  const session = t(`sessions.${layout.session}`);
  const count = t("count", { total: board.total, ignited: board.ignited });

  return (
    <div
      className={cn(
        "flex min-w-0 flex-col overflow-hidden rounded-panel bg-card",
        layout.focus ? "flex-[2.6_1_640px] shadow-[inset_0_3px_0_var(--primary)]" : "flex-[1_1_260px] opacity-92",
        ORDER_CLASS[layout.order],
      )}
    >
      <div className="flex items-center gap-2.5 border-b border-border px-4 py-3.5">
        <h2 className={cn("shrink-0 font-black", layout.focus ? "text-xl" : "text-base text-muted-foreground")}>
          {session}
        </h2>
        <Badge variant={PANEL_STATUS_TONE[layout.status]} size="tag">
          {t(`panelStatus.${layout.status}`)}
        </Badge>
        <span className="ml-auto text-right text-xs text-muted-foreground">
          {layout.focus ? `${count} · ${t("asOf", { time: asOf })}` : count}
        </span>
      </div>
      {layout.focus ? <MoversTable rows={board.rows} /> : <CompactBoard rows={board.rows} />}
      <Link
        href={{ pathname: "/movers", query: { session: layout.session } }}
        className="mt-auto block border-t border-border px-4 py-3 text-[13px] font-medium text-primary-text"
      >
        {layout.focus ? t("viewFull", { session }) : t("expand")}
      </Link>
    </div>
  );
}

/** A side session's board: symbol, price, relative volume and change only. */
function CompactBoard({ rows }: { rows: MoverRow[] }) {
  const t = useTranslations("Movers");
  return (
    <div className="flex flex-auto flex-col">
      <div aria-hidden="true" className="flex gap-2.5 px-4 py-2.5 text-xs text-muted-foreground">
        <span className="w-[18px]">{t("columns.rank")}</span>
        <span className="flex-1">{t("columns.symbol")}</span>
        <span>{t("columns.change")}</span>
      </div>
      <ol className="flex flex-auto flex-col">
        {rows.map((row, i) => (
          <li key={row.symbol} className="flex flex-auto">
            <Link
              href={`/stock/${row.symbol}`}
              className="flex flex-auto items-center gap-2.5 border-t border-border px-4 py-2.5 text-foreground hover:bg-row-hover"
            >
              <span className="w-[18px] text-xs text-muted-foreground">{i + 1}</span>
              <span className="flex min-w-0 flex-1 flex-col gap-px">
                <span className="font-bold">{row.symbol}</span>
                <span className="text-xs text-muted-foreground">
                  {t("compactMeta", { price: formatPrice(row.price), relVolume: row.relVolume.toFixed(1) })}
                </span>
              </span>
              <span className={cn("font-semibold", row.changePct >= 0 ? "text-up" : "text-down")}>
                {formatSignedPercent(row.changePct)}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
