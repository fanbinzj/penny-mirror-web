import { formatSignedPercent } from "@/lib/format";
import { cn } from "@/lib/utils";

/** The day's change on a tinted chip, as in the movers table. */
export function ChangeChip({ value }: { value: number }) {
  return (
    <span
      className={cn(
        "inline-block min-w-[62px] rounded-sm px-2 py-[3px] font-semibold",
        value >= 0 ? "bg-up-soft text-up" : "bg-down-soft text-down",
      )}
    >
      {formatSignedPercent(value)}
    </span>
  );
}
