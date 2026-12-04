import { sparklinePoints } from "@/lib/charts";

/** A small intraday price line, coloured by whether the stock is up or down on the day. */
export function Sparkline({ values, rising, label }: { values: number[]; rising: boolean; label: string }) {
  return (
    <svg width="88" height="26" viewBox="0 0 96 28" role="img" aria-label={label} className="block">
      <polyline
        points={sparklinePoints(values)}
        fill="none"
        strokeWidth="1.6"
        strokeLinejoin="round"
        className={rising ? "stroke-up" : "stroke-down"}
      />
    </svg>
  );
}
