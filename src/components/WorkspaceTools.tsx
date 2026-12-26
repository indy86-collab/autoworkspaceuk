"use client";

import { useState, type FormEvent } from "react";
import { track } from "@vercel/analytics";
import Link from "next/link";
import { estimateHire, normalisePostcode, type HirePeriod, type NearbyResponse } from "@/lib/workspace-tools";
import type { ToolListing } from "@/lib/workspace-tool-data";

const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });
const date = (value: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", dateStyle: "medium" }).format(new Date(value + "T00:00:00Z"));
const section = "card p-5 sm:p-7 scroll-mt-24";

export function WorkspaceTools({ listings, categories }: { listings: ToolListing[]; categories: { slug: string; name: string }[] }) {
  const [postcode, setPostcode] = useState("");
  const [category, setCategory] = useState("");
  const [radius, setRadius] = useState("50");
  const [nearby, setNearby] = useState<NearbyResponse | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [pick, setPick] = useState("");
  const [hireSlug, setHireSlug] = useState("");
  const [period, setPeriod] = useState<HirePeriod | "">("");
  const [quantity, setQuantity] = useState("1");
  const [extra, setExtra] = useState("0");
  const [estimateShown, setEstimateShown] = useState(false);
  const eligible = (listing: ToolListing) => !category || listing.categories.includes(category);
  const bySlug = new Map(listings.map(listing => [listing.slug, listing]));
  const matches = nearby?.results.flatMap(result => {
    const listing = bySlug.get(result.slug);
    return listing && eligible(listing) ? [{ ...result, listing }] : [];
  }) ?? [];
  const visible = matches.filter(result => radius === "all" || result.miles <= Number(radius));
  const withoutDistance = nearby?.unlocated.flatMap(slug => { const row = bySlug.get(slug); return row && eligible(row) ? [row] : []; }) ?? [];
  const comparison = selected.flatMap(slug => bySlug.get(slug) ? [bySlug.get(slug)!] : []);
  const hireListings = listings.filter(listing => listing.categories.some(c => ["rent-a-ramp", "vehicle-lift-hire", "self-service-garage", "garage-bay-hire"].includes(c)) && listing.options.length > 0);
  const hireListing = hireListings.find(listing => listing.slug === hireSlug);
  const option = hireListing?.options.find(item => item.period === period);
  const estimate = option && quantity.trim() && extra.trim() ? estimateHire(option, Number(quantity), Number(extra)) : null;

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const code = normalisePostcode(postcode);
    setNearby(null); setError("");
    if (!code) { setError("Enter a full UK postcode, for example SW1A 1AA."); return; }
    setPending(true);
    try {
      const res = await fetch("/api/nearby", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ postcode: code }), signal: AbortSignal.timeout(15000) });
      const data = await res.json();
      if (!res.ok) { setError(typeof data.error === "string" ? data.error : "Search unavailable."); return; }
      setNearby(data);
      track("workspace_distance_search", { category: category || "all", available_results: data.results.length });
    } catch { setError("Distance search is temporarily unavailable. Try browsing by town or region."); }
    finally { setPending(false); }
  }

  function add(slug: string) {
    if (selected.length >= 3 || !bySlug.has(slug) || selected.includes(slug)) return;
    const next = [...selected, slug];
    setSelected(next);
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
    <section id="nearest" className={section} aria-labelledby="nearest-title">
      <h2 id="nearest-title" className="section-title">Nearest workspace by postcode</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">Find the shortest straight-line distance among listed facilities with usable postcode coordinates. Your postcode is sent to Postcodes.io only for lookup.</p>
      <form className="mt-5 grid gap-4 sm:grid-cols-3" onSubmit={search}>
        <div><label className="text-sm font-semibold" htmlFor="postcode">Full UK postcode</label><input id="postcode" className="field" placeholder="SW1A 1AA" value={postcode} onChange={event => {setPostcode(event.target.value); setNearby(null); setError("");}} maxLength={12} autoComplete="postal-code" required disabled={pending}/></div>
        <div><label className="text-sm font-semibold" htmlFor="category">Workspace type</label><select id="category" className="field" value={category} onChange={event => setCategory(event.target.value)}><option value="">All types</option>{categories.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></div>
        <div><label className="text-sm font-semibold" htmlFor="radius">Distance radius</label><select id="radius" className="field" value={radius} onChange={e => setRadius(e.target.value)}>{[10, 25, 50, 100, 200].map(miles => <option key={miles} value={miles}>{miles} miles</option>)}<option value="all">Any distance</option></select></div>
        <div className="sm:col-span-3 flex flex-wrap gap-3"><button className="btn-primary" disabled={pending} type="submit">{pending ? "Finding workspaces…" : "Find nearest workspace"}</button><Link href="/browse" className="btn-secondary">Browse by town</Link></div>
      </form>
      {error && <p className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm" role="alert">{error}</p>}
      {nearby && <div className="mt-5">
        <p className="font-semibold" role="status">{visible.length} matching {visible.length === 1 ? "workspace" : "workspaces"} within your selected distance.</p>
        {!visible.length && matches.length > 0 && <div className="mt-3 rounded-lg bg-slate-50 p-4"><p>Closest recorded match: {matches[0].listing.name}, {matches[0].miles.toFixed(1)} miles away.</p><button className="btn-secondary mt-3" onClick={() => setRadius("all")}>Show all distances</button></div>}
        {!matches.length && <p className="mt-3 text-sm text-slate-600">No coordinate-matched facilities are recorded for this workspace type. Try another type or browse the directory.</p>}
        <ul className="mt-3 divide-y divide-line">
          {visible.map(result => <li key={result.slug} className="flex flex-wrap items-center justify-between gap-3 py-4"><div>
            <Link className="font-bold text-blue-700 hover:underline" href={"/listing/" + result.slug}>{result.listing.name}</Link><p className="text-sm text-slate-600">{result.listing.place} · {result.listing.price}</p>
            <p className="mt-1 font-semibold text-accent">{result.miles.toFixed(1)} miles straight-line</p>{result.listing.notice && <p className="mt-1 text-sm text-amber-900">{result.listing.notice}</p>}
          </div><div className="flex flex-wrap gap-2"><a href={`https://www.openstreetmap.org/?mlat=${result.latitude}&mlon=${result.longitude}#map=15/${result.latitude}/${result.longitude}`} rel="noopener noreferrer" target="_blank" className="btn-secondary">View map</a><button className="btn-secondary" disabled={selected.includes(result.slug) || selected.length >= 3} onClick={() => add(result.slug)}>{selected.includes(result.slug) ? "Selected" : "Add to comparison"}</button></div></li>)}
        </ul>
        {withoutDistance.length > 0 && <details className="mt-4"><summary className="cursor-pointer text-sm font-semibold">{withoutDistance.length} matching facilities without distance coordinates</summary><ul className="mt-2 space-y-2 text-sm">{withoutDistance.map(l => <li key={l.slug}><Link className="text-blue-700 underline" href={"/listing/" + l.slug}>{l.name}</Link> — {l.place}</li>)}</ul></details>}
        <p className="mt-4 text-sm text-slate-600">Actual driving distance and access routes vary. Confirm the workshop address before travelling. Map links show postcode coordinates, not the exact workshop entrance.</p>
      </div>}
    </section>
    <section id="compare" className={section} aria-labelledby="compare-title">
      <h2 id="compare-title" className="section-title">Compare up to three workspaces</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">Compare actual recorded prices and terms side by side. No facility is ranked by payment.</p>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1"><label htmlFor="compare-pick" className="text-sm font-semibold">Choose a workspace</label><select id="compare-pick" className="field" value={pick} onChange={e => setPick(e.target.value)}><option value="">Select a facility</option>{listings.map(l => <option key={l.slug} value={l.slug} disabled={selected.includes(l.slug)}>{l.name} — {l.place}</option>)}</select></div>
        <button className="btn-primary" disabled={!pick || selected.includes(pick) || selected.length >= 3} onClick={() => { add(pick); setPick(""); }}>Add workspace</button>
      </div>
      {selected.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{comparison.map(l => <button className="btn-secondary" key={l.slug} onClick={() => setSelected(current => current.filter(slug => slug !== l.slug))} aria-label={"Remove " + l.name}>{l.name} ×</button>)}<button className="text-sm font-semibold text-blue-700" onClick={() => setSelected([])}>Clear comparison</button></div>}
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
