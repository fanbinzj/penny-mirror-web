import { describe, expect, it } from "vitest";
import { filingItem, isCurrentReport, isOffering } from "./filings";

describe("filingItem", () => {
  it("reads an item's number and title, with the Chinese name on the Chinese pages", () => {
    const line = "Item 2.02: Results of Operations and Financial Condition";
    expect(filingItem(line, "zh")).toEqual({ number: "2.02", title: "经营业绩和财务状况" });
    expect(filingItem(line, "en")).toEqual({ number: "2.02", title: "Results of Operations and Financial Condition" });
  });

  it("keeps EDGAR's words for an item it has no Chinese name for, or a line without a number", () => {
    expect(filingItem("Item 10.01: Something New", "zh")).toEqual({ number: "10.01", title: "Something New" });
    expect(filingItem("Item: Results of Operations", "zh")).toEqual({ number: null, title: "Results of Operations" });
    expect(filingItem("  Unexpected line ", "zh")).toEqual({ number: null, title: "Unexpected line" });
  });
});

describe("forms", () => {
  it("knows the offerings and the 8-Ks, amendments included", () => {
    expect(["424B5", "S-1/A", "F-3", "8-K", "10-Q"].map(isOffering)).toEqual([true, true, true, false, false]);
    expect(["8-K", "8-K/A", "6-K", null].map(isCurrentReport)).toEqual([true, true, false, false]);
  });
});
