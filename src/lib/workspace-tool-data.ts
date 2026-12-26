import { getLiveListings, getPopulatedCategories } from "@/lib/listings";
import { publicCategoriesForListing } from "@/lib/categories";
import { cardPriceLabel, formatPlace, primaryCategoryName, publicPriceSummary } from "@/lib/public-listing";
import { displayEquipmentList } from "@/lib/equipment";
import { activeListingNotice } from "@/lib/listing-notices";
import { hireOptions, type HireOption } from "@/lib/workspace-tools";

export interface ToolListing {
  slug: string;
  name: string;
  place: string;
  category: string;
  categories: string[];
  audience: string;
  price: string;
  priceTerms: string | null;
  options: HireOption[];
  vatExcluded: boolean | null;
  notice: string | null;
  equipment: string[];
  limitations: string[];
  capacity: string | null;
  checked: string;
}
export function getToolData(): { listings: ToolListing[]; categories: { slug: string; name: string }[] } {
  return {
    listings: getLiveListings().map(listing => ({
      slug: listing.slug, name: listing.name, place: formatPlace(listing),
      category: primaryCategoryName(listing), categories: publicCategoriesForListing(listing).map(c => c.slug),
      audience: listing.audience.map(a => a === "consumer" ? "Private customers" : "Trade").join(" and "),
      price: cardPriceLabel(listing.pricing) ?? "Ask operator",
      priceTerms: publicPriceSummary(listing.pricing.summary),
      options: hireOptions(listing.pricing, listing.slug), vatExcluded: listing.pricing.vat_excluded ?? null,
      notice: activeListingNotice(listing.slug),
      equipment: [...displayEquipmentList(listing.equipment)], limitations: listing.restrictions ?? [],
      capacity: listing.vehicle_capacity ?? null, checked: listing.last_verified,
    })).sort((a, b) => a.name.localeCompare(b.name, "en-GB")),
    categories: getPopulatedCategories().map(({ slug, name }) => ({ slug, name })),
  };
}
