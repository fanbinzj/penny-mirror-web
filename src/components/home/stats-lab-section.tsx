import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { STATS_PERIODS, type StatInsight, type StatsPeriod } from "@/lib/api/types";
import { formatMultiple, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";

const VALUE_COLOR: Record<StatInsight["tone"], string> = {
  neutral: "text-foreground",
  up: "text-up",
  down: "text-down",
};

const BAR_COLOR: Record<StatInsight["tone"], string> = {
  neutral: "bg-primary",
  up: "bg-up",
  down: "bg-down",
};

/** 统计实验室: ready-made statistics over a chosen period, plus a box to ask for a new one. */
export async function StatsLabSection({ stats }: { stats: Record<StatsPeriod, StatInsight[]> }) {
  const t = await getTranslations("StatsLab");

  return (
    <section id="ai-stats" aria-labelledby="ai-stats-heading" className="min-w-0 flex-[1_1_520px]">
      <Tabs defaultValue="90d" className="gap-0">
        <div className="flex flex-wrap items-center gap-3 border-b border-border pb-2.5">
          <h2 id="ai-stats-heading" className="text-[22px] font-black">
            {t("title")}
          </h2>
          <span className="text-xs text-muted-foreground">{t("subtitle")}</span>
          <TabsList variant="segmented" aria-label={t("periodLabel")} className="ml-auto">
            {STATS_PERIODS.map((period) => (
              <TabsTrigger key={period} value={period}>
                {t(`periods.${period}`)}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        {STATS_PERIODS.map((period) => (
          <TabsContent
            key={period}
            value={period}
            className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4 text-[14px]"
          >
            {stats[period].map((insight) => (
              <InsightCard key={insight.id} insight={insight} />
            ))}
          </TabsContent>
        ))}
      </Tabs>
      {/* Generating a custom statistic needs the backend; the box is not wired up yet. */}
      <InputGroup className="mt-4 h-[46px] gap-2 rounded-full border-0 bg-card pr-1.5 pl-4 dark:bg-card">
        <InputGroupInput
          aria-label={t("promptLabel")}
          placeholder={t("promptPlaceholder")}
          className="h-full px-0 text-sm md:text-sm"
        />
        <InputGroupAddon align="inline-end" className="p-0">
          <Button type="button" variant="inverted" size="pill-sm" className="px-4 text-sm">
            {t("generate")}
          </Button>
        </InputGroupAddon>
      </InputGroup>
    </section>
  );
}

function InsightCard({ insight }: { insight: StatInsight }) {
  return (
    <div className="flex flex-col gap-2 rounded-panel bg-card p-[18px]">
      <span className="text-xs text-muted-foreground">{insight.label}</span>
      <span className={cn("text-[28px] font-bold", VALUE_COLOR[insight.tone])}>
        {insight.unit === "multiple" ? formatMultiple(insight.value) : formatPercent(insight.value)}
      </span>
      <span className="text-[13px] leading-[1.55]">{insight.description}</span>
      <div aria-hidden="true" className="mt-1 flex h-11 items-end gap-1">
        {insight.bars.map((height, i) => (
          <span key={i} className={cn("flex-1 rounded-t-[2px]", BAR_COLOR[insight.tone])} style={{ height: `${height}%` }} />
        ))}
      </div>
      <span className="flex justify-between text-[11px] text-muted-foreground">
        <span>{insight.axis[0]}</span>
        <span>{insight.axis[1]}</span>
      </span>
    </div>
  );
}
