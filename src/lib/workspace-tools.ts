import type { ListingPricing } from "@/lib/types";

export interface Coordinates { latitude: number; longitude: number }
export interface DistanceResult extends Coordinates { slug: string; miles: number }
export interface NearbyResponse { results: DistanceResult[]; unlocated: string[] }

export function normalisePostcode(value: string): string | null {
  const compact = value.trim().toUpperCase().replace(/\s+/g, "");
  if (!/^(?:GIR0AA|[A-Z]{1,2}[0-9][A-Z0-9]?[0-9][A-Z]{2})$/.test(compact)) return null;
  return compact.slice(0, -3) + " " + compact.slice(-3);
}

export function parseCoordinates(value: unknown): Coordinates | null {
  if (!value || typeof value !== "object") return null;
  const { latitude, longitude } = value as Partial<Coordinates>;
  if (typeof latitude !== "number" || typeof longitude !== "number" ||
      !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      latitude < 49 || latitude > 61 || longitude < -9 || longitude > 2.5) return null;
  return { latitude, longitude };
}

export function distanceMiles(a: Coordinates, b: Coordinates): number {
  const rad = (n: number) => n * Math.PI / 180;
  const lat = rad(b.latitude - a.latitude);
  const lon = rad(b.longitude - a.longitude);
  const h = Math.sin(lat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(lon / 2) ** 2;
  return 3958.7613 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))));
}

export function rankDistances(origin: Coordinates, listings: readonly { slug: string; coordinates: Coordinates | null }[]): NearbyResponse {
  const results: DistanceResult[] = [];
  const unlocated: string[] = [];
  for (const listing of listings) {
    if (!listing.coordinates) { unlocated.push(listing.slug); continue; }
    results.push({ slug: listing.slug, ...listing.coordinates, miles: distanceMiles(origin, listing.coordinates) });
  }
  results.sort((a, b) => a.miles - b.miles || a.slug.localeCompare(b.slug));
  return { results, unlocated };
}

export type HirePeriod = "hourly" | "half_day" | "day";
export interface HireOption { period: HirePeriod; label: string; amount: number; unit: string; minQuantity: number; maxQuantity: number; additionalUnitAmount?: number; mandatoryFee?: number }

export function hireOptions(pricing: ListingPricing, slug = ""): HireOption[] {
  const options = [
    { period: "hourly", label: "Hourly starting rate", amount: pricing.hourly_from_gbp, unit: "hour" },
    { period: "half_day", label: "Half-day starting rate", amount: pricing.half_day_from_gbp, unit: "half-day session" },
    { period: "day", label: "Day starting rate", amount: pricing.day_from_gbp, unit: "day" },
  ] as const;
  // Only extend hourly estimates where the recorded offer supports a per-hour rate.
  const hourlyLimits: Record<string, number> = {
    "atc-autocare-liverpool": 5, "east-coast-cars-hoveton": 8,
    "dba-self-service-garage-bognor": 3, "rent-a-ramp-cumbria": 6,
    "borders-ramp-hire": 3, "ramp-hire-services-louth": 3,
    "this-is-your-garage-culham": 8, "ramp2rent-chesham": 3,
    "vdr-auto-dundee": 3, "mells-auto-repairs-frome": 8,
  };
  return options.flatMap(({ amount, ...option }): HireOption[] => {
    if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) return [];
    const hourly = option.period === "hourly";
    return [{ ...option, amount,
      minQuantity: hourly && slug === "borders-ramp-hire" ? 2 : 1,
      maxQuantity: hourly ? hourlyLimits[slug] ?? 1 : 1,
      ...(hourly && slug === "vdr-auto-dundee" ? { additionalUnitAmount: 25 } : {}),
      ...(hourly && slug === "this-is-your-garage-culham" ? { mandatoryFee: 6 } : {}),
    }];
  });
}

/** Calculate in pennies without inferring session lengths, VAT rates or unknown extras. */
export function estimateHire(option: HireOption, quantity: number, extras: number): number | null {
  if (!Number.isInteger(quantity) || quantity < option.minQuantity || quantity > option.maxQuantity || !Number.isFinite(extras) || extras < 0 || extras > 10000) return null;
  return (Math.round(option.amount * 100) + Math.round((option.additionalUnitAmount ?? option.amount) * 100) * (quantity - 1) + Math.round((option.mandatoryFee ?? 0) * 100) + Math.round(extras * 100)) / 100;
}
