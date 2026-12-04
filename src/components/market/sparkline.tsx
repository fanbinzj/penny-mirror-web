import { sparklinePoints } from "@/lib/charts";
import { cn } from "@/lib/utils";

/** A small price line, coloured by whether the stock is up or down on the day. */
export function Sparkline({ values, rising, label }: { values: readonly number[]; rising: boolean; label: string }) {
  return (
    <svg width="96" height="28" viewBox="0 0 96 28" role="img" aria-label={label} className="block">
      <polyline
        points={sparklinePoints(values)}
        fill="none"
        strokeWidth="1.6"
        strokeLinejoin="round"
        className={cn(rising ? "stroke-up" : "stroke-down")}
      />
    </svg>
  );
}
