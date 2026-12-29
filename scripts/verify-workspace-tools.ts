import { nearbyDestination } from "../src/lib/nearby-navigation";
import { sanitiseComparison } from "../src/lib/comparison";
import { activeListingNotice } from "../src/lib/listing-notices";
import assert from "node:assert/strict";
import { normalisePostcode, parseCoordinates, rankDistances, distanceMiles, hireOptions, estimateHire } from "../src/lib/workspace-tools";
import { getToolData } from "../src/lib/workspace-tool-data";
import { getLiveListings, getStoredListings } from "../src/lib/listings";
import { parseDirectoryRequest, requestEmailSubject, requestEmailText, safeReturnPath } from "../src/lib/directory-request";
import { parseSponsorships, activeSponsorships } from "../src/lib/sponsorships";
import rawSponsorships from "../src/data/sponsorships.json";
import { POST } from "../src/app/api/nearby/route";

async function main() {
  const destination = nearbyDestination(new URLSearchParams("location=SW1A+1AA&category=rent-a-ramp&audience=consumer&price=listed&area=midlands&equipment=tools&sort=price"));
  assert.equal(destination.postcode, "SW1A 1AA");
  assert.equal(destination.href, "/browse?category=rent-a-ramp&audience=consumer&price=listed&equipment=tools&nearby=1");
  assert.equal(nearbyDestination(new URLSearchParams("location=London")).href, "/browse?location=London");
  assert.deepEqual(sanitiseComparison(["pit-start", "pit-start", "<script>", "one", "two", "three"]), ["pit-start", "one", "two"]);
  assert.equal(normalisePostcode("sw1a1aa"), "SW1A 1AA");
  assert.equal(normalisePostcode("AB12"), null);
  assert.equal(normalisePostcode("<script>"), null);
  const london = { latitude: 51.5, longitude: -0.1 };
  const cardiff = { latitude: 51.48, longitude: -3.18 };
  assert.equal(distanceMiles(london, london), 0);
  assert.ok(Math.abs(distanceMiles(london, cardiff) - 132.5) < 5);
  assert.equal(parseCoordinates({ latitude: null, longitude: 0 }), null);
  assert.equal(parseCoordinates({ latitude: 100, longitude: 0 }), null);
  assert.equal(parseCoordinates(london)?.latitude, 51.5);
  const ranked = rankDistances(london, [
    { slug: "far", coordinates: cardiff }, { slug: "near", coordinates: london }, { slug: "unknown", coordinates: null },
  ]);
  assert.deepEqual(ranked.results.map(row => row.slug), ["near", "far"]);
  assert.deepEqual(ranked.unlocated, ["unknown"]);
  const options = hireOptions({ hourly_from_gbp: 25.5, day_from_gbp: 150, summary: "£40 package" }, "atc-autocare-liverpool");
  assert.equal(estimateHire(options[0], 3, 5.15), 81.65);
  assert.equal(estimateHire(options[1], 2, 0), null);
  assert.equal(estimateHire(options[0], -1, 0), null);
  assert.equal(estimateHire(options[0], 1.5, 0), null);
  assert.equal(estimateHire(options[0], 1, -1), null);
  assert.equal(hireOptions({ summary: "£40 for two hours" }).length, 0);
  const data = getToolData();
  assert.equal(data.listings.length, getLiveListings().length);
  const vdr = data.listings.find(l => l.slug === "vdr-auto-dundee")!;
  assert.equal(estimateHire(vdr.options[0], 2, 0), 55);
  assert.equal(estimateHire(vdr.options[0], 3, 0), 80);
  assert.equal(estimateHire(vdr.options[0], 4, 0), null);
  assert.equal(estimateHire(vdr.options[1], 1, 0), 90);
  assert.equal(estimateHire(data.listings.find(l => l.slug === "borders-ramp-hire")!.options[0], 1, 0), null);
  assert.equal(estimateHire(data.listings.find(l => l.slug === "this-is-your-garage-culham")!.options[0], 2, 0), 78);
  assert.ok(activeListingNotice("vdr-auto-dundee", new Date("2026-12-26")));
  assert.equal(activeListingNotice("vdr-auto-dundee", new Date("2027-01-11")), null);
  const excluded = new Set(getStoredListings().filter(l => l.publish_status !== "live").map(l => l.slug));
  assert.ok(data.listings.every(row => !excluded.has(row.slug) && !("notes" in row)));
  const fields = { businessName: "Example Test Business", contactName: "Test contact", contactEmail: "test@example.invalid", website: "https://example.invalid", phone: "", interest: "sponsored_listing", details: "Synthetic commercial enquiry", contactConsent: true };
  const parsed = parseDirectoryRequest("commercial_enquiry", fields);
  assert.ok(parsed.ok);
  if (!parsed.ok) throw new Error("Invalid test enquiry");
  assert.match(requestEmailSubject(parsed.request), /Commercial enquiry/);
  assert.match(requestEmailText(parsed.request), /no payment or placement agreed/);
  assert.equal(parseDirectoryRequest("commercial_enquiry", { ...fields, contactConsent: false }).ok, false);
  assert.equal(parseDirectoryRequest("commercial_enquiry", { ...fields, interest: "other\nheader" }).ok, false);
  assert.equal(parseDirectoryRequest("commercial_enquiry", { ...fields, contactEmail: "bad" }).ok, false);
  assert.equal(safeReturnPath("/partner-enquiry", "/add-listing"), "/partner-enquiry");
  assert.equal(safeReturnPath("https://evil.invalid/pay", "/add-listing"), "/add-listing");
  const first = getLiveListings()[0];
  const campaign = { listingSlug: first.slug, placement: "home", startsOn: "2026-12-01", endsOn: "2026-12-31" };
  parseSponsorships(rawSponsorships);
  assert.equal(activeSponsorships(parseSponsorships([campaign]), "home", new Date("2026-12-26")).length, 1);
  assert.equal(activeSponsorships([campaign], "home", new Date("2027-01-01")).length, 0);
  assert.throws(() => parseSponsorships([campaign, campaign]), /Overlapping/);
  assert.throws(() => parseSponsorships([{ ...campaign, listingSlug: "not-live" }]), /published listing/);
  assert.throws(() => parseSponsorships([{ ...campaign, endsOn: "2026-02-30" }]), /Invalid/);

  // Test the route without contacting the external lookup service or sending email.
  const fetchOriginal = globalThis.fetch;
  let visitorCalls = 0;
  let bulkCalls = 0;
  globalThis.fetch = (async (url, init) => {
    const address = String(url);
    if (address.endsWith("/postcodes") && init?.method === "POST") {
      bulkCalls++;
      const body = JSON.parse(String(init.body));
      assert.ok(body.postcodes.length <= 100);
      return Response.json({ result: body.postcodes.map((code: string, index: number) => ({ query: code, result: index === 0 ? null : { latitude: 51.3 + index * .01, longitude: -.1 } })) });
    }
    assert.equal(address, "https://api.postcodes.io/postcodes/" + encodeURIComponent("SW1A 1AA"));
    visitorCalls++;
    assert.equal(init?.cache, "no-store");
    return Response.json({ result: london });
  }) as typeof fetch;
  try {
    const request = (postcode: string, origin = "https://www.autoworkspace.uk") => new Request("https://www.autoworkspace.uk/api/nearby", { method: "POST", headers: { "Content-Type": "application/json", Origin: origin }, body: JSON.stringify({ postcode }) });
    assert.equal((await POST(request("invalid"))).status, 400);
    assert.equal((await POST(request("SW1A 1AA", "https://unrelated.invalid"))).status, 403);
    assert.equal((await POST(request("x".repeat(300)))).status, 413);
    const response = await POST(request("SW1A 1AA"));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    const result = await response.json();
    assert.ok(result.results.length > 0);
    assert.ok(result.unlocated.length > 0);
    assert.equal(result.results.length + result.unlocated.length, getLiveListings().length);
    assert.ok(result.results.every((row: { slug: string }) => !excluded.has(row.slug)));
    assert.ok(!JSON.stringify(result).includes("SW1A 1AA"));
    await POST(request("SW1A 1AA"));
    assert.equal(visitorCalls, 2);
    assert.equal(bulkCalls, 1);
    globalThis.fetch = (() => Promise.reject(new Error("offline"))) as typeof fetch;
    assert.equal((await POST(request("SW1A 1AA"))).status, 503);
  } finally { globalThis.fetch = fetchOriginal; }
  console.log("Workspace tools, sponsorship guardrails, commercial enquiry and mocked postcode API: passed");
}

main().catch(error => { console.error(error); process.exitCode = 1; });
