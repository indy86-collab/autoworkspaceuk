import { normalisePostcode } from "@/lib/workspace-tools";

const KEY = "aw-nearby-handoff-v1";
let pending: { code: string; expires: number } | null = null;

/** Full postcodes use a POST lookup, never a newly generated search URL. */
export function nearbyDestination(params: URLSearchParams): { href: string; postcode: string | null } {
  const next = new URLSearchParams(params);
  const postcode = normalisePostcode(next.get("location") ?? "");
  if (postcode) {
    for (const key of ["location", "region", "area", "sort"]) next.delete(key);
    next.set("nearby", "1");
  }
  return { href: next.size ? `/browse?${next}` : "/browse", postcode };
}

export function handoffPostcode(postcode: string) {
  const code = normalisePostcode(postcode);
  if (!code) return;
  pending = { code, expires: Date.now() + 60_000 };
  try { sessionStorage.setItem(KEY, JSON.stringify(pending)); } catch { /* Memory fallback. */ }
  const handoff = pending;
  setTimeout(() => {
    if (pending === handoff) pending = null;
    try {
      const raw = sessionStorage.getItem(KEY);
      if (raw && JSON.parse(raw).expires <= Date.now()) sessionStorage.removeItem(KEY);
    } catch { /* Ignore denied storage. */ }
  }, 60_000);
}

export function consumePostcode(): string {
  let candidate = pending;
  pending = null;
  try {
    const raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    if (!candidate && raw) candidate = JSON.parse(raw);
  } catch { /* A denied or malformed storage value is ignored. */ }
  return candidate && typeof candidate.expires === "number" && candidate.expires > Date.now() && typeof candidate.code === "string" ? normalisePostcode(candidate.code) ?? "" : "";
}
