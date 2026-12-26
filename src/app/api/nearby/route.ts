import { getLiveListings } from "@/lib/listings";
import { normalisePostcode, parseCoordinates, rankDistances, type Coordinates } from "@/lib/workspace-tools";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
const SERVICE = "https://api.postcodes.io";
const headers = { "Cache-Control": "no-store" };
let facilityCache: { expires: number; locations: Map<string, Coordinates | null> } | undefined;
let facilitiesPending: Promise<Map<string, Coordinates | null>> | undefined;

async function loadFacilityCoordinates(postcodes: string[]): Promise<Map<string, Coordinates | null>> {
  if (facilityCache && facilityCache.expires > Date.now() && postcodes.every(code => facilityCache?.locations.has(code))) return facilityCache.locations;
  if (facilitiesPending) return facilitiesPending;
  facilitiesPending = (async () => {
    const locations = new Map<string, Coordinates | null>();
    for (let offset = 0; offset < postcodes.length; offset += 100) {
      const response = await fetch(SERVICE + "/postcodes", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ postcodes: postcodes.slice(offset, offset + 100) }),
        cache: "no-store",
        signal: AbortSignal.timeout(6000),
      });
      if (!response.ok) throw new Error("Facility lookup unavailable");
      const payload: unknown = await response.json();
      const values = payload && typeof payload === "object" && "result" in payload ? payload.result : null;
      if (!Array.isArray(values)) throw new Error("Invalid postcode lookup");
      for (const item of values) {
        const code = typeof item?.query === "string" ? normalisePostcode(item.query) : null;
        if (code && postcodes.includes(code)) locations.set(code, parseCoordinates(item.result));
      }
    }
    if (!postcodes.every(code => locations.has(code))) throw new Error("Incomplete postcode lookup");
    facilityCache = { expires: Date.now() + 24 * 60 * 60 * 1000, locations };
    return locations;
  })();
  try { return await facilitiesPending; } finally { facilitiesPending = undefined; }
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return NextResponse.json({ error: "Invalid origin." }, { status: 403, headers });
  if (!request.headers.get("content-type")?.includes("application/json")) return NextResponse.json({ error: "Expected JSON." }, { status: 415, headers });
  const reader = request.body?.getReader();
  let postcode: string | null = null;
  try {
    if (!reader) throw new Error("No body");
    const chunks: Uint8Array[] = [];
    let length = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 256) { await reader.cancel(); return NextResponse.json({ error: "Request too large." }, { status: 413, headers }); }
      chunks.push(value);
    }
    const body = JSON.parse(new TextDecoder().decode(Buffer.concat(chunks)));
    if (typeof body?.postcode === "string") postcode = normalisePostcode(body.postcode);
  } catch { return NextResponse.json({ error: "Enter a valid full UK postcode." }, { status: 400, headers }); }
  if (!postcode) return NextResponse.json({ error: "Enter a valid full UK postcode." }, { status: 400, headers });

  try {
    // Visitor lookup is never cached or included in analytics.
    const response = await fetch(SERVICE + "/postcodes/" + encodeURIComponent(postcode), {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (response.status === 404) return NextResponse.json({ error: "Postcode not found. Check the full postcode." }, { status: 404, headers });
    if (!response.ok) throw new Error("Lookup unavailable");
    const data = await response.json();
    const originCoordinates = parseCoordinates(data.result);
    if (!originCoordinates) throw new Error("Coordinates unavailable");
    const listings = getLiveListings().map(listing => ({ slug: listing.slug, postcode: listing.address.postcode ? normalisePostcode(listing.address.postcode) : null }));
    const codes = [...new Set(listings.flatMap(listing => listing.postcode ? [listing.postcode] : []))];
    const locations = await loadFacilityCoordinates(codes);
    const ranked = rankDistances(originCoordinates, listings.map(listing => ({ slug: listing.slug, coordinates: listing.postcode ? locations.get(listing.postcode) ?? null : null })));
    return NextResponse.json(ranked, { headers });
  } catch {
    return NextResponse.json({ error: "Distance search is temporarily unavailable. You can still browse by town or region." }, { status: 503, headers });
  }
}
