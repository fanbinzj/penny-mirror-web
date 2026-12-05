"use client";

import {
  createColumnHelper,
  createPaginatedRowModel,
  createSortedRowModel,
  functionalUpdate,
  metaHelper,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_basic,
  tableFeatures,
  useTable,
  type PaginationState,
  type SortingState,
  type Updater,
} from "@tanstack/react-table";
import { useLocale, useTranslations } from "next-intl";
import { ChangeChip } from "@/components/market/change-chip";
import { IgnitionBadge, MarkBadge, NewsScore, StageBadge } from "@/components/market/mover-badges";
import { Sparkline } from "@/components/market/sparkline";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import type { MoverRow } from "@/lib/api/types";
import { formatCompactNumber, formatCompactUsd, formatOptional, formatPrice, formatSignedPercent, NO_VALUE } from "@/lib/format";
import { formatEtTime } from "@/lib/market/session";
import { DEFAULT_SORT, PAGE_SIZE, SORTABLE_COLUMNS, type MoversSort, type SortableColumn } from "@/lib/movers-query";
import { cn } from "@/lib/utils";

type ColumnKey =
  | "rank" | "symbol" | "price" | "change" | "high" | "rvol" | "volume" | "turnover"
  | "float" | "ignition" | "score" | "found" | "stage" | "trend";

/** Classes shared by a column's header and body cells, and the header's label key. */
type ColumnMeta = { className?: string; title: ColumnKey };

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { basic: sortFn_basic },
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
  columnMeta: metaHelper<ColumnMeta>(),
});
const column = createColumnHelper<typeof features, MoverRow>();

/**
 * Numbers sort largest first on the first click; rank and time read better smallest first. A number
 * the data does not have (the accessor gives undefined) sorts last either way.
 */
const sortable = (descFirst = true) => ({ enableSorting: true, sortFn: "basic" as const, sortDescFirst: descFirst, sortUndefined: "last" as const });
const fixed = { enableSorting: false };

/** A column's value for sorting: missing numbers become undefined, which sorts last. */
const value = (pick: (row: MoverRow) => number | null) => (row: MoverRow) => pick(row) ?? undefined;

function SymbolCell({ row }: { row: MoverRow }) {
  return (
    <Link href={`/stock/${row.symbol}`} className="flex min-w-0 flex-col gap-[3px] text-foreground">
      <span className="flex min-w-0 items-baseline gap-2">
        <span className="text-[15px] font-bold">{row.symbol}</span>
        <span className="truncate text-xs text-muted-foreground">{row.name}</span>
      </span>
      {row.news ? (
        <span title={row.news} className="truncate text-xs text-muted-foreground">
          {row.news}
        </span>
      ) : null}
    </Link>
  );
}

function Shares({ value }: { value: number | null }) {
  const locale = useLocale();
  return formatOptional(value, (shares) => formatCompactNumber(shares, locale));
}

function Dollars({ value }: { value: number | null }) {
  const locale = useLocale();
  return formatOptional(value, (dollars) => formatCompactUsd(dollars, locale));
}

/** The session's sparkline; "—" until the minute bars it is drawn from arrive. */
function Trend({ row }: { row: MoverRow }) {
  const t = useTranslations("MoversPage");
  if (row.trend.length < 2) return <span className="text-muted-foreground">{NO_VALUE}</span>;
  return <Sparkline values={row.trend} rising={(row.changePct ?? 0) >= 0} label={t("trendLabel", { symbol: row.symbol })} />;
}

