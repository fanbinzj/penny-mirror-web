"use client";

import { useSyncExternalStore } from "react";

const SEARCH_CHANGED = "yj:search-changed";

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(SEARCH_CHANGED, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(SEARCH_CHANGED, onChange);
  };
}

const readSearch = () => window.location.search;
const unknown = () => null;

/**
 * The page's search string ("?session=pre"). Null while rendering on the server and hydrating, so
 * a statically rendered page shows its default view first and the URL's view right after.
 */
export function useLocationSearch(): string | null {
  return useSyncExternalStore(subscribe, readSearch, unknown);
}

/** Replaces the search string without a navigation or a new history entry. */
export function replaceSearch(search: string): void {
  const { pathname, hash } = window.location;
  // Next.js keeps its router state in history.state; pass it along untouched.
  window.history.replaceState(window.history.state, "", `${pathname}${search}${hash}`);
  window.dispatchEvent(new Event(SEARCH_CHANGED));
}
