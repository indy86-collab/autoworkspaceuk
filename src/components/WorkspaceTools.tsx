"use client";

import { useState } from "react";
import { track } from "@vercel/analytics";
import Link from "next/link";
import { estimateHire, type HirePeriod } from "@/lib/workspace-tools";
import { NearbyFinder } from "@/components/NearbyFinder";
import { useComparison, setComparison } from "@/lib/comparison";
import type { ToolListing } from "@/lib/workspace-tool-data";

const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });
const date = (value: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", dateStyle: "medium" }).format(new Date(value + "T00:00:00Z"));
const section = "card p-5 sm:p-7 scroll-mt-24";

export function WorkspaceTools({ listings, categories }: { listings: ToolListing[]; categories: { slug: string; name: string }[] }) {
  const selected = useComparison();
  const [pick, setPick] = useState("");
  const [hireSlug, setHireSlug] = useState("");
  const [period, setPeriod] = useState<HirePeriod | "">("");
  const [quantity, setQuantity] = useState("1");
  const [extra, setExtra] = useState("0");
  const [estimateShown, setEstimateShown] = useState(false);
  const bySlug = new Map(listings.map(listing => [listing.slug, listing]));
  const comparison = selected.flatMap(slug => bySlug.get(slug) ? [bySlug.get(slug)!] : []);
  const hireListings = listings.filter(listing => listing.categories.some(c => ["rent-a-ramp", "vehicle-lift-hire", "self-service-garage", "garage-bay-hire"].includes(c)) && listing.options.length > 0);
  const hireListing = hireListings.find(listing => listing.slug === hireSlug);
  const option = hireListing?.options.find(item => item.period === period);
  const estimate = option && quantity.trim() && extra.trim() ? estimateHire(option, Number(quantity), Number(extra)) : null;

  function add(slug: string) {
    if (selected.length >= 3 || !bySlug.has(slug) || selected.includes(slug)) return;
    const next = [...selected, slug];
    setComparison(next);
    if (next.length >= 2) track("workspace_compare", { facility_count: next.length });
  }

  function chooseHire(slug: string) {
    const listing = hireListings.find(item => item.slug === slug);
    setHireSlug(slug); setPeriod(listing?.options[0]?.period ?? ""); setQuantity(String(listing?.options[0]?.minQuantity ?? 1)); setEstimateShown(false);
  }

  const rows: { label: string; render: (l: ToolListing) => string }[] = [
    { label: "Location", render: l => l.place },
    { label: "Workspace type", render: l => l.category },
    { label: "Published starting price", render: l => l.price },
    { label: "Rate terms", render: l => l.priceTerms ?? "Ask operator for minimum booking and additional charges." },
    { label: "Who can book", render: l => l.audience },
    { label: "Recorded equipment", render: l => l.equipment.join(", ") || "Not recorded" },
    { label: "Vehicle capacity", render: l => l.capacity ?? "Ask operator" },
    { label: "Restrictions", render: l => l.limitations.join(" · ") || "Confirm with operator" },
    { label: "Temporary notice", render: l => l.notice ?? "None recorded" },
    { label: "Last evidence check", render: l => date(l.checked) },
  ];

  return <div className="mt-8 space-y-8">
    <NearbyFinder listings={listings} categories={categories} showShortlist={false} />
    <section id="compare" className={section} aria-labelledby="compare-title">
      <h2 id="compare-title" className="section-title">Compare up to three workspaces</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">Compare actual recorded prices and terms side by side. No facility is ranked by payment.</p>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1"><label htmlFor="compare-pick" className="text-sm font-semibold">Choose a workspace</label><select id="compare-pick" className="field" value={pick} onChange={e => setPick(e.target.value)}><option value="">Select a facility</option>{listings.map(l => <option key={l.slug} value={l.slug} disabled={selected.includes(l.slug)}>{l.name} — {l.place}</option>)}</select></div>
        <button className="btn-primary" disabled={!pick || selected.includes(pick) || selected.length >= 3} onClick={() => { add(pick); setPick(""); }}>Add workspace</button>
      </div>
      {selected.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{comparison.map(l => <button className="btn-secondary" key={l.slug} onClick={() => setComparison(selected.filter(slug => slug !== l.slug))} aria-label={"Remove " + l.name}>{l.name} ×</button>)}<button className="text-sm font-semibold text-blue-700" onClick={() => setComparison([])}>Clear comparison</button></div>}
      <p className="mt-3 text-sm text-slate-600" role="status">{comparison.length} of 3 selected. {comparison.length < 2 ? "Select at least two to compare." : ""}</p>
      {comparison.length > 0 && <div className="mt-4 overflow-x-auto rounded-lg border border-line" tabIndex={0} aria-label="Workspace comparison table"><table className="w-full min-w-[540px] border-collapse text-sm"><thead className="bg-slate-50"><tr><th scope="col" className="p-3 text-left">Detail</th>{comparison.map(l => <th key={l.slug} scope="col" className="p-3 text-left"><Link className="text-blue-700 hover:underline" href={"/listing/" + l.slug}>{l.name}</Link></th>)}</tr></thead><tbody>{rows.map(row => <tr className="border-t border-line align-top" key={row.label}><th scope="row" className="p-3 text-left font-semibold">{row.label}</th>{comparison.map(l => <td key={l.slug} className="p-3 leading-6">{row.render(l)}</td>)}</tr>)}<tr className="border-t border-line"><th scope="row" className="p-3 text-left">Next step</th>{comparison.map(l => <td key={l.slug} className="p-3"><Link className="section-link" href={"/listing/" + l.slug}>Booking details</Link></td>)}</tr></tbody></table></div>}
    </section>
    <section id="calculator" className={section} aria-labelledby="calculator-title">
      <h2 id="calculator-title" className="section-title">Ramp hire cost estimator</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">Select a published rate for a ramp, lift or mechanical bay. Package-only prices and quotes on request are not converted into hourly rates.</p>
      <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); if (estimate !== null && hireListing) { setEstimateShown(true); track("workspace_hire_estimate", { facility: hireListing.slug, period }); } }}>
        <div className="sm:col-span-2"><label htmlFor="hire-workspace" className="text-sm font-semibold">Workspace</label><select id="hire-workspace" className="field" value={hireSlug} onChange={e => chooseHire(e.target.value)} required><option value="">Choose a workspace with a numeric rate</option>{hireListings.map(l => <option key={l.slug} value={l.slug}>{l.name} — {l.place}</option>)}</select></div>
        <div><label htmlFor="period" className="text-sm font-semibold">Published rate</label><select className="field" id="period" required value={period} disabled={!hireListing} onChange={e => { setPeriod(e.target.value as HirePeriod); setQuantity(String(hireListing?.options.find(o => o.period === e.target.value)?.minQuantity ?? 1)); setEstimateShown(false); }}><option value="">Select a rate</option>{hireListing?.options.map(o => <option key={o.period} value={o.period}>{o.label}: {gbp.format(o.amount)}</option>)}</select></div>
        <div><label htmlFor="quantity" className="text-sm font-semibold">Number of {option?.unit ?? "unit"}s</label><input className="field" id="quantity" type="number" min={option?.minQuantity ?? 1} max={option?.maxQuantity ?? 1} step={1} required value={quantity} onChange={e => {setQuantity(e.target.value); setEstimateShown(false);}}/>{option && <p className="mt-1 text-xs text-slate-600">Supported estimate: {option.minQuantity === option.maxQuantity ? option.minQuantity : `${option.minQuantity}–${option.maxQuantity}`} {option.unit}{option.maxQuantity > 1 ? "s" : ""}. For other durations, ask the operator.</p>}</div>
        <div><label htmlFor="extra" className="text-sm font-semibold">Other additional charges (£)</label><input className="field" id="extra" type="number" min={0} max={10000} step="0.01" value={extra} required onChange={e => {setExtra(e.target.value); setEstimateShown(false);}}/></div>
        <div className="flex items-end"><button className="btn-primary w-full" disabled={estimate === null}>Estimate session cost</button></div>
      </form>
      {hireListing && <div className="mt-4 rounded-lg bg-slate-50 p-4 text-sm leading-6"><p className="font-semibold">{hireListing.price}</p><p>{hireListing.priceTerms ?? "Confirm minimum booking time, equipment charges and other fees with the operator."}</p>{option?.mandatoryFee && <p>Includes the recorded {gbp.format(option.mandatoryFee)} consumables fee per booking. Do not add it again.</p>}{option?.additionalUnitAmount && <p>First hour {gbp.format(option.amount)}; each additional hour {gbp.format(option.additionalUnitAmount)}.</p>}{hireListing.notice && <p className="font-semibold text-amber-900">{hireListing.notice}</p>}<p>Evidence checked {date(hireListing.checked)}. {hireListing.vatExcluded ? "Published rate excludes VAT; VAT is not calculated here." : hireListing.vatExcluded === false ? "Published rate includes VAT." : "VAT status not confirmed; ask for the total payable."}</p></div>}
      {estimateShown && estimate !== null && hireListing && <div className="mt-4 rounded-xl border border-line bg-white p-5" role="status"><p className="text-sm font-semibold text-slate-600">Estimated starting subtotal</p><p className="mt-1 font-display text-4xl font-bold text-accent">{gbp.format(estimate)}</p><p className="mt-2 text-sm text-slate-600">Not a quote. Minimum periods, deposits, VAT and unknown fees may change the total. A half-day or day is one operator-defined session.</p><Link href={"/listing/" + hireListing.slug} className="btn-secondary mt-4">Check listing and contact operator</Link></div>}
    </section>
  </div>;
}
