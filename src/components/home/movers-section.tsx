"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { IgnitionBadge, MarkBadge } from "@/components/market/mover-badges";
import { directionText, PANEL_STATUS_TONE } from "@/components/market/tones";
import { Badge } from "@/components/ui/badge";
import { useClientMinute, useDevPhaseOverride } from "@/hooks/use-market-clock";
import { Link } from "@/i18n/navigation";
import { fetchMoversSnapshot } from "@/lib/api/client";
import type { MoverBoard, MoverRow, MoversSnapshot } from "@/lib/api/types";
import { formatMonthDay, formatOptional, formatSignedPercent } from "@/lib/format";
import { boardsPhase, formatAsOf } from "@/lib/market/boards-clock";
import { layoutPanels, type PanelLayout } from "@/lib/market/movers-layout";
import { formatEtClock, formatEtTime, formatLocalClock, marketPhase } from "@/lib/market/session";
import { cn } from "@/lib/utils";
import { MoversTable } from "./movers-table";

const REFRESH_MS = 60_000;

/** The emphasised board shows its top three as cards and the rest in the table. */
const TOP_CARDS = 3;

/**
 * Wide screens keep the draft's chronological row (earlier | running | later). When the panels
 * wrap (the row needs about 1340px), the emphasised board comes first so readers see it without scrolling.
 */
const ORDER_CLASS: Record<PanelLayout["order"], string> = {
  [-1]: "min-[1340px]:-order-1",
  0: "-order-1 min-[1340px]:order-0",
  1: "min-[1340px]:order-1",
};

/**
 * 异动榜: the pre-market, regular and after-hours boards side by side, with the running session
 * emphasised. Follows the US Eastern clock live and polls fresh boards while the market is open.
 * Boards from an earlier day (all the API has until it serves live boards) show as that day's final boards.
 */
export function MoversSection({ snapshot, renderedAt }: { snapshot: MoversSnapshot; renderedAt: number }) {
  const t = useTranslations("Movers");
  const locale = useLocale();
  const clientNow = useClientMinute();
  const now = clientNow ?? new Date(renderedAt);
  const override = useDevPhaseOverride();
  // Fresh boards are fetched while the market is open, even while they show an earlier day: the next one may arrive.
  const marketOpen = (override ?? marketPhase(now)) !== "closed";

  const { data } = useQuery({
    queryKey: ["movers", locale],
    queryFn: () => fetchMoversSnapshot(locale),
    initialData: snapshot,
    initialDataUpdatedAt: renderedAt,
    staleTime: REFRESH_MS,
    // Poll only in the browser. While prerendering, a disabled query also skips the staleness check
    // (which reads the current time), so the server render uses the snapshot as is.
    enabled: clientNow !== null,
    refetchInterval: marketOpen ? REFRESH_MS : false,
  });

  const { phase, stale } = boardsPhase(data, now, override);
  const et = formatEtClock(now);
  // The reader's own time is only known in the browser; skip it when it equals New York's.
  const local = clientNow ? formatLocalClock(clientNow) : null;
  const asOf = formatAsOf(data.asOf, now);
  const status = stale
    ? t("statusFinal", { date: formatMonthDay(data.tradeDate) })
    : phase === "closed"
      ? t("statusClosed")
      : t("statusLive", { session: t(`sessions.${phase}`) });

  return (
    <section id="movers" aria-labelledby="movers-heading">
      <div className="mb-4 flex flex-wrap items-end gap-x-6 gap-y-3">
        <div className="flex flex-col gap-1">
          <h1 id="movers-heading" className="text-[28px] font-black">
            {t("title")}
          </h1>
          <span className="text-[13px] text-muted-foreground">{t("hours", { source: data.source })}</span>
        </div>
        <p className="ml-auto flex items-center gap-2 text-[13px] text-muted-foreground">
          <span
            aria-hidden="true"
            className={cn("size-2 rounded-full", phase === "closed" ? "bg-muted-foreground" : "bg-up")}
          />
          <span className="font-semibold text-foreground">{status}</span>
          <span>{local && local !== et ? t("clockWithLocal", { et, local, source: data.source }) : t("clock", { et, source: data.source })}</span>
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
        layout.focus ? "flex-[3_1_700px] shadow-[inset_0_3px_0_var(--primary)]" : "flex-[1_1_280px] opacity-92",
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
      {board.rows.length === 0 ? (
        // A day can lack a session's movers (some of the API's first days do).
        <p className="px-4 py-6 text-[13px] text-muted-foreground">{t("emptyBoard")}</p>
      ) : layout.focus ? (
        <>
          <TopMovers rows={board.rows.slice(0, TOP_CARDS)} />
          <MoversTable rows={board.rows.slice(TOP_CARDS)} />
        </>
      ) : (
        <CompactBoard rows={board.rows} />
      )}
      <Link
        href={{ pathname: "/movers", query: { session: layout.session } }}
        className="mt-auto block border-t border-border px-4 py-3 text-[13px] font-medium text-primary-text"
      >
        {layout.focus ? t("viewFull", { session }) : t("expand")}
      </Link>
    </div>
  );
}

