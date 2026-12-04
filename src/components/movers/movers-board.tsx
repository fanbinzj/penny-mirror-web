"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, type ReactNode } from "react";
import { PANEL_STATUS_TONE } from "@/components/market/tones";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { replaceSearch, useLocationSearch } from "@/hooks/use-location-search";
import { useClientMinute, useDevPhaseOverride } from "@/hooks/use-market-clock";
import { fetchMoversDay } from "@/lib/api/client";
import type { MoverDetail, MoversDay } from "@/lib/api/types";
import { downloadCsv } from "@/lib/csv";
import { formatMonthDay } from "@/lib/format";
import { addDays } from "@/lib/market/calendar";
import { layoutPanels, type PanelStatus } from "@/lib/market/movers-layout";
import { formatEtClock, formatLocalClock, marketPhase, TRADING_SESSIONS, type TradingSession } from "@/lib/market/session";
import { moversCsv } from "@/lib/movers-csv";
import {
  FLOAT_FILTERS,
  filterMovers,
  PAGE_SIZE,
  parseMoversQuery,
  PRICE_FILTERS,
  RVOL_FILTERS,
  serializeMoversQuery,
  STAGE_FILTERS,
  updateMoversQuery,
  type MoversQuery,
} from "@/lib/movers-query";
import { cn } from "@/lib/utils";
import { MoversFullTable } from "./movers-full-table";
import { MoversLegend } from "./movers-legend";

const REFRESH_MS = 60_000;

/**
 * The full 异动榜: one tab per session, filters, every row of the board a page at a time, CSV export,
 * and earlier trading days. The view lives in the URL; today's boards refresh while the market is open.
 */
