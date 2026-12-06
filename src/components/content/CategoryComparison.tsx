import Link from "next/link";
import { displayEquipmentList } from "@/lib/equipment";
import { audienceLabel, priceRows } from "@/lib/format";
import { formatPlace, orderedAudience, publicPriceSummary } from "@/lib/public-listing";
import type { Listing } from "@/lib/types";

type ComparisonField = "rates" | "equipment" | "access" | "conditions" | "lift" | "operation" | "fit" | "booth";

const fieldLabels: Record<ComparisonField, string> = {
  rates: "Hire rates",
  equipment: "Equipment listed",
  access: "Who can book",
  conditions: "Booking conditions",
  lift: "Lift type and capacity",
  operation: "Who operates the lift",
  fit: "Vehicle fit",
  booth: "Preparation and supervision",
};

const comparisons: Record<string, { title: string; description: string; fields: ComparisonField[] }> = {
  "rent-a-ramp": {
    title: "Compare ramp sessions",
    description: "Check the booking length, equipment, minimum hire and any extra charges before comparing two rates.",
    fields: ["rates", "equipment", "conditions"],
  },
  "self-service-garage": {
    title: "Compare garages for working on your own car",
    description: "Check who can book, which tools the garage lists and whether you need to bring anything.",
    fields: ["access", "equipment", "conditions"],
  },
  "vehicle-lift-hire": {
    title: "Compare lifts by type and capacity",
    description: "Choose a lift that suits the vehicle and the work. Confirm the assigned bay and who operates the lift before booking.",
    fields: ["lift", "operation", "access"],
  },
  "spray-booth-hire": {
    title: "Compare paint-booth access",
    description: "Check the vehicle clearance, preparation space and whether the operator supervises the session.",
    fields: ["fit", "booth", "access"],
  },
  "automotive-workshop-hire": {
    title: "Compare workshop hire",
    description: "Check whether the hire is available to your group and which equipment the operator lists.",
    fields: ["access", "equipment", "conditions"],
  },
  "garage-bay-hire": {
    title: "Compare garage bays",
    description: "Check the equipment attached to the bay and whether you can book as a private customer.",
    fields: ["equipment", "access", "conditions"],
  },
  "detailing-bay-hire": {
    title: "Compare detailing bay bookings",
    description: "Check session lengths, products and whether the operator allows the vehicle to stay overnight.",
    fields: ["rates", "equipment", "conditions"],
  },
  "hgv-workshop-hire": {
    title: "Compare commercial workshop access",
    description: "Give the operator your vehicle dimensions and confirm which bay and equipment are suitable.",
    fields: ["lift", "access", "conditions"],
  },
};

const boothSetup: Record<string, string> = {
  "ufixit-worcester": "Supervised and unsupervised sessions offered. Prep bay booked separately.",
  "dream-machine-workshop-bidford": "Workshop time for preparation is booked separately. Ask about supervision.",
  "a-team-automotive-chessington": "Prep space and private bay listed. Ask whether the session is supervised.",
  "spray-masters-derby": "Managed session with prep equipment, project approval, induction and a competence assessment.",
  "sr-nicholls-swinton": "SprayBake booth with baking. Ask about prep space and supervision.",
  "auto-paint-supplies-rainford": "Heated booth on a day session. Ask about prep space and supervision.",
};

const liftEquipment = /\b(?:lifts?|ramps?|vehicle hoist)\b/i;

const liftOperation: Record<string, string> = {
  "vdr-auto-dundee": "Garage staff operate the lift.",
  "auto-barn-lovedean": "Staff place the vehicle and demonstrate the lift. Confirm who operates it during the session.",
  "east-coast-cars-hoveton": "Staff assess and position the vehicle. Confirm who operates the lift during the session.",
};

function hireRates(listing: Listing): string {
  const summary = publicPriceSummary(listing.pricing.summary);
  // The supplier's rate description preserves package lengths, fees and VAT terms.
  if (summary?.includes("£")) return summary;
  const rows = priceRows(listing.pricing);
  return rows.length > 0
    ? rows.map(({ label, value }) => `${label}: ${value}`).join(" · ")
    : "Ask the operator for rates.";
}

function detailsFor(field: ComparisonField, listing: Listing): string {
  const equipment = displayEquipmentList(listing.equipment);
  switch (field) {
    case "rates":
      return hireRates(listing);
    case "access":
      return orderedAudience(listing.audience).map(audienceLabel).join(" and ") || "Ask who can book.";
    case "equipment":
      return equipment.slice(0, 4).join(", ") || "Ask which equipment is available.";
    case "conditions":
      return listing.restrictions?.join(" · ") || "Confirm booking conditions with the operator.";
    case "lift": {
      const lifts = listing.equipment.filter((item) => liftEquipment.test(item));
      return [
        lifts.join(", ") || "Lift type not recorded",
        listing.vehicle_capacity || "Confirm the capacity of the assigned lift",
      ].join(" · ");
    }
    case "operation":
      return liftOperation[listing.slug] || "Ask who operates the lift.";
    case "fit":
      return listing.vehicle_capacity
        || listing.equipment.find((item) => /\d\s*m\b.*\bbooth\b/i.test(item))
        || listing.restrictions?.find((item) => /(?:high-top|vehicle dimensions)/i.test(item))
        || "Ask for the booth and door dimensions.";
    case "booth":
      return boothSetup[listing.slug] || "Ask about a prep bay and supervision.";
  }
}

export function CategoryComparison({ slug, listings }: { slug: string; listings: readonly Listing[] }) {
  const comparison = comparisons[slug];
  if (!comparison || listings.length === 0) return null;

  const showPricingStudy = slug === "rent-a-ramp" || slug === "self-service-garage" || slug === "vehicle-lift-hire";

  return (
    <section aria-labelledby="facility-comparison" className="mt-8 rounded-2xl border border-line bg-white">
      <div className="p-4 sm:p-6">
        <h2 id="facility-comparison" className="section-title">{comparison.title}</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">{comparison.description}</p>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
          <a href="#workspace-listings" className="section-link">Jump to listing cards</a>
          {showPricingStudy ? (
            <Link href="/guides/cost-to-rent-a-vehicle-ramp" className="section-link">See the UK ramp hire pricing study</Link>
          ) : null}
        </div>
      </div>
      <div aria-hidden="true" className="hidden grid-cols-4 gap-4 border-y border-line bg-paper px-6 py-3 text-sm font-semibold text-navy lg:grid">
        <span>Workspace</span>
        {comparison.fields.map((field) => <span key={field}>{fieldLabels[field]}</span>)}
      </div>
      <ul className="divide-y divide-line border-t border-line lg:border-t-0">
        {listings.map((listing) => (
          <li key={listing.slug} className="grid gap-3 p-4 sm:px-6 lg:grid-cols-4 lg:gap-4">
            <div>
              <Link href={`/listing/${listing.slug}`} className="font-semibold text-blue-700 hover:underline">
                {listing.name}
              </Link>
              <p className="mt-1 text-sm text-slate-600">{formatPlace(listing)}</p>
            </div>
            <dl className="grid gap-3 text-sm leading-6 text-slate-700 sm:grid-cols-3 lg:col-span-3 lg:gap-4">
              {comparison.fields.map((field) => (
                <div key={field}>
                  <dt className="text-sm font-semibold text-navy lg:sr-only">{fieldLabels[field]}</dt>
                  <dd>{detailsFor(field, listing)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </section>
  );
}
