import type { ReactNode } from "react";

/** A home-page section title with an optional note on the right, over a hairline. */
export function SectionHeading({ id, title, note }: { id: string; title: string; note?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border pb-2.5">
      <h2 id={id} className="shrink-0 text-[22px] font-black">
        {title}
      </h2>
      {note ? <span className="text-right text-xs text-muted-foreground">{note}</span> : null}
    </div>
  );
}
