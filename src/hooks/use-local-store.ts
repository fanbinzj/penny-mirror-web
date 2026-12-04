"use client";

import { useSyncExternalStore } from "react";
import type { LocalStore } from "@/lib/local-store";

/** A localStorage-backed value; the store's fallback while rendering on the server and hydrating. */
export function useLocalStore<T>(store: LocalStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.read, () => store.fallback);
}