const columns = column.columns([
  column.accessor("rank", {
    ...sortable(false),
    cell: ({ row }) => row.original.rank,
    meta: { title: "rank", className: "w-9 pr-2 pl-0 text-muted-foreground" },
  }),
  column.accessor("symbol", {
    ...fixed,
    cell: ({ row }) => <SymbolCell row={row.original} />,
    // Takes whatever width is left, so a long headline is cut short instead of widening the table.
    meta: { title: "symbol", className: "w-full max-w-0 min-w-[200px]" },
  }),
  column.accessor(value((row) => row.price), {
    id: "price",
    ...sortable(),
    cell: ({ row }) => formatOptional(row.original.price, formatPrice),
    meta: { title: "price", className: "text-right font-medium" },
  }),
  column.accessor(value((row) => row.changePct), {
    id: "changePct",
    ...sortable(),
    cell: ({ row }) => <ChangeChip value={row.original.changePct} />,
    meta: { title: "change", className: "text-right" },
  }),
  column.accessor(value((row) => row.highPct), {
    id: "highPct",
    ...sortable(),
    cell: ({ row }) => formatOptional(row.original.highPct, formatSignedPercent),
    meta: { title: "high", className: "text-right text-muted-foreground" },
  }),
  column.accessor(value((row) => row.relativeVolume), {
    id: "relativeVolume",
    ...sortable(),
    cell: ({ row }) => formatOptional(row.original.relativeVolume, (rvol) => rvol.toFixed(1)),
    meta: { title: "rvol", className: "text-right" },
  }),
  column.accessor(value((row) => row.volume), {
    id: "volume",
    ...sortable(),
    cell: ({ row }) => <Shares value={row.original.volume} />,
    meta: { title: "volume", className: "text-right" },
  }),
  column.accessor(value((row) => row.turnover), {
    id: "turnover",
    ...sortable(),
    cell: ({ row }) => <Dollars value={row.original.turnover} />,
    meta: { title: "turnover", className: "text-right" },
  }),
  column.accessor(value((row) => row.float), {
    id: "float",
    ...sortable(false),
    cell: ({ row }) => <Shares value={row.original.float} />,
    meta: { title: "float", className: "text-right text-muted-foreground" },
  }),
  column.accessor("ignition", {
    ...fixed,
    cell: ({ row }) => <IgnitionBadge ignition={row.original.ignition} />,
    meta: { title: "ignition", className: "pl-5" },
  }),
  column.accessor(value((row) => row.newsScore), {
    id: "newsScore",
    ...sortable(),
    cell: ({ row }) => <NewsScore score={row.original.newsScore} />,
    meta: { title: "score", className: "text-right" },
  }),
  column.accessor((row) => Date.parse(row.foundAt), {
    id: "foundAt",
    ...sortable(false),
    cell: ({ row }) => formatEtTime(row.original.foundAt, true),
    meta: { title: "found", className: "text-muted-foreground" },
  }),
  column.display({
    id: "stage",
    ...fixed,
    cell: ({ row }) =>
      row.original.stage || row.original.mark ? (
        <span className="inline-flex items-center gap-1">
          <StageBadge stage={row.original.stage} />
          <MarkBadge mark={row.original.mark} />
        </span>
      ) : (
        <span className="text-muted-foreground">{NO_VALUE}</span>
      ),
    meta: { title: "stage" },
  }),
  column.display({
    id: "trend",
    ...fixed,
    cell: ({ row }) => <Trend row={row.original} />,
    meta: { title: "trend", className: "pr-0" },
  }),
]);

const rowId = (row: MoverRow) => row.symbol;

const isSortable = (id: string): id is SortableColumn => (SORTABLE_COLUMNS as readonly string[]).includes(id);

/**
 * Every stock on a board, sortable by its numbers, a page at a time. Sorting and the page are
 * owned by the caller (they live in the URL).
 */
export function MoversFullTable({
  rows,
  sort,
  page,
  onSortChange,
  onPageChange,
}: {
  rows: MoverRow[];
  sort: MoversSort;
  page: number;
  onSortChange: (sort: MoversSort) => void;
  onPageChange: (page: number) => void;
}) {
  const t = useTranslations("MoversPage");
  const sorting: SortingState = [sort];
  const pagination: PaginationState = { pageIndex: page - 1, pageSize: PAGE_SIZE };

  const table = useTable({
    features,
    columns,
    data: rows,
    getRowId: rowId,
    state: { sorting, pagination },
    onSortingChange: (updater: Updater<SortingState>) => {
      const [next] = functionalUpdate(updater, sorting);
      onSortChange(next && isSortable(next.id) ? { id: next.id, desc: next.desc } : DEFAULT_SORT);
    },
    onPaginationChange: (updater: Updater<PaginationState>) => onPageChange(functionalUpdate(updater, pagination).pageIndex + 1),
    enableSortingRemoval: false,
    enableMultiSort: false,
    autoResetPageIndex: false,
  });

  return (
    <Table className="min-w-[1180px]">
      <TableHeader>
        {table.getHeaderGroups().map((group) => (
          <TableRow key={group.id} className="border-border hover:bg-transparent">
            {group.headers.map((header) => {
              const meta = header.column.columnDef.meta;
              const sorted = header.column.getIsSorted();
              const title = meta ? t(`columns.${meta.title}`) : null;
              return (
                <TableHead
                  key={header.id}
                  aria-sort={sorted === "desc" ? "descending" : sorted === "asc" ? "ascending" : undefined}
                  className={cn(
                    "h-auto px-2 py-2.5 text-xs font-medium text-muted-foreground",
                    meta?.className,
                    "font-medium",
                    sorted && "text-foreground",
                  )}
                >
                  {header.column.getCanSort() ? (
                    <button
                      type="button"
                      onClick={header.column.getToggleSortingHandler()}
                      aria-label={t("sortBy", { column: title ?? "" })}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      {title}
                      <span aria-hidden="true" className={cn("w-2.5 text-left", !sorted && "opacity-0")}>
                        {sorted === "asc" ? "↑" : "↓"}
                      </span>
                    </button>
                  ) : (
                    title
                  )}
                </TableHead>
              );
            })}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.map((row) => (
          <TableRow key={row.id} className="border-border hover:bg-row-hover">
            {row.getAllCells().map((cell) => (
              <TableCell key={cell.id} className={cn("px-2 py-[11px]", cell.column.columnDef.meta?.className)}>
                <table.FlexRender cell={cell} />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
