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
import type { MoverRow, MoversDay } from "@/lib/api/types";
import { downloadCsv } from "@/lib/csv";
import { formatMonthDay } from "@/lib/format";
import { boardsPhase } from "@/lib/market/boards-clock";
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

/** Which board to open when the usual one has no movers. */
const FALLBACK_SESSIONS: readonly TradingSession[] = ["regular", "pre", "post"];

/**
 * The full 异动榜: one tab per session, filters, every row of the board a page at a time, CSV export,
 * and earlier trading days (`dates`, newest first, are the days that have boards). The view lives in
 * the URL; today's boards refresh while the market is open.
 */
export function MoversBoard({ initialDay, dates, renderedAt }: { initialDay: MoversDay; dates: string[]; renderedAt: number }) {
  const t = useTranslations("MoversPage");
  const tm = useTranslations("Movers");
  const locale = useLocale();
  const clientNow = useClientMinute();
  const now = clientNow ?? new Date(renderedAt);
  const override = useDevPhaseOverride();
  // The latest boards are fetched afresh while the market is open, even while they are an earlier day's.
  const marketOpen = (override ?? marketPhase(now)) !== "closed";

  const search = useLocationSearch();
  const query = useMemo(() => parseMoversQuery(new URLSearchParams(search ?? "")), [search]);
  const change = (update: Partial<MoversQuery>) => replaceSearch(serializeMoversQuery(updateMoversQuery(query, update)));

  const pastDate = query.date && query.date !== initialDay.tradeDate ? query.date : null;
  const { data: day, isPending, isError } = useQuery({
    queryKey: ["movers-day", locale, pastDate ?? "latest"],
    queryFn: () => fetchMoversDay(locale, pastDate),
    initialData: pastDate ? undefined : initialDay,
    initialDataUpdatedAt: pastDate ? undefined : renderedAt,
    // An earlier day's boards are final.
    staleTime: pastDate ? Infinity : REFRESH_MS,
    // Only in the browser: a disabled query also skips the staleness check while prerendering.
    enabled: clientNow !== null,
    refetchInterval: !pastDate && marketOpen ? REFRESH_MS : false,
  });
  // The latest day: the server's, or a newer one the refresh found.
  const latestDay = !pastDate && day ? day : initialDay;
  const latestDate = latestDay.tradeDate;
  // Today's boards follow the clock; an earlier day's from the API (all it has for now) are final.
  const { phase, stale } = boardsPhase(latestDay, now, override);

  const statuses: Record<TradingSession, PanelStatus> = pastDate
    ? { pre: "done", regular: "done", post: "done" }
    : Object.fromEntries(layoutPanels(phase).map((panel) => [panel.session, panel.status])) as Record<TradingSession, PanelStatus>;
  const preferred: TradingSession = pastDate ? "regular" : phase === "closed" ? "post" : phase;
  // A day can lack a session's movers (some of the API's first days do): open on a board that has some, the regular one first.
  const session =
    query.session ??
    (day && day.boards[preferred].rows.length === 0 ? (FALLBACK_SESSIONS.find((s) => day.boards[s].rows.length > 0) ?? preferred) : preferred);
  const board = day?.boards[session];
  const rows = useMemo(() => (board ? filterMovers(board.rows, query) : []), [board, query]);

  const et = formatEtClock(now);
  const local = clientNow ? formatLocalClock(clientNow) : null;
  const status = stale
    ? tm("statusFinal", { date: formatMonthDay(latestDate) })
    : phase === "closed"
      ? tm("statusClosed")
      : tm("statusLive", { session: tm(`sessions.${phase}`) });
  const source = day?.source ?? initialDay.source;
  // An old link may carry a day the list no longer has; keep it selectable so the picker shows what is on screen.
  const dateOptions = query.date && !dates.includes(query.date) ? [query.date, ...dates] : dates;

  function exportCsv() {
    if (!board || !day) return;
    const sorted = [...rows].sort((a, b) => compare(a, b, query.sort.id, query.sort.desc));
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
              ? t("pastDay", { date: pastDate, source })
              : local && local !== et
                ? t("statusLineWithLocal", { et, local, status, source })
                : t("statusLine", { et, status, source })}
          </span>
        </div>
        <div className="ml-auto flex flex-wrap items-end gap-2.5">
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            {t("tradeDate")}
            <NativeSelect
              value={query.date ?? latestDate}
              onChange={(event) => change({ date: event.target.value === latestDate ? null : event.target.value })}
              className="min-w-[150px]"
              selectClassName="h-10 rounded-md bg-background text-sm text-foreground dark:bg-background"
            >
              {(dateOptions.includes(latestDate) ? dateOptions : [latestDate, ...dateOptions]).map((date) => (
                <NativeSelectOption key={date} value={date}>
                  {date}
                </NativeSelectOption>
              ))}
            </NativeSelect>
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
  rows: MoverRow[];
  loading: boolean;
  failed: boolean;
  closed: boolean;
  closedDate: string | null;
  query: MoversQuery;
  onSortChange: (sort: MoversQuery["sort"]) => void;
  onPageChange: (page: number) => void;
}) {
  const t = useTranslations("MoversPage");
  const tm = useTranslations("Movers");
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
      {rows.length === 0 ? <Notice>{board.rows.length === 0 ? tm("emptyBoard") : t("empty")}</Notice> : null}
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

/** The table's ordering, for the CSV: ascending comparison on a sortable column, with missing numbers last either way. */
function compare(a: MoverRow, b: MoverRow, id: MoversQuery["sort"]["id"], desc: boolean): number {
  const x = a[id];
  const y = b[id];
  if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
  const order = x < y ? -1 : x > y ? 1 : 0;
  return desc ? -order : order;
}
