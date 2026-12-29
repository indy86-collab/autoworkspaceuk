"use client";
import { useComparison, setComparison } from "@/lib/comparison";
import { track } from "@vercel/analytics";
import { Check, GitCompareArrows } from "lucide-react";
import Link from "next/link";

export function ComparisonButton({ slug, name }: { slug: string; name: string }) {
  const selected = useComparison();
  const included = selected.includes(slug);
  return <button type="button" aria-pressed={included} aria-label={`${included ? "Remove" : "Compare"} ${name}`} disabled={!included && selected.length >= 3} className="btn-secondary relative z-10 gap-1.5 text-xs" onClick={() => {
    const next = included ? selected.filter(item => item !== slug) : [...selected, slug];
    setComparison(next);
    if (!included && next.length >= 2) track("workspace_compare", { facility_count: next.length });
  }}>{included ? <Check aria-hidden="true" className="h-4 w-4" /> : <GitCompareArrows aria-hidden="true" className="h-4 w-4" />}{included ? "Selected" : selected.length >= 3 ? "Shortlist full" : "Compare"}</button>;
}
export function ComparisonTray() {
  const selected = useComparison();
  if (!selected.length) return null;
  return <div className="sticky top-16 z-20 my-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 p-3 shadow-sm"><p className="text-sm font-semibold text-navy" role="status">{selected.length} of 3 shortlisted</p><div className="flex items-center gap-3"><button type="button" className="section-link" onClick={() => setComparison([])}>Clear</button><Link href="/workspace-tools#compare" className="btn-primary">View comparison</Link></div></div>;
}
