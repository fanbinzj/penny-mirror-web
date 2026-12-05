"use client";

import { createColumnHelper, metaHelper, tableFeatures, useTable } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { ChangeChip } from "@/components/market/change-chip";
import { IgnitionBadge, MarkBadge, NewsScore, StageBadge } from "@/components/market/mover-badges";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import type { MoverRow } from "@/lib/api/types";
import { formatOptional, formatPrice, formatSignedPercent, NO_VALUE } from "@/lib/format";
import { formatEtTime } from "@/lib/market/session";
import { cn } from "@/lib/utils";

/** Classes shared by a column's header and body cells (alignment, width, edge padding). */
type ColumnMeta = { className?: string };

const features = tableFeatures({ columnMeta: metaHelper<ColumnMeta>() });
const column = createColumnHelper<typeof features, MoverRow>();

type ColumnKey = "rank" | "symbolNews" | "change" | "high" | "ignition" | "score" | "found" | "stageMark";

function ColumnTitle({ name }: { name: ColumnKey }) {
  const t = useTranslations("Movers.columns");
  return t(name);
}

function SymbolNewsCell({ row }: { row: MoverRow }) {
  return (
    <Link href={`/stock/${row.symbol}`} className="flex min-w-0 flex-col gap-[3px] text-foreground">
      <span className="flex items-baseline gap-2">
        <span className="text-[15px] font-bold">{row.symbol}</span>
        <span className="text-xs text-muted-foreground">{formatOptional(row.price, formatPrice)}</span>
      </span>
      {row.news ? (
        <span title={row.news} className="truncate text-xs text-muted-foreground">
          {row.news}
        </span>
      ) : null}
    </Link>
  );
}

const columns = column.columns([
  column.accessor("rank", {
    header: () => <ColumnTitle name="rank" />,
    cell: ({ row }) => row.original.rank,
    meta: { className: "w-11 pr-1.5 pl-4 align-top text-muted-foreground" },
  }),
  column.accessor("symbol", {
    header: () => <ColumnTitle name="symbolNews" />,
    cell: ({ row }) => <SymbolNewsCell row={row.original} />,
    // Takes whatever width is left, so a long headline is cut short instead of widening the table.
    meta: { className: "w-full max-w-0" },
  }),
  column.accessor("changePct", {
    header: () => <ColumnTitle name="change" />,
    cell: ({ row }) => <ChangeChip value={row.original.changePct} />,
    meta: { className: "text-right" },
  }),
  column.accessor("highPct", {
    header: () => <ColumnTitle name="high" />,
    cell: ({ row }) => formatOptional(row.original.highPct, formatSignedPercent),
    meta: { className: "text-right text-muted-foreground" },
  }),
  column.accessor("ignition", {
    header: () => <ColumnTitle name="ignition" />,
    cell: ({ row }) => <IgnitionBadge ignition={row.original.ignition} />,
    meta: { className: "pl-3.5" },
  }),
  column.accessor("newsScore", {
    header: () => <ColumnTitle name="score" />,
    cell: ({ row }) => <NewsScore score={row.original.newsScore} />,
    meta: { className: "text-right" },
  }),
  column.accessor("foundAt", {
    header: () => <ColumnTitle name="found" />,
    cell: ({ row }) => formatEtTime(row.original.foundAt, true),
    meta: { className: "text-muted-foreground" },
  }),
  column.display({
    id: "stageMark",
    header: () => <ColumnTitle name="stageMark" />,
    cell: ({ row }) =>
      row.original.stage || row.original.mark ? (
        <span className="inline-flex items-center gap-1">
          <StageBadge stage={row.original.stage} />
          <MarkBadge mark={row.original.mark} />
        </span>
      ) : (
        <span className="text-muted-foreground">{NO_VALUE}</span>
      ),
    meta: { className: "pr-4" },
  }),
]);

const rowId = (row: MoverRow) => row.symbol;

/** The emphasised session's board below its top three: the full table. */
export function MoversTable({ rows }: { rows: MoverRow[] }) {
  const table = useTable({ features, columns, data: rows, getRowId: rowId });

  return (
    <Table className="min-w-[700px]">
      <TableHeader>
        {table.getHeaderGroups().map((group) => (
          <TableRow key={group.id} className="hover:bg-transparent">
            {group.headers.map((header) => (
              <TableHead
                key={header.id}
                className={cn(
                  "h-auto px-2 py-2.5 text-xs text-muted-foreground",
                  header.column.columnDef.meta?.className,
                  "font-medium",
                )}
              >
                {header.isPlaceholder ? null : <table.FlexRender header={header} />}
              </TableHead>
            ))}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.map((row) => (
          <TableRow key={row.id} className="hover:bg-row-hover">
            {row.getAllCells().map((cell) => (
              <TableCell key={cell.id} className={cn("px-2 py-2.5", cell.column.columnDef.meta?.className)}>
                <table.FlexRender cell={cell} />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
