import { describe, expect, it } from "vitest";
import { MOVER_ROW } from "@/test/api-v1-examples";
import { moversCsv, type MoversCsvLabels } from "./movers-csv";

const LABELS: MoversCsvLabels = {
  column: (key) => key,
  csv: (key) => key,
  stage: (stage) => stage,
  mark: (mark) => mark,
  ignitionKind: (kind) => kind,
};

/** The cells of the CSV's first row after the header, from rank to relative volume. */
function firstCells(csv: string): string[] {
  return csv.split("\r\n")[1].split(",").slice(0, 7);
}

describe("moversCsv", () => {
  it("rounds percentages and relative volume to two decimals, and keeps prices as the API sends them", () => {
    const row = {
      ...MOVER_ROW,
      price: 0.448,
      changePct: 14.901256732495494,
      highPct: 16.0553988202103,
      relativeVolume: 0.021578391835088133,
    };
    expect(firstCells(moversCsv([row], LABELS))).toEqual(["1", "KRVX", "Kravix Therapeutics Inc", "0.448", "14.9", "16.06", "0.02"]);
  });

  it("leaves a value the data does not have empty", () => {
    const row = { ...MOVER_ROW, price: null, changePct: null, highPct: null, relativeVolume: null };
    expect(firstCells(moversCsv([row], LABELS))).toEqual(["1", "KRVX", "Kravix Therapeutics Inc", "", "", "", ""]);
  });
});
