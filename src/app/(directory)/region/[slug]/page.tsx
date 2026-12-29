import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ComparisonTray } from "@/components/ComparisonControls";
import { JsonLd } from "@/components/JsonLd";
import { ListingGrid } from "@/components/ListingGrid";
import { getIndexableDiscoveryAreas, getPopulatedCategories } from "@/lib/listings";
import { listingMatchesCategory } from "@/lib/categories";
import { cardPriceLabel } from "@/lib/public-listing";
import { breadcrumbJsonLd } from "@/lib/json-ld";
import { buildMetadata } from "@/lib/seo";
import { notFound } from "next/navigation";
import Link from "next/link";

export const dynamicParams = false;
export const revalidate = 600;
export function generateStaticParams() { return getIndexableDiscoveryAreas().map(({ area }) => ({ slug: area.id })); }

export async function generateMetadata(props: PageProps<"/region/[slug]">) {
  const { slug } = await props.params;
  const region = getIndexableDiscoveryAreas().find(({ area }) => area.id === slug);
  if (!region) return { title: "Region not found", robots: { index: false, follow: false } };
  const towns = [...new Set(region.listings.map(l => l.address.city))].slice(0, 4).join(", ");
  return buildMetadata({ title: `DIY Garage & Automotive Workshop Hire in ${region.area.name}`, description: `Explore ${region.listings.length} verified automotive workspaces in ${region.area.name}, including ${towns}. Check recorded prices, equipment and booking details.`, path: `/region/${slug}`, index: true });
}

export default async function RegionPage(props: PageProps<"/region/[slug]">) {
  const { slug } = await props.params;
  const region = getIndexableDiscoveryAreas().find(({ area }) => area.id === slug);
  if (!region) notFound();
  const { area, listings } = region;
  const towns = [...new Set(listings.map(l => l.address.city))].sort((a,b) => a.localeCompare(b, "en-GB"));
  const types = getPopulatedCategories().map(category => ({ category, count: listings.filter(l => listingMatchesCategory(l, category.slug)).length })).filter(t => t.count > 0);
  const priced = listings.flatMap(l => { const price = cardPriceLabel(l.pricing); return price ? [{ l, price }] : []; });
  const consumer = listings.filter(l => l.audience.includes("consumer")).length;
  return <div className="site-wrap py-8 sm:py-10">
    <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: area.name, path: `/region/${slug}` }])}/>
    <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: area.name }]} />
    <header className="mt-5 rounded-2xl border border-line bg-white p-5 sm:p-8">
      <h1 className="font-display text-3xl font-bold tracking-tight sm:text-5xl">Automotive workspace hire in {area.name}</h1>
      <p className="mt-4 max-w-3xl leading-7 text-slate-700">Compare {listings.length} verified directory workspaces across {area.name}. Recorded locations include {towns.join(", ")}. {consumer} {consumer === 1 ? "facility lists" : "facilities list"} access for private customers; others may serve trade only.</p>
      <div className="mt-5 flex flex-wrap gap-3"><Link className="btn-primary" href="/browse?nearby=1">Find by postcode</Link><Link className="btn-secondary" href={`/browse?area=${area.id}`}>Filter this region</Link><Link className="btn-secondary" href="/workspace-tools#compare">Compare workspaces</Link></div>
    </header>
    <section className="mt-7"><h2 className="section-title">Workspace types in {area.name}</h2><div className="mt-3 flex flex-wrap gap-2">{types.map(({ category, count }) => <Link className="btn-secondary" key={category.slug} href={`/browse?area=${area.id}&category=${category.slug}`}>{category.shortName} ({count})</Link>)}</div></section>
    <ComparisonTray />
    <section className="mt-8"><h2 className="section-title">Verified workspaces</h2><div className="mt-4"><ListingGrid listings={listings} /></div></section>
    {priced.length > 0 && <section className="mt-9 max-w-3xl"><h2 className="section-title">Recorded starting prices in {area.name}</h2><p className="mt-2 text-sm leading-6 text-slate-600">These are published operator rates, not equivalent hourly prices or live quotes. Confirm duration, VAT, fees and availability before booking.</p><ul className="mt-4 divide-y divide-line rounded-xl border border-line bg-white px-4">{priced.map(({ l, price }) => <li key={l.slug} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><Link href={`/listing/${l.slug}`} className="section-link">{l.name}, {l.address.city}</Link><span className="font-semibold">{price}</span></li>)}</ul></section>}
    <section className="mt-9 max-w-3xl"><h2 className="section-title">Before visiting a workshop</h2><p className="mt-3 leading-7 text-slate-700">Check whether your vehicle fits the equipment, whether the operator accepts your type of booking, and whether tools, protective equipment and consumables are included. Distances across {area.name} can be substantial; use the postcode finder for straight-line comparisons and check the actual journey independently.</p><div className="mt-3 flex flex-wrap gap-4"><Link className="section-link" href="/guides">Booking and hire guides</Link><Link className="section-link" href="/methodology">How we verify workspaces</Link>{types.slice(0, 4).map(({ category }) => <Link className="section-link" key={category.slug} href={`/category/${category.slug}`}>{category.name}</Link>)}</div></section>
    <nav className="mt-8" aria-label="Other regional directories"><h2 className="section-title">Other regions</h2><div className="mt-3 flex flex-wrap gap-2">{getIndexableDiscoveryAreas().filter(r => r.area.id !== slug).map(({ area }) => <Link className="btn-secondary" key={area.id} href={`/region/${area.id}`}>{area.name}</Link>)}</div></nav>
  </div>;
}
