import { formatSignedPercent, NO_VALUE } from "@/lib/format";
import { cn } from "@/lib/utils";

/** The day's change on a tinted chip, as in the movers table; a plain "—" when the change is not known. */
export function ChangeChip({ value }: { value: number | null }) {
  if (value === null) return <span className="inline-block min-w-[62px] text-muted-foreground">{NO_VALUE}</span>;
  return (
    <span
      className={cn(
        "inline-block min-w-[62px] rounded-md px-2 py-[3px] font-bold",
        value >= 0 ? "bg-up-soft text-up" : "bg-down-soft text-down",
      )}
    >
      {formatSignedPercent(value)}
    </span>
  );
}
