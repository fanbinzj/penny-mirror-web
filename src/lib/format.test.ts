import { describe, expect, it } from "vitest";
import {
  formatCompactUsd,
  formatCount,
  formatMonthDay,
  formatMultiple,
  formatPercent,
  formatPrice,
  formatScore,
  formatSignedPercent,
} from "./format";

describe("formatScore", () => {
  it("signs news scores and shows a dash for no news", () => {
    expect(formatScore(4)).toBe("+4");
    expect(formatScore(-2)).toBe("−2");
    expect(formatScore(0)).toBe("—");
  });
});

describe("percentages", () => {
  it("signs changes with a plus or a true minus", () => {
    expect(formatSignedPercent(57.3)).toBe("+57.3%");
    expect(formatSignedPercent(-8)).toBe("−8.0%");
    expect(formatSignedPercent(412, 0)).toBe("+412%");
  });

  it("does not sign a change that rounds to zero", () => {
    expect(formatSignedPercent(0.04)).toBe("0.0%");
    expect(formatSignedPercent(-0.04)).toBe("0.0%");
  });

  it("shows shares and losses without a plus", () => {
    expect(formatPercent(41)).toBe("41%");
    expect(formatPercent(-23)).toBe("−23%");
  });
});

describe("prices and counts", () => {
  it("keeps four decimals below a dime", () => {
    expect(formatPrice(2.47)).toBe("$2.47");
    expect(formatPrice(0.83)).toBe("$0.83");
    expect(formatPrice(0.0412)).toBe("$0.0412");
  });

  it("formats multiples, counts and month/day", () => {
    expect(formatMultiple(2.6)).toBe("2.6×");
    expect(formatCount(1204, "zh")).toBe("1,204");
    expect(formatMonthDay("2026-10-28")).toBe("10/28");
    expect(formatMonthDay("2026-09-05")).toBe("9/5");
  });
});

describe("formatCompactUsd", () => {
  it("uses 万 / 亿 for Chinese readers", () => {
    expect(formatCompactUsd(18.2e6, "zh")).toBe("$1820万");
    expect(formatCompactUsd(142e6, "zh")).toBe("$1.42亿");
    expect(formatCompactUsd(0.9e6, "zh")).toBe("$90万");
  });

  it("uses K / M / B for English readers", () => {
    expect(formatCompactUsd(18.2e6, "en")).toBe("$18.2M");
    expect(formatCompactUsd(142e6, "en")).toBe("$142M");
    expect(formatCompactUsd(0.9e6, "en")).toBe("$900K");
  });
});
