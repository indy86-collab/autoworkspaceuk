import raw from "@/data/sponsorships.json";
import { getListingBySlug, getPopulatedCategories } from "@/lib/listings";
import { listingMatchesCategory } from "@/lib/categories";

export interface Sponsorship { listingSlug: string; placement: string; startsOn: string; endsOn: string }
function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + "T00:00:00Z");
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function parseSponsorships(value: unknown): Sponsorship[] {
  if (!Array.isArray(value)) throw new Error("Sponsorships must be an array");
  const categories = new Set(getPopulatedCategories().map(category => category.slug));
  const items: Sponsorship[] = [];
  for (const row of value) {
    if (!row || typeof row !== "object") throw new Error("Invalid sponsorship");
    const { listingSlug, placement, startsOn, endsOn } = row;
    if (typeof listingSlug !== "string" || typeof placement !== "string" || !validDate(startsOn) || !validDate(endsOn) || startsOn > endsOn) throw new Error("Invalid sponsorship fields");
    const listing = getListingBySlug(listingSlug);
    if (!listing) throw new Error("Sponsorship must reference a published listing");
    if (placement !== "home" && (!categories.has(placement) || !listingMatchesCategory(listing, placement))) throw new Error("Sponsorship placement must match a published category");
    if (items.some(item => item.placement === placement && startsOn <= item.endsOn && endsOn >= item.startsOn)) throw new Error("Overlapping sponsorships for the same placement");
    items.push({ listingSlug, placement, startsOn, endsOn });
  }
  return items;
}

export function activeSponsorships(rows: Sponsorship[], placement: string, now = new Date()): Sponsorship[] {
  const day = now.toISOString().slice(0, 10);
  return rows.filter(row => row.placement === placement && row.startsOn <= day && day <= row.endsOn);
}

export function getSponsorships(placement: string, now = new Date()) {
  return activeSponsorships(parseSponsorships(raw), placement, now).flatMap(row => {
    const listing = getListingBySlug(row.listingSlug);
    return listing ? [{ campaign: row, listing }] : [];
  });
}
