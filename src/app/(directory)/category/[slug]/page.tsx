import { ComparisonTray } from "@/components/ComparisonControls";
import { getIndexableDiscoveryAreas } from "@/lib/listings";
import { listingInArea } from "@/lib/areas";
import { SponsoredPlacement } from "@/components/SponsoredPlacement";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CategoryIcon } from "@/components/CategoryIcon";
import { JsonLd } from "@/components/JsonLd";
import { ListingGrid } from "@/components/ListingGrid";
import { CategoryComparison } from "@/components/content/CategoryComparison";
import { getCategoryEditorial } from "@/content/category-editorial";
import { getCategory } from "@/lib/categories";
import { breadcrumbJsonLd, faqJsonLd } from "@/lib/json-ld";
import { getGuide } from "@/lib/guides";
import { getListingsByCategory, populatedCategoryParams, publishedCountLabel } from "@/lib/listings";
import { hasPublishedPrice } from "@/lib/ranking";
import { buildMetadata, isIndexableCategory } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamicParams = false;
export const revalidate = 600;

export function generateStaticParams() {
  return populatedCategoryParams();
}

export async function generateMetadata(props: PageProps<"/category/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const category = getCategory(slug);
  const listings = getListingsByCategory(slug);
  if (!category || listings.length === 0) {
    return { title: "Category not found", robots: { index: false, follow: false } };
  }

  return buildMetadata({
    title: category.seoTitle,
    description: category.metaDescription,
    path: `/category/${category.slug}`,
    index: isIndexableCategory(category.slug),
  });
}

export default async function CategoryPage(props: PageProps<"/category/[slug]">) {
  const { slug } = await props.params;
  const category = getCategory(slug);
  const listings = category ? getListingsByCategory(category.slug) : [];

  if (!category || listings.length === 0) {
    notFound();
  }

  const editorial = getCategoryEditorial(category.slug);
  const relatedCategories = (editorial?.relatedCategorySlugs ?? []).flatMap((slug) => {
    const related = getCategory(slug);
    return related && getListingsByCategory(slug).length > 0 ? [related] : [];
  });
  const relatedGuides = (editorial?.relatedGuideSlugs ?? []).flatMap((slug) => {
    const guide = getGuide(slug);
    return guide ? [guide] : [];
  });
  const faqs = [...category.faqs, ...(editorial?.extraFaqs ?? [])];
  const browsePath = `/browse?category=${category.slug}`;
  const areas = getIndexableDiscoveryAreas().map(({ area }) => ({ area, count: listings.filter(l => listingInArea(l, area)).length })).filter(a => a.count > 0);
  const pricedCount = listings.filter((listing) => hasPublishedPrice(listing.pricing)).length;
  const consumerCount = listings.filter((listing) => listing.audience.includes("consumer")).length;

  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Categories", path: "/categories" },
    { name: category.name, path: `/category/${category.slug}` },
  ];

  return (
    <div className="site-wrap py-8">
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
      <JsonLd data={faqJsonLd(faqs)} />
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Categories", href: "/categories" },
          { label: category.name },
        ]}
      />
      <header className="mt-5 rounded-2xl border border-line bg-white p-5 sm:p-8">
        <div className="flex items-start gap-3.5">
          <span className="category-tile-icon mt-1"><CategoryIcon name={category.icon} /></span>
          <div>
            <h1 className="max-w-3xl font-display text-3xl font-bold tracking-tight text-navy sm:text-4xl">{category.name}</h1>
            <p className="mt-2 text-sm font-semibold text-accent">{publishedCountLabel(listings)}</p>
          </div>
        </div>
        <div className="mt-4 max-w-3xl space-y-3 leading-7 text-slate-700">
          {category.introduction.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </header>
      <nav aria-label="Filter these listings" className="mt-4 flex flex-wrap gap-2">
        <Link href={browsePath} className="btn-secondary">
          Filter by location or equipment
        </Link>
        {pricedCount > 0 && pricedCount < listings.length ? (
          <Link href={`${browsePath}&price=listed`} className="btn-secondary">
            With published prices ({pricedCount})
          </Link>
        ) : null}
        {consumerCount > 0 && consumerCount < listings.length ? (
          <Link href={`${browsePath}&audience=consumer`} className="btn-secondary">
            Open to private customers ({consumerCount})
          </Link>
        ) : null}
      </nav>
      <div className="mt-5 flex flex-wrap gap-2"><Link href={`${browsePath}&nearby=1`} className="btn-secondary">Find nearest workspace</Link><Link href="/workspace-tools#compare" className="btn-secondary">Compare selected workspaces</Link><Link href="/workspace-tools#calculator" className="btn-secondary">Estimate ramp hire cost</Link></div>
      <SponsoredPlacement placement={category.slug}/>
      <CategoryComparison slug={category.slug} listings={listings} />
      <ComparisonTray />
      {areas.length > 0 && <nav className="mt-6" aria-label="Regional workshop directories"><h2 className="text-lg font-bold">Explore by region</h2><div className="mt-3 flex flex-wrap gap-2">{areas.map(({ area, count }) => <Link className="btn-secondary" key={area.id} href={`/region/${area.id}`}>{area.name} ({count})</Link>)}</div></nav>}
      <div id="workspace-listings" className="mt-8 scroll-mt-24">
        <ListingGrid listings={listings} />
      </div>
      {editorial ? (
        <div className="mt-12 max-w-3xl space-y-10">
          <section>
            <h2 className="text-xl font-semibold text-navy">Typical uses</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 leading-7 text-slate-700">
              {editorial.typicalUses.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="text-xl font-semibold text-navy">What facilities may include</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 leading-7 text-slate-700">
              {editorial.mayInclude.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="text-xl font-semibold text-navy">What to check before booking</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 leading-7 text-slate-700">
              {editorial.beforeBooking.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
          {relatedCategories.length > 0 ? (
            <section>
              <h2 className="text-xl font-semibold text-navy">Related categories</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {relatedCategories.map((related) => (
                  <li key={related.slug}>
                    <Link
                      href={`/category/${related.slug}`}
                      className="inline-flex rounded-full border border-slate-200 px-3 py-1.5 text-sm font-medium text-navy hover:border-blue-200 hover:bg-blue-50"
                    >
                      {related.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {relatedGuides.length > 0 ? (
            <section>
              <h2 className="text-xl font-semibold text-navy">Guides</h2>
              <ul className="mt-3 space-y-2">
                {relatedGuides.map((guide) => (
                  <li key={guide.slug}>
                    <Link href={`/guides/${guide.slug}`} className="font-semibold text-blue-700 hover:text-blue-800">
                      {guide.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}
      <section className="mt-12 max-w-3xl">
        <h2 className="text-xl font-semibold text-navy">Questions about {category.name}</h2>
        <div className="mt-4 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
          {faqs.map((faq) => (
            <details key={faq.question} className="px-5 py-4">
              <summary className="cursor-pointer font-medium text-navy">{faq.question}</summary>
              <p className="mt-2 text-sm leading-6 text-slate-700">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
