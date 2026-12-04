import { describe, expect, it } from "vitest";
import { equityCurveGeometry, pricePathGeometry, sparklinePoints } from "./charts";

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
