"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { track } from "@vercel/analytics";
import Link from "next/link";
import { MapPin, Search } from "lucide-react";
import { normalisePostcode, type NearbyResponse } from "@/lib/workspace-tools";
import { consumePostcode } from "@/lib/nearby-navigation";
import type { ToolListing } from "@/lib/workspace-tool-data";
import { ComparisonButton, ComparisonTray } from "@/components/ComparisonControls";

export function NearbyFinder({ listings, categories, initialCategory = "", auto = false, legacyPostcode = "", cleanHref = "", filterDescription = "", showShortlist = true }: {
  listings: ToolListing[]; categories: { slug: string; name: string }[]; initialCategory?: string; auto?: boolean; legacyPostcode?: string; cleanHref?: string; filterDescription?: string; showShortlist?: boolean;
}) {
  const [postcode, setPostcode] = useState("");
  const [category, setCategory] = useState(initialCategory);
  const [radius, setRadius] = useState("50");
  const [nearby, setNearby] = useState<NearbyResponse | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const started = useRef(false);
  const bySlug = new Map(listings.map(listing => [listing.slug, listing]));
  const matches = nearby?.results.flatMap(result => {
    const listing = bySlug.get(result.slug);
    return listing && (!category || listing.categories.includes(category)) ? [{ ...result, listing }] : [];
  }) ?? [];
  const visible = matches.filter(result => radius === "all" || result.miles <= Number(radius));
  const withoutDistance = nearby?.unlocated.flatMap(slug => { const row = bySlug.get(slug); return row && (!category || row.categories.includes(category)) ? [row] : []; }) ?? [];

  async function lookup(value: string) {
    if (busy.current) return;
    const code = normalisePostcode(value);
    setNearby(null); setError("");
    if (!code) { setError("Enter a full UK postcode, for example SW1A 1AA."); return; }
    busy.current = true; setPending(true);
    try {
      const res = await fetch("/api/nearby", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ postcode: code }), signal: AbortSignal.timeout(15000) });
      const data = await res.json();
      if (!res.ok) { setError(typeof data.error === "string" ? data.error : "Search unavailable."); return; }
      setNearby(data);
      track("workspace_distance_search", { category: category || "all", available_results: data.results.length });
    } catch { setError("Distance search is temporarily unavailable. Try browsing by town or region."); }
    finally { busy.current = false; setPending(false); }
  }
  useEffect(() => {
    if (!auto || started.current) return;
    started.current = true;
    const handed = consumePostcode();
    const code = legacyPostcode || handed;
    if (legacyPostcode && cleanHref) window.history.replaceState(null, "", cleanHref);
    if (code) { void Promise.resolve().then(() => { setPostcode(code); void lookup(code); }); }
    // One-time handoff on initial entry. User changes are handled by the form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, legacyPostcode, cleanHref]);

  function search(event: FormEvent<HTMLFormElement>) { event.preventDefault(); void lookup(postcode); }
  return <section id="nearest" className="card p-4 sm:p-7 scroll-mt-24" aria-labelledby="nearest-title">
    <h2 id="nearest-title" className="section-title">Find by postcode</h2>
    <p className="mt-2 text-sm leading-6 text-slate-600">Results are ordered by straight-line distance from your postcode, not driving distance. Your postcode is sent to Postcodes.io for lookup.</p>
    {filterDescription && <p className="mt-3 text-sm font-semibold">Active filters: {filterDescription}. <Link href="/browse?nearby=1" className="section-link">Clear filters</Link></p>}
    <form className="mt-5 grid gap-4 sm:grid-cols-3" onSubmit={search}>
      <div><label className="text-sm font-semibold" htmlFor="postcode">Full UK postcode</label><input id="postcode" className="field" placeholder="SW1A 1AA" value={postcode} onChange={event => {setPostcode(event.target.value); setNearby(null); setError("");}} maxLength={12} autoComplete="postal-code" required disabled={pending}/></div>
      <div><label className="text-sm font-semibold" htmlFor="nearby-category">Workspace type</label><select id="nearby-category" className="field" value={category} onChange={event => setCategory(event.target.value)}><option value="">All types</option>{categories.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></div>
      <div><label className="text-sm font-semibold" htmlFor="radius">Distance radius</label><select id="radius" className="field" value={radius} onChange={e => setRadius(e.target.value)}>{[10, 25, 50, 100, 200].map(miles => <option key={miles} value={miles}>{miles} miles</option>)}<option value="all">Any distance</option></select></div>
      <div className="sm:col-span-3 flex flex-wrap gap-3"><button className="btn-primary" disabled={pending} type="submit"><Search aria-hidden="true" className="h-4 w-4" />{pending ? "Finding workspaces…" : "Find nearest workspaces"}</button><Link href="/browse" className="btn-secondary">Browse by town</Link></div>
    </form>
    {pending && <p className="mt-4 text-sm text-slate-600" role="status">Checking recorded facility locations…</p>}
    {error && <p className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm" role="alert">{error}</p>}
    {showShortlist && <ComparisonTray />}
    {nearby && <div className="mt-5">
      <p className="font-semibold" role="status">{visible.length} matching {visible.length === 1 ? "workspace" : "workspaces"}{radius === "all" ? " at any distance" : ` within ${radius} miles`}.</p>
      {!visible.length && matches.length > 0 && <div className="mt-3 rounded-lg bg-slate-50 p-4"><p>Closest recorded match: {matches[0].listing.name}, {matches[0].miles.toFixed(1)} miles away.</p><button className="btn-secondary mt-3" onClick={() => setRadius("all")}>Show all distances</button></div>}
      {!matches.length && <p className="mt-3 text-sm text-slate-600">No coordinate-matched facilities meet these filters. Try all types, clear filters or browse the directory.</p>}
      <ul className="mt-3 grid gap-3">
        {visible.map(({ listing, ...result }) => <li key={result.slug} className="rounded-xl border border-line p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-xs font-semibold text-accent">{listing.category}</p><h3 className="mt-1 font-display text-xl font-bold"><Link className="hover:text-accent" href={"/listing/" + result.slug}>{listing.name}</Link></h3><p className="mt-1 flex items-center gap-1 text-sm text-slate-600"><MapPin aria-hidden="true" className="h-4 w-4"/>{listing.place}</p></div><div className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-bold text-accent">{result.miles.toFixed(1)} mi <span className="font-normal">straight-line</span></div></div>
          <p className="mt-3 text-sm font-semibold">{listing.price} · {listing.audience}</p><p className="mt-1 text-xs text-slate-600">Checked {new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", dateStyle: "medium" }).format(new Date(listing.checked + "T00:00:00Z"))}</p>
          {listing.equipment.length > 0 && <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Equipment">{listing.equipment.slice(0, 4).map(item => <li className="chip" key={item}>{item}</li>)}</ul>}{listing.notice && <p className="mt-2 text-sm font-semibold text-amber-900">{listing.notice}</p>}
          <div className="mt-4 flex flex-wrap gap-2"><Link href={"/listing/" + result.slug} className="btn-primary">View workspace</Link><a href={`https://www.openstreetmap.org/?mlat=${result.latitude}&mlon=${result.longitude}#map=15/${result.latitude}/${result.longitude}`} rel="noopener noreferrer" target="_blank" className="btn-secondary">View map</a><ComparisonButton slug={result.slug} name={listing.name}/></div></li>)}
      </ul>
      {withoutDistance.length > 0 && <details className="mt-4"><summary className="cursor-pointer text-sm font-semibold">{withoutDistance.length} matching facilities without distance coordinates</summary><ul className="mt-2 space-y-2 text-sm">{withoutDistance.map(l => <li key={l.slug}><Link className="text-blue-700 underline" href={"/listing/" + l.slug}>{l.name}</Link> — {l.place}</li>)}</ul></details>}
      <p className="mt-4 text-sm text-slate-600">Actual driving distance and access routes vary. Confirm the address and availability before travelling. Map links show facility postcode coordinates, not the exact entrance.</p>
    </div>}
  </section>;
}
