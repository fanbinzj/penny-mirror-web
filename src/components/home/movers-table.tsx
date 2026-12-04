"use client";

import { createColumnHelper, metaHelper, tableFeatures, useTable } from "@tanstack/react-table";
import { useLocale, useTranslations } from "next-intl";
import { ChangeChip } from "@/components/market/change-chip";
import { Sparkline } from "@/components/market/sparkline";
import { STAGE_TONE } from "@/components/market/tones";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import type { MoverRow } from "@/lib/api/types";
import { formatCompactUsd, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Classes shared by a column's header and body cells (alignment, edge padding). */
type ColumnMeta = { className?: string };

const features = tableFeatures({ columnMeta: metaHelper<ColumnMeta>() });
const column = createColumnHelper<typeof features, MoverRow>();

type ColumnKey = "rank" | "symbol" | "price" | "change" | "relVolume" | "turnover" | "ignition" | "stage" | "trend";

function ColumnTitle({ name }: { name: ColumnKey }) {
  const t = useTranslations("Movers.columns");
  return t(name);
}

function SymbolCell({ row }: { row: MoverRow }) {
  return (
    <Link href={`/stock/${row.symbol}`} className="flex flex-col gap-px text-foreground">
      <span className="text-[15px] font-bold">{row.symbol}</span>
      <span className="max-w-56 truncate text-xs text-muted-foreground">{row.name}</span>
    </Link>
  );
}

function TurnoverCell({ value }: { value: number }) {
  return formatCompactUsd(value, useLocale());
}

function StageCell({ stage }: { stage: MoverRow["stage"] }) {
  const t = useTranslations("Movers.stages");
  return (
    <Badge variant={STAGE_TONE[stage]} size="tag">
      {t(stage)}
    </Badge>
  );
}

function TrendCell({ row }: { row: MoverRow }) {
  const t = useTranslations("Movers");
  return <Sparkline values={row.sparkline} rising={row.changePct >= 0} label={t("trendLabel", { symbol: row.symbol })} />;
}

const columns = column.columns([
  column.display({
    id: "rank",
    header: () => <ColumnTitle name="rank" />,
    cell: ({ row }) => row.index + 1,
    meta: { className: "w-6 pl-4 text-muted-foreground" },
  }),
  column.accessor("symbol", {
    header: () => <ColumnTitle name="symbol" />,
    cell: ({ row }) => <SymbolCell row={row.original} />,
  }),
  column.accessor("price", {
    header: () => <ColumnTitle name="price" />,
    cell: ({ row }) => formatPrice(row.original.price),
    meta: { className: "text-right font-medium" },
  }),
  column.accessor("changePct", {
    header: () => <ColumnTitle name="change" />,
    cell: ({ row }) => <ChangeChip value={row.original.changePct} />,
    meta: { className: "text-right" },
  }),
  column.accessor("relVolume", {
    header: () => <ColumnTitle name="relVolume" />,
    cell: ({ row }) => row.original.relVolume.toFixed(1),
    meta: { className: "text-right" },
  }),
  column.accessor("turnoverUsd", {
    header: () => <ColumnTitle name="turnover" />,
    cell: ({ row }) => <TurnoverCell value={row.original.turnoverUsd} />,
    meta: { className: "text-right" },
  }),
  column.accessor("ignition", {
    header: () => <ColumnTitle name="ignition" />,
    cell: ({ row }) => {
      const ignition = row.original.ignition;
      if (!ignition) return "—";
      return ignition.count > 1 ? `${ignition.time} ×${ignition.count}` : ignition.time;
    },
    meta: { className: "pl-4" },
  }),
  column.accessor("stage", {
    header: () => <ColumnTitle name="stage" />,
    cell: ({ row }) => <StageCell stage={row.original.stage} />,
  }),
  column.display({
    id: "trend",
    header: () => <ColumnTitle name="trend" />,
    cell: ({ row }) => <TrendCell row={row.original} />,
    meta: { className: "pr-4" },
  }),
]);

const rowId = (row: MoverRow) => row.symbol;

/** The emphasised session's board: the full table. */
export function MoversTable({ rows }: { rows: MoverRow[] }) {
  const table = useTable({ features, columns, data: rows, getRowId: rowId });

  return (
    <Table className="min-w-[640px]">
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
