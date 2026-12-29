import { useSyncExternalStore } from "react";

const KEY = "aw-comparison-v1";
const empty: string[] = [];
let memory = empty;
let previousRaw: string | null | undefined;
const subscribers = new Set<() => void>();
export function sanitiseComparison(value: unknown): string[] {
  return Array.isArray(value) ? [...new Set(value.filter((item): item is string => typeof item === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item) && item.length <= 120))].slice(0, 3) : [];
}
function read(): string[] {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (raw !== previousRaw) {
      previousRaw = raw;
      memory = raw ? sanitiseComparison(JSON.parse(raw)) : empty;
    }
  } catch { /* In-memory fallback, including browsers that deny storage. */ }
  return memory;
}
function subscribe(fn: () => void) { subscribers.add(fn); return () => { subscribers.delete(fn); }; }
export function setComparison(value: string[]) {
  memory = sanitiseComparison(value);
  try { const raw = JSON.stringify(memory); sessionStorage.setItem(KEY, raw); previousRaw = raw; } catch { /* Memory fallback. */ }
  subscribers.forEach(fn => fn());
}
export function useComparison() { return useSyncExternalStore(subscribe, read, () => empty); }
