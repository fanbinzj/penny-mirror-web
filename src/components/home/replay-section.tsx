"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { ReplayData } from "@/lib/api/types";
import { pricePathGeometry } from "@/lib/charts";
import { formatMonthDay, formatSignedPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./section-heading";

const SPEEDS = ["1", "5", "20"] as const;

/** 模拟复盘 entry point: pick a past trading day and stock, preview its move, choose a playback speed. */
export function ReplaySection({ replay }: { replay: ReplayData }) {
  const t = useTranslations("Replay");
  const [speed, setSpeed] = useState<string>("5");
  const { preview } = replay;
  const chart = pricePathGeometry(preview.path, preview.ignitionMinute);

  return (
    <section id="replay" aria-labelledby="replay-heading" className="min-w-0 flex-[1_1_340px]">
      <SectionHeading id="replay-heading" title={t("title")} note={t("subtitle")} />
      <div className="mt-3.5 flex flex-col gap-3 rounded-panel bg-card p-[18px]">
        <div className="flex flex-wrap gap-2.5">
          <label className="flex flex-[1_1_130px] flex-col gap-1 text-xs text-muted-foreground">
            {t("tradeDate")}
            <Input
              type="date"
              defaultValue={preview.tradeDate}
              className="h-10 rounded-md bg-background text-sm text-foreground md:text-sm dark:bg-background"
            />
          </label>
          <label className="flex flex-[1_1_130px] flex-col gap-1 text-xs text-muted-foreground">
            {t("stock")}
            <NativeSelect
              size="lg"
              defaultValue={preview.symbol}
              className="w-full"
              selectClassName="bg-background text-foreground dark:bg-background dark:hover:bg-background"
            >
              {replay.candidates.map((symbol) => (
                <NativeSelectOption key={symbol} value={symbol}>
                  {symbol === preview.symbol ? t("topOfDay", { symbol }) : symbol}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
        </div>
        <svg width="100%" height="80" viewBox="0 0 300 80" preserveAspectRatio="none" aria-hidden="true">
          <polyline
            points={chart.points}
            fill="none"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
            className="stroke-primary"
          />
          <line
            x1={chart.markerX}
            y1="0"
            x2={chart.markerX}
            y2="80"
            strokeDasharray="3 3"
            vectorEffect="non-scaling-stroke"
            className="stroke-warn"
          />
        </svg>
        <ToggleGroup
          aria-label={t("speed")}
          value={[speed]}
          onValueChange={([next]) => next && setSpeed(next)}
          className="flex-wrap"
        >
          {SPEEDS.map((value) => (
            <ToggleGroupItem
              key={value}
              value={value}
              className="h-9 rounded-full border border-border bg-background px-3.5 text-[13px] font-normal text-foreground hover:bg-accent aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:font-semibold aria-pressed:text-background aria-pressed:hover:bg-foreground"
            >
              {value}×
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {/* Starting a replay needs the replay page, which is not built yet. */}
        <Button type="button" size="pill-lg" className="w-full">
          {t("start")}
        </Button>
      </div>
      <div className="mt-3.5 flex flex-col gap-2">
        <h3 className="text-[13px] font-semibold">{t("recent")}</h3>
        <ul className="flex flex-col gap-2">
          {replay.recent.map((run) => (
            <li key={`${run.tradeDate}-${run.symbol}`} className="flex items-center gap-2.5 text-[13px]">
              <span className="w-[72px] text-muted-foreground">{formatMonthDay(run.tradeDate)}</span>
              <span className="flex-1 font-semibold">{run.symbol}</span>
              <span className={cn("font-semibold", run.pnlPct >= 0 ? "text-up" : "text-down")}>
                {formatSignedPercent(run.pnlPct)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
