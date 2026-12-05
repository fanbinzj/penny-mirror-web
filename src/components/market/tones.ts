import type { VariantProps } from "class-variance-authority";
import type { badgeVariants } from "@/components/ui/badge";
import type { IgnitionKind, MoverStage, StrategyRuleKind } from "@/lib/api/types";
import type { PanelStatus } from "@/lib/market/movers-layout";

type BadgeTone = NonNullable<VariantProps<typeof badgeVariants>["variant"]>;

export const STAGE_TONE: Record<MoverStage, BadgeTone> = {
  gapOpen: "info",
  continuing: "up",
  platform: "neutral",
  weakening: "down",
  secondWave: "up",
  notIgnited: "neutral",
};

export const IGNITION_TONE: Record<IgnitionKind, BadgeTone> = {
  news: "info",
  breakout: "warn",
  gap: "up",
};

export const PANEL_STATUS_TONE: Record<PanelStatus, BadgeTone> = {
  live: "up",
  done: "neutral",
  upcoming: "warn",
};

export const RULE_TONE: Record<StrategyRuleKind, BadgeTone> = {
  filter: "info",
  entry: "up",
  stop: "down",
  exit: "neutral",
};

/** Text colour for a value that rose or fell; muted when it is not known. */
export function directionText(value: number | null): string {
  if (value === null) return "text-muted-foreground";
  return value >= 0 ? "text-up" : "text-down";
}