/** The emphasised board's top three, as cards with their headline. */
function TopMovers({ rows }: { rows: MoverRow[] }) {
  const t = useTranslations("Movers");
  return (
    <ol className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-2.5 px-4 pt-3.5 pb-1.5">
      {rows.map((row) => (
        <li key={row.symbol} className="min-w-0">
          <Link
            href={`/stock/${row.symbol}`}
            className="flex h-full min-w-0 flex-col gap-1.5 rounded-xl bg-background px-3.5 py-3 text-foreground hover:no-underline"
          >
            <span className="flex items-baseline gap-2.5">
              <span className="text-[22px] font-black text-warn">{row.rank}</span>
              <span className="text-xl font-bold">{row.symbol}</span>
              <span className={cn("text-xl font-bold", directionText(row.changePct))}>
                {formatOptional(row.changePct, formatSignedPercent)}
              </span>
            </span>
            <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              <IgnitionBadge ignition={row.ignition} />
              <span>{t("highFound", { high: formatOptional(row.highPct, formatSignedPercent), found: formatEtTime(row.foundAt, true) })}</span>
              <MarkBadge mark={row.mark} />
            </span>
            {row.news ? <span className="line-clamp-2 text-[13px] leading-[1.5]">{row.news}</span> : null}
          </Link>
        </li>
      ))}
    </ol>
  );
}

/** A side session's board: symbol, ignition, marks and headline, with the change. */
function CompactBoard({ rows }: { rows: MoverRow[] }) {
  const t = useTranslations("Movers");
  return (
    <div className="flex flex-auto flex-col">
      <div aria-hidden="true" className="flex gap-2.5 px-4 py-2.5 text-xs text-muted-foreground">
        <span className="w-[18px]">{t("columns.rank")}</span>
        <span className="flex-1">{t("columns.symbolNews")}</span>
        <span>{t("columns.changeShort")}</span>
      </div>
      <ol className="flex flex-auto flex-col">
        {rows.map((row) => (
          <li key={row.symbol} className="flex flex-auto">
            <Link
              href={`/stock/${row.symbol}`}
              // min-w-0 lets the row shrink to the panel, so a long headline is cut short instead of pushing the change out.
              className="flex min-w-0 flex-auto items-center gap-2.5 border-t border-border px-4 py-[9px] text-foreground hover:bg-row-hover"
            >
              <span className="w-[18px] text-xs text-muted-foreground">{row.rank}</span>
              <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-bold">{row.symbol}</span>
                  <IgnitionBadge ignition={row.ignition} />
                  <MarkBadge mark={row.mark} />
                </span>
                {row.news ? (
                  <span title={row.news} className="truncate text-xs text-muted-foreground">
                    {row.news}
                  </span>
                ) : null}
              </span>
              <span className={cn("font-bold", directionText(row.changePct))}>{formatOptional(row.changePct, formatSignedPercent)}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
