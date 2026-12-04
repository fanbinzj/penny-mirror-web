"use client";

import { useTranslations } from "next-intl";
import { useId } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { usePreference } from "@/hooks/use-preference";
import { PREFERENCES, savePreference, type PreferenceName, type PreferenceValue } from "@/lib/preferences";

/** Theme and up/down colour switches. Changes apply at once and are remembered in a cookie. */
export function PreferenceControls() {
  const t = useTranslations("Footer");
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <PreferenceSwitch name="theme" label={t("theme")} optionLabel={(v) => t(`themes.${v}`)} />
      <PreferenceSwitch name="upDown" label={t("upDown")} optionLabel={(v) => t(`upDownSchemes.${v}`)} />
    </div>
  );
}

function PreferenceSwitch<N extends PreferenceName>({
  name,
  label,
  optionLabel,
}: {
  name: N;
  label: string;
  optionLabel: (value: PreferenceValue<N>) => string;
}) {
  const labelId = useId();
  const value = usePreference(name);
  const options = PREFERENCES[name].values as readonly PreferenceValue<N>[];

  return (
    <div className="flex items-center gap-2">
      <span id={labelId}>{label}</span>
      <ToggleGroup
        aria-labelledby={labelId}
        value={[value]}
        // A single-choice switch: ignore clicks that would leave nothing selected.
        onValueChange={([next]) => next && savePreference(name, next as PreferenceValue<N>)}
        spacing={0}
        className="rounded-full bg-card p-0.5"
      >
        {options.map((option) => (
          <ToggleGroupItem
            key={option}
            value={option}
            size="sm"
            className="h-6 rounded-full! px-2.5 text-xs font-normal text-muted-foreground hover:bg-transparent hover:text-foreground aria-pressed:bg-foreground aria-pressed:font-semibold aria-pressed:text-background"
          >
            {optionLabel(option)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
