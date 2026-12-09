import { describe, expect, it } from "vitest";
import { barAt, chartPriceText, chartSeconds, chartTickTexts, equityCurveGeometry, pricePathGeometry, sparklinePoints } from "./charts";

describe("sparklinePoints", () => {
  it("spreads values across the box with 2px clear at top and bottom", () => {
    expect(sparklinePoints([1, 3, 2])).toBe("0.0,26.0 48.0,2.0 96.0,14.0");
  });

  it("draws a flat line for a constant series", () => {
    expect(sparklinePoints([5, 5])).toBe("0.0,26.0 96.0,26.0");
  });
});

describe("pricePathGeometry", () => {
  it("maps minutes to x and the price range between top and bottom, and places the marker", () => {
    const { points, markerX } = pricePathGeometry(
      [
        { minute: 0, price: 1 },
        { minute: 150, price: 2 },
        { minute: 300, price: 1.5 },
      ],
      150,
    );
    expect(points).toBe("0.0,70.0 150.0,16.0 300.0,43.0");
    expect(markerX).toBe(150);
  });
});

describe("equityCurveGeometry", () => {
  it("draws modest curves at a fixed scale, so small moves stay small", () => {
    const { points, baselineY } = equityCurveGeometry([2, 4]);
    expect(baselineY).toBe(70);
    expect(points).toBe("0.0,66.0 400.0,62.0");
  });

  it("fits a curve that would leave the box, keeping the zero line inside", () => {
    const { points, baselineY } = equityCurveGeometry([-10, 100]);
    expect(baselineY).toBe(78.9);
    expect(points).toBe("0.0,86.0 400.0,8.0");
  });
});

describe("chartSeconds", () => {
  it("stores the New York wall clock as if it were UTC", () => {
    expect(new Date(chartSeconds({ time: "2026-12-03T09:31:00-05:00" }) * 1000).toISOString()).toBe("2026-12-03T09:31:00.000Z");
    expect(new Date(chartSeconds({ time: "2026-07-01T13:30:00Z" }) * 1000).toISOString()).toBe("2026-07-01T09:30:00.000Z");
    expect(new Date(chartSeconds({ date: "2026-12-03" }) * 1000).toISOString()).toBe("2026-12-03T00:00:00.000Z");
  });
});

describe("barAt", () => {
  it("finds the bar an instant falls in", () => {
    expect(barAt([0, 300, 600], 420)).toBe(300);
    expect(barAt([0, 300, 600], 600)).toBe(600);
    expect(barAt([300, 600], 100)).toBe(300);
    expect(barAt([], 100)).toBeNull();
  });

  it("finds none for an instant after the last bar has ended, given how long a bar is", () => {
    expect(barAt([0, 300, 600], 899, 300)).toBe(600);
    expect(barAt([0, 300, 600], 900, 300)).toBeNull();
    // A gap between bars keeps the bar before it.
    expect(barAt([0, 900], 400, 300)).toBe(0);
    expect(barAt([300, 600], 100, 300)).toBe(300);
    expect(barAt([], 100, 300)).toBeNull();
  });
});

describe("chartPriceText", () => {
  it("gives a sub-dime price four decimals, others two", () => {
    expect(chartPriceText(1.16)).toBe("1.16");
    expect(chartPriceText(0.4)).toBe("0.40");
    expect(chartPriceText(0.0823)).toBe("0.0823");
    expect(chartPriceText(-0.2)).toBe("-0.20");
  });

  it("writes 0 as 0.00, also when an axis's tick at 0 comes out a hair off it", () => {
    expect(chartPriceText(0)).toBe("0.00");
    expect(chartPriceText(5.551115123125783e-17)).toBe("0.00");
    expect(chartPriceText(-5.551115123125783e-17)).toBe("0.00");
  });
});

describe("chartTickTexts", () => {
  it("leaves the ticks below 0 unlabelled: no price can be there", () => {
    expect(chartTickTexts([-0.4, -0.2, -5.551115123125783e-17, 0.2, 0.4, 1.4])).toEqual(["", "", "0.00", "0.20", "0.40", "1.40"]);
  });

  it("labels the ticks of a sub-dime stock with four decimals", () => {
    expect(chartTickTexts([0.0002, 0.0004])).toEqual(["0.0002", "0.0004"]);
  });
});
