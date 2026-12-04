import type { VariantProps } from "class-variance-authority";
import type { badgeVariants } from "@/components/ui/badge";
import type { MoverStage, StrategyRuleKind } from "@/lib/api/types";
import type { PanelStatus } from "@/lib/market/movers-layout";

type BadgeTone = NonNullable<VariantProps<typeof badgeVariants>["variant"]>;

export const STAGE_TONE: Record<MoverStage, BadgeTone> = {
  gapOpen: "info",
  continuing: "up",
  platform: "neutral",
  weakening: "down",
  notIgnited: "neutral",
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

/** Text colour for a value that rose or fell. */
export function directionText(value: number): string {
  return value >= 0 ? "text-up" : "text-down";
}
