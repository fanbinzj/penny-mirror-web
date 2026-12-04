import { useTranslations } from "next-intl";
import { IGNITION_TONE, STAGE_TONE } from "@/components/market/tones";
import { Badge } from "@/components/ui/badge";
import type { MoverRow } from "@/lib/api/types";
import { formatScore } from "@/lib/format";
import { cn } from "@/lib/utils";

/** What set the move off and when: "新闻 06:56 ×3", or 未点火 when it never ignited. */
export function IgnitionBadge({ ignition }: { ignition: MoverRow["ignition"] }) {
  const t = useTranslations("Movers");
  if (!ignition) {
    return (
      <Badge variant="neutral" size="tag">
        {t("noIgnition")}
      </Badge>
    );
  }
  const times = ignition.count > 1 ? ` ×${ignition.count}` : "";
  return (
    <Badge variant={IGNITION_TONE[ignition.kind]} size="tag">
      {`${t(`ignitionKinds.${ignition.kind}`)} ${ignition.time}${times}`}
    </Badge>
  );
}

export function StageBadge({ stage }: { stage: MoverRow["stage"] }) {
  const t = useTranslations("Movers.stages");
  return (
    <Badge variant={STAGE_TONE[stage]} size="tag">
      {t(stage)}
    </Badge>
  );
}

/** A warning mark from the board (跌破, 断档, 活跃低); renders nothing when there is none. */
export function MarkBadge({ mark }: { mark: MoverRow["mark"] }) {
  const t = useTranslations("Movers.marks");
  if (!mark) return null;
  return (
    <Badge variant="down" size="tag">
      {t(mark)}
    </Badge>
  );
}

/** The news score, coloured by whether the news is bullish or bearish. */
export function NewsScore({ score }: { score: number }) {
  return (
    <span className={cn("font-bold", score > 0 ? "text-up" : score < 0 ? "text-down" : "text-muted-foreground")}>
      {formatScore(score)}
    </span>
  );
}