export function MoversBoard({ initialDay, renderedAt }: { initialDay: MoversDay; renderedAt: number }) {
  const t = useTranslations("MoversPage");
  const tm = useTranslations("Movers");
  const locale = useLocale();
  const clientNow = useClientMinute();
  const now = clientNow ?? new Date(renderedAt);
  const phase = useDevPhaseOverride() ?? marketPhase(now);

  const search = useLocationSearch();
  const query = useMemo(() => parseMoversQuery(new URLSearchParams(search ?? "")), [search]);
  const change = (update: Partial<MoversQuery>) => replaceSearch(serializeMoversQuery(updateMoversQuery(query, update)));

  const latestDate = initialDay.tradeDate;
  const pastDate = query.date && query.date !== latestDate ? query.date : null;
  const { data: day, isPending, isError } = useQuery({
    queryKey: ["movers-day", locale, pastDate ?? "latest"],
    queryFn: () => fetchMoversDay(locale, pastDate),
    initialData: pastDate ? undefined : initialDay,
    initialDataUpdatedAt: pastDate ? undefined : renderedAt,
    // An earlier day's boards are final.
    staleTime: pastDate ? Infinity : REFRESH_MS,
    // Only in the browser: a disabled query also skips the staleness check while prerendering.
    enabled: clientNow !== null,
    refetchInterval: !pastDate && phase !== "closed" ? REFRESH_MS : false,
  });

  const statuses: Record<TradingSession, PanelStatus> = pastDate
    ? { pre: "done", regular: "done", post: "done" }
    : Object.fromEntries(layoutPanels(phase).map((panel) => [panel.session, panel.status])) as Record<TradingSession, PanelStatus>;
  const session = query.session ?? (pastDate ? "regular" : phase === "closed" ? "post" : phase);
  const board = day?.boards[session];
  const rows = useMemo(() => (board ? filterMovers(board.rows, query) : []), [board, query]);

  const et = formatEtClock(now);
  const local = clientNow ? formatLocalClock(clientNow) : null;
  const status = phase === "closed" ? tm("statusClosed") : tm("statusLive", { session: tm(`sessions.${phase}`) });

  function exportCsv() {
    if (!board || !day) return;
    const sorted = [...rows].sort((a, b) => compare(a, b, query.sort.id) * (query.sort.desc ? -1 : 1));
    downloadCsv(`yaojing-movers-${board.tradeDate}-${session}.csv`, moversCsv(sorted, {
      column: (key) => t(`columns.${key}`),
      csv: (key) => t(`csv.${key}`),
      stage: (stage) => tm(`stages.${stage}`),
      mark: (mark) => tm(`marks.${mark}`),
      ignitionKind: (kind) => tm(`ignitionKinds.${kind}`),
    }));
  }

  return (
    <section aria-labelledby="movers-page-heading" className="flex flex-col">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
        <div className="flex flex-col gap-1">
          <h1 id="movers-page-heading" className="text-[28px] font-black">
            {tm("title")}
          </h1>
          <span className="text-[13px] text-muted-foreground">
            {pastDate
              ? t("pastDay", { date: pastDate })
              : local && local !== et
                ? t("statusLineWithLocal", { et, local, status })
                : t("statusLine", { et, status })}
          </span>
        </div>
        <div className="ml-auto flex flex-wrap items-end gap-2.5">
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            {t("tradeDate")}
            <input
              type="date"
              value={query.date ?? latestDate}
              min={addDays(latestDate, -365)}
              max={latestDate}
              onChange={(event) => {
                const value = event.target.value;
                if (value) change({ date: value === latestDate ? null : value });
              }}
              className="h-10 rounded-md border border-border bg-background px-2.5 text-sm text-foreground [color-scheme:inherit]"
            />
          </label>
          <Button type="button" variant="outline" size="pill" onClick={exportCsv} disabled={!board || rows.length === 0}>
            {t("exportCsv")}
          </Button>
        </div>
      </div>

      <div role="tablist" aria-label={t("sessionsLabel")} className="mt-5 flex overflow-x-auto border-b border-border">
        {TRADING_SESSIONS.map((s) => {
          const selected = s === session;
          return (
            <button
              key={s}
              type="button"
              role="tab"
              id={`movers-tab-${s}`}
              aria-selected={selected}
              aria-controls="movers-panel"
              onClick={() => change({ session: s })}
              className={cn(
                "-mb-px flex h-12 shrink-0 items-center gap-2 border-b-2 px-[18px] text-base",
                selected ? "border-primary font-bold text-foreground" : "border-transparent font-medium text-muted-foreground",
              )}
            >
              <span>{tm(`sessions.${s}`)}</span>
              <Badge variant={PANEL_STATUS_TONE[statuses[s]]} size="tag" className="font-medium">
                {t(`tabStatus.${statuses[s]}`)}
              </Badge>
              {day ? (
                <span className="text-xs font-normal text-muted-foreground">{t("tabCount", { count: day.boards[s].total })}</span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div id="movers-panel" role="tabpanel" aria-labelledby={`movers-tab-${session}`}>
        <div className="flex flex-wrap items-end gap-x-5 gap-y-3 py-4">
          <FilterSelect
            label={t("filters.price")}
            value={query.price}
            options={PRICE_FILTERS.map((value) => [value, t(`filters.priceOptions.${value}`)])}
            onChange={(price) => change({ price })}
          />
          <FilterSelect
            label={t("filters.float")}
            value={query.float}
            options={FLOAT_FILTERS.map((value) => [value, t(`filters.floatOptions.${value}`)])}
            onChange={(float) => change({ float })}
          />
          <FilterSelect
            label={t("filters.rvol")}
            value={query.rvol}
            options={RVOL_FILTERS.map((value) => [value, t(`filters.rvolOptions.${value}`)])}
            onChange={(rvol) => change({ rvol })}
          />
          <div role="group" aria-label={t("filters.stage")} className="flex flex-col gap-1">
            <span aria-hidden="true" className="text-xs text-muted-foreground">
              {t("filters.stage")}
            </span>
            <div className="flex flex-wrap gap-1.5">
              <StageChip pressed={query.stage === null} onPress={() => change({ stage: null })}>
                {t("filters.all")}
              </StageChip>
              {STAGE_FILTERS.map((stage) => (
                <StageChip key={stage} pressed={query.stage === stage} onPress={() => change({ stage })}>
                  {tm(`stages.${stage}`)}
                </StageChip>
              ))}
            </div>
          </div>
          <span className="ml-auto text-[13px] text-muted-foreground" aria-live="polite">
            {board ? t("shown", { count: rows.length }) : null}
          </span>
        </div>

        {board && statuses[session] === "upcoming" ? (
          <p className="mb-3 text-[13px] text-warn">
            {t("upcomingNote", { session: tm(`sessions.${session}`), date: formatMonthDay(board.tradeDate) })}
          </p>
        ) : null}

        <BoardBody
          board={board}
          rows={rows}
          loading={isPending}
          failed={isError}
          closed={day === null}
          closedDate={pastDate}
          query={query}
          onSortChange={(sort) => change({ sort })}
          onPageChange={(page) => replaceSearch(serializeMoversQuery({ ...query, page }))}
        />
      </div>

      <MoversLegend />
    </section>
  );
}

function BoardBody({
  board,
  rows,
  loading,
  failed,
  closed,
  closedDate,
  query,
  onSortChange,
  onPageChange,
}: {
  board: MoversDay["boards"][TradingSession] | undefined;
  rows: MoverDetail[];
  loading: boolean;
  failed: boolean;
  closed: boolean;
  closedDate: string | null;
  query: MoversQuery;
  onSortChange: (sort: MoversQuery["sort"]) => void;
  onPageChange: (page: number) => void;
}) {
  const t = useTranslations("MoversPage");
  if (failed) return <Notice>{t("loadFailed")}</Notice>;
  if (closed) return <Notice>{t("closedDay", { date: closedDate ?? "" })}</Notice>;
  if (loading || !board) return <Notice>{t("loading")}</Notice>;

  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const page = Math.min(query.page, pages);
  const from = rows.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, rows.length);

  return (
    <>
      <div className="border-t border-border">
        <MoversFullTable rows={rows} sort={query.sort} page={page} onSortChange={onSortChange} onPageChange={onPageChange} />
      </div>
      {rows.length === 0 ? <Notice>{t("empty")}</Notice> : null}
      <nav
        aria-label={t("pagination")}
        className="flex flex-wrap items-center gap-3 border-t border-border py-4 text-[13px] text-muted-foreground"
      >
        <span>{t("range", { from, to, total: rows.length })}</span>
        <div className="ml-auto flex gap-2">
          <Button type="button" variant="outline" size="pill-sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
            {t("previous")}
          </Button>
          <Button type="button" variant="outline" size="pill-sm" disabled={page >= pages} onClick={() => onPageChange(page + 1)}>
            {t("next")}
          </Button>
        </div>
      </nav>
    </>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return <p className="border-t border-border py-10 text-center text-muted-foreground">{children}</p>;
}

function FilterSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T | null;
  options: [T, string][];
  onChange: (value: T | null) => void;
}) {
  const t = useTranslations("MoversPage.filters");
  return (
    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
      {label}
      <NativeSelect
        value={value ?? ""}
        onChange={(event) => onChange((event.target.value || null) as T | null)}
        className="min-w-[120px]"
        selectClassName="h-9 rounded-md bg-background text-sm text-foreground dark:bg-background"
      >
        <NativeSelectOption value="">{t("all")}</NativeSelectOption>
        {options.map(([option, text]) => (
          <NativeSelectOption key={option} value={option}>
            {text}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </label>
  );
}

function StageChip({ pressed, onPress, children }: { pressed: boolean; onPress: () => void; children: ReactNode }) {
  return (
    <Button
      type="button"
      variant={pressed ? "inverted" : "outline"}
      size="pill-sm"
      aria-pressed={pressed}
      onClick={onPress}
      className={cn("px-3.5", !pressed && "font-normal")}
    >
      {children}
    </Button>
  );
}

/** The table's ordering, for the CSV: ascending comparison on a sortable column. */
function compare(a: MoverDetail, b: MoverDetail, id: MoversQuery["sort"]["id"]): number {
  const x = a[id];
  const y = b[id];
  return x < y ? -1 : x > y ? 1 : 0;
}
