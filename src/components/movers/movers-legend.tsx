import { useTranslations } from "next-intl";
import { STAGE_TONE } from "@/components/market/tones";
import { Badge } from "@/components/ui/badge";
import type { VariantProps } from "class-variance-authority";
import type { badgeVariants } from "@/components/ui/badge";
import { STAGE_FILTERS } from "@/lib/movers-query";

type Tone = NonNullable<VariantProps<typeof badgeVariants>["variant"]>;

const TERMS: readonly { key: "ignition" | "score" | "marks" | "rvol"; tone: Tone }[] = [
  { key: "ignition", tone: "info" },
  { key: "score", tone: "neutral" },
  { key: "marks", tone: "down" },
  { key: "rvol", tone: "neutral" },
];

/** 字段说明: what the stages, ignition, score, marks and relative volume mean. */
export function MoversLegend() {
  const t = useTranslations("MoversPage");
  const stages = useTranslations("Movers.stages");
  return (
    <section aria-labelledby="movers-legend-heading" className="mt-6 rounded-xl bg-card px-5 py-[18px]">
      <h2 id="movers-legend-heading" className="mb-2.5 text-[15px] font-bold">
        {t("legendTitle")}
      </h2>
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-x-8 gap-y-2.5 text-[13px] leading-[1.6]">
        {STAGE_FILTERS.map((stage) => (
          <div key={stage} className="flex gap-2.5">
            <dt className="flex-none">
              <Badge variant={STAGE_TONE[stage]} size="tag" className="font-medium">
                {stages(stage)}
              </Badge>
            </dt>
            <dd className="text-muted-foreground">{t(`legend.${stage}`)}</dd>
          </div>
        ))}
        {TERMS.map(({ key, tone }) => (
          <div key={key} className="flex gap-2.5">
            <dt className="flex-none">
              <Badge variant={tone} size="tag" className={tone === "neutral" ? "font-medium text-foreground" : "font-medium"}>
                {t(`legendTerms.${key}`)}
              </Badge>
            </dt>
            <dd className="text-muted-foreground">{t(`legend.${key}`)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
