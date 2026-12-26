import { getSponsorships } from "@/lib/sponsorships";
import { formatPlace, cardPriceLabel } from "@/lib/public-listing";
import Link from "next/link";

export function SponsoredPlacement({ placement }: { placement: string }) {
  const entries = getSponsorships(placement);
  if (!entries.length) return null;
  return <aside className="mt-6 rounded-xl border border-line bg-slate-50 p-5" aria-label="Sponsored workspace placement">
    <p className="text-xs font-bold uppercase tracking-wide text-slate-700">Sponsored — paid placement</p>
    {entries.map(({ listing }) => <div className="mt-2 flex flex-wrap items-center justify-between gap-4" key={listing.slug}>
      <div><h2 className="text-lg font-bold">{listing.name}</h2><p className="mt-1 text-sm text-slate-600">{formatPlace(listing)} · {cardPriceLabel(listing.pricing) ?? "Ask operator for rates"}</p></div>
      <Link href={"/listing/" + listing.slug} className="btn-secondary" rel="sponsored">View sponsored workspace</Link>
    </div>)}
    <p className="mt-3 text-xs text-slate-600">Promotion does not affect verification or organic ordering.</p>
  </aside>;
}
