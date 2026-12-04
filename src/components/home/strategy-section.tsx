"use client";

import { useMutation } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { RULE_TONE } from "@/components/market/tones";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { requestStrategy } from "@/lib/api/client";
import type { StrategyDraft, StrategyResult } from "@/lib/api/types";
import { equityCurveGeometry } from "@/lib/charts";
import { formatPercent, formatSignedPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./section-heading";

/** AI 自建策略: describe an idea in words, get rules and a one-year backtest back. */
export function StrategySection({ draft }: { draft: StrategyDraft }) {
  const t = useTranslations("Strategy");
  const locale = useLocale();
  const [description, setDescription] = useState(draft.description);
  const [result, setResult] = useState(draft.result);
  const build = useMutation({ mutationFn: requestStrategy, onSuccess: setResult });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = description.trim();
    if (text) build.mutate({ description: text, locale });
  }

  return (
    <section id="ai-strategy" aria-labelledby="ai-strategy-heading" className="min-w-0 flex-[1_1_520px]">
      <SectionHeading id="ai-strategy-heading" title={t("title")} note={t("subtitle")} />
      <form
        onSubmit={submit}
        className="mt-4 flex flex-col gap-3 rounded-panel bg-card px-[18px] py-4 has-[textarea:focus-visible]:ring-3 has-[textarea:focus-visible]:ring-ring/50"
      >
        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-muted-foreground">{t("descriptionLabel")}</span>
          <Textarea
            rows={3}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="field-sizing-fixed min-h-0 resize-y rounded-none border-0 bg-transparent p-0 text-[15px] leading-[1.6] shadow-none focus-visible:ring-0 md:text-[15px] dark:bg-transparent"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">{t("period")}</span>
          <span className="rounded-full border border-border px-3 py-1 text-[13px]">{t("lastYear")}</span>
          <Button type="submit" size="pill" disabled={build.isPending || !description.trim()} className="ml-auto px-5">
            {build.isPending ? t("building") : result ? t("rebuild") : t("build")}
          </Button>
        </div>
      </form>
      {build.isError ? (
        <p role="alert" className="mt-3 text-[13px] text-down">
          {t("buildFailed")}
        </p>
      ) : null}
      {result ? <StrategyResultView result={result} /> : null}
    </section>
  );
}

function StrategyResultView({ result }: { result: StrategyResult }) {
  const t = useTranslations("Strategy");
  const { stats } = result;
  const curve = equityCurveGeometry(result.equity);
  const finalReturn = result.equity.at(-1) ?? 0;

  return (
    <div className="mt-4 flex flex-col gap-3.5">
      <ul className="flex flex-col gap-2">
        {result.rules.map((rule) => (
          <li key={rule.kind} className="flex items-baseline gap-3 text-[13px]">
            <Badge variant={RULE_TONE[rule.kind]} size="tag">
              {t(`ruleKinds.${rule.kind}`)}
            </Badge>
            <span className="leading-[1.5]">{rule.text}</span>
          </li>
        ))}
      </ul>
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(110px,1fr))] gap-3 border-y border-border py-3.5">
        <Stat label={t("stats.trades")} value={String(stats.trades)} />
        <Stat label={t("stats.winRate")} value={formatPercent(stats.winRatePct)} />
        <Stat
          label={t("stats.avgReturn")}
          value={formatSignedPercent(stats.avgReturnPct)}
          className={stats.avgReturnPct >= 0 ? "text-up" : "text-down"}
        />
        <Stat label={t("stats.maxDrawdown")} value={formatPercent(stats.maxDrawdownPct)} className="text-down" />
        <Stat label={t("stats.payoffRatio")} value={stats.payoffRatio.toFixed(1)} />
      </dl>
      <svg width="100%" height="90" viewBox="0 0 400 90" preserveAspectRatio="none" role="img" aria-label={t("equityLabel")}>
        <polyline
          points={curve.points}
          fill="none"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
          className={finalReturn >= 0 ? "stroke-up" : "stroke-down"}
        />
        <line
          x1="0"
          y1={curve.baselineY}
          x2="400"
          y2={curve.baselineY}
          strokeDasharray="4 4"
          vectorEffect="non-scaling-stroke"
          className="stroke-border"
        />
      </svg>
      <div className="flex flex-wrap gap-2.5">
        {/* Saving needs sign-in, which is not wired up yet. */}
        <Button type="button" variant="outline" size="pill">
          {t("save")}
        </Button>
        <a href="#replay" className={cn(buttonVariants({ variant: "soft", size: "pill" }))}>
          {t("openInReplay")}
        </a>
      </div>
      <p className="text-[11px] text-muted-foreground">{t("disclaimer")}</p>
    </div>
  );
}

function Stat({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("text-xl font-bold", className)}>{value}</dd>
    </div>
  );
}
