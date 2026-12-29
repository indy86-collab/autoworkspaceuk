import { getPublishedGuides } from "@/lib/guides";
import { getLiveListings, getPopulatedCategories, getIndexableDiscoveryAreas } from "@/lib/listings";
import { absoluteUrl } from "@/lib/site";
import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  // Do not manufacture a fresh modification date for unchanged static pages.
  const staticPages = [
    "/",
    "/categories",
    "/workspace-tools",
    "/for-businesses",
    "/about",
    "/guides",
    "/insights",
    "/insights/uk-automotive-workspace-report",
    "/methodology",
    "/privacy",
    "/terms",
  ].map((path) => ({
    url: absoluteUrl(path),
  }));
  const guidePages = getPublishedGuides().map((guide) => ({
    url: absoluteUrl(`/guides/${guide.slug}`),
    lastModified: new Date(`${guide.updated}T00:00:00Z`),
  }));
  const categoryPages = getPopulatedCategories().map((category) => ({
    url: absoluteUrl(`/category/${category.slug}`),
  }));
  const listingPages = getLiveListings().map((listing) => ({
    url: absoluteUrl(`/listing/${listing.slug}`),
    lastModified: new Date(`${listing.last_verified}T00:00:00Z`),
  }));

  const regionPages = getIndexableDiscoveryAreas().map(({ area }) => ({ url: absoluteUrl(`/region/${area.id}`) }));
  return [...staticPages, ...guidePages, ...categoryPages, ...regionPages, ...listingPages];
}
