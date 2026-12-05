import type { IgnitionKind, MoverMark, MoverRow, MoverStage } from "@/lib/api/types";
import { toCsv } from "@/lib/csv";
import { formatEtTime } from "@/lib/market/session";

type ColumnKey = "rank" | "symbol" | "price" | "change" | "high" | "rvol" | "volume" | "turnover" | "float" | "score" | "found" | "stage";
type CsvKey = "name" | "ignitionKind" | "ignitionTime" | "ignitionCount" | "mark" | "news";

export interface MoversCsvLabels {
  column: (key: ColumnKey) => string;
  csv: (key: CsvKey) => string;
  stage: (stage: MoverStage) => string;
  mark: (mark: MoverMark) => string;
  ignitionKind: (kind: IgnitionKind) => string;
}

/**
 * A board as CSV: raw numbers (percentages as numbers, amounts in shares and dollars) so a spreadsheet
 * can work with them, and New York clock times. A value the data does not have is an empty cell.
 */
export function moversCsv(rows: readonly MoverRow[], labels: MoversCsvLabels): string {
  const header = [
    labels.column("rank"),
    labels.column("symbol"),
    labels.csv("name"),
    `${labels.column("price")} ($)`,
    `${labels.column("change")} (%)`,
    `${labels.column("high")} (%)`,
    labels.column("rvol"),
    labels.column("volume"),
    `${labels.column("turnover")} ($)`,
    labels.column("float"),
    labels.csv("ignitionKind"),
    labels.csv("ignitionTime"),
    labels.csv("ignitionCount"),
    labels.column("score"),
    labels.column("found"),
    labels.column("stage"),
    labels.csv("mark"),
    labels.csv("news"),
  ];
  return toCsv([
    header,
    ...rows.map((row) => [
      row.rank,
      row.symbol,
      row.name,
      row.price,
      row.changePct,
      row.highPct,
      row.relativeVolume,
      row.volume,
      row.turnover,
      row.float,
      row.ignition?.kind ? labels.ignitionKind(row.ignition.kind) : null,
      row.ignition ? formatEtTime(row.ignition.at) : null,
      row.ignition?.count ?? 0,
      row.newsScore,
      formatEtTime(row.foundAt, true),
      row.stage ? labels.stage(row.stage) : null,
      row.mark ? labels.mark(row.mark) : null,
      row.news,
    ]),
  ]);
}
