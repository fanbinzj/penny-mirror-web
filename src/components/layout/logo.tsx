import { cn } from "@/lib/utils";

/** The 妖镜 mark: a magnifier over a spiking price line. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 26 26" aria-hidden="true" className={cn("size-[26px]", className)}>
      <circle cx="11" cy="11" r="8" fill="none" strokeWidth="2.2" className="stroke-primary" />
      <path d="M17 17 L23 23" strokeWidth="2.2" strokeLinecap="round" className="stroke-primary" />
      <path
        d="M7 13 L10 9.5 L12 11.5 L15 7.5"
        fill="none"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-foreground"
      />
    </svg>
  );
}
