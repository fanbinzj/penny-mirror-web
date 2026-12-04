"use client";

import { useSyncExternalStore } from "react";
import { PREFERENCES, readPreference, type PreferenceName, type PreferenceValue } from "@/lib/preferences";

function subscribeToRootAttributes(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: Object.values(PREFERENCES).map((p) => `data-${p.attribute}`),
  });
  return () => observer.disconnect();
}

/** The preference currently applied to the page; the default while rendering on the server. */
export function usePreference<N extends PreferenceName>(name: N): PreferenceValue<N> {
  return useSyncExternalStore(
    subscribeToRootAttributes,
    () => readPreference(name),
    () => PREFERENCES[name].fallback,
  );
}
