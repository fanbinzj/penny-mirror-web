"use client";

import { useSyncExternalStore } from "react";
import { isMarketPhase, type MarketPhase } from "@/lib/market/session";

const MINUTE = 60_000;

function subscribeToMinutes(onTick: () => void) {
  let interval: ReturnType<typeof setInterval> | undefined;
  const timeout = setTimeout(() => {
    onTick();
    interval = setInterval(onTick, MINUTE);
  }, MINUTE - (Date.now() % MINUTE));
  // Timers are throttled in background tabs; catch up as soon as the tab is visible again.
  document.addEventListener("visibilitychange", onTick);
  return () => {
    clearTimeout(timeout);
    clearInterval(interval);
    document.removeEventListener("visibilitychange", onTick);
  };
}

const currentMinute = () => Math.floor(Date.now() / MINUTE);
const none = () => null;

/**
 * The current time, floored to the minute and updated on every minute boundary.
 * Null while rendering on the server and during hydration, so server and client markup match;
 * callers fall back to the time the server rendered with.
 */
export function useClientMinute(): Date | null {
  const minute = useSyncExternalStore(subscribeToMinutes, currentMinute, none);
  return minute === null ? null : new Date(minute * MINUTE);
}

const ignoreChanges = () => () => {};

function readPhaseOverride(): MarketPhase | null {
  const value = new URLSearchParams(window.location.search).get("session");
  return isMarketPhase(value) ? value : null;
}

/** Development only: `?session=pre|regular|post|closed` previews the movers board in any market phase. */
export function useDevPhaseOverride(): MarketPhase | null {
  return useSyncExternalStore(
    ignoreChanges,
    process.env.NODE_ENV === "development" ? readPhaseOverride : none,
    none,
  );
}
