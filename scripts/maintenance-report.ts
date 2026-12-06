import fs from "node:fs";
import path from "node:path";
import { buildMaintenanceReport, type NamedRecord } from "../src/lib/data-quality";
import { STALE_AFTER_DAYS } from "../src/lib/verification";
import { parseListings } from "../src/lib/validate-listings";

function printGroup(title: string, records: readonly NamedRecord[]): void {
  console.log(`${title}: ${records.length}`);
  for (const record of records) {
    const extra = record.detail ? ` (${record.detail})` : "";
    console.log(`  - ${record.slug} — ${record.name}${extra}`);
  }
}

const rawPath = path.join(process.cwd(), "src/data/listings.json");
const listings = parseListings(JSON.parse(fs.readFileSync(rawPath, "utf8")));
const report = buildMaintenanceReport(listings);

console.log("AutoWorkspace UK maintenance report (internal)");
console.log("==============================================");
console.log("This output is for local review. It is not a public route.");
printGroup("Listings needing address completion", report.addressCompletion);
printGroup("Listings needing first-party verification", report.firstPartyVerification);
printGroup("Listings missing pricing", report.missingPricing);
printGroup(`Listings not checked recently (>${STALE_AFTER_DAYS} days)`, report.notCheckedRecently);
printGroup("Review records potentially ready for promotion", report.reviewReadyForPromotion);

async function checkLiveLinks(): Promise<void> {
  const targets = new Map<string, string[]>();
  for (const listing of listings.filter((record) => record.publish_status === "live")) {
    for (const url of new Set([listing.source_url, listing.website])) {
      if (!url) continue;
      const records = targets.get(url) ?? [];
      targets.set(url, [...records, listing.slug]);
    }
  }

  const entries = [...targets];
  let flagged = 0;
  console.log(`Booking and evidence links checked: ${entries.length}`);
  for (let start = 0; start < entries.length; start += 6) {
    const results = await Promise.all(entries.slice(start, start + 6).map(async ([url, slugs]) => {
      try {
        const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
        await response.body?.cancel();
        if (!response.ok) return `${slugs.join(", ")} — HTTP ${response.status} — ${url}`;
        if (response.redirected) return `${slugs.join(", ")} — redirected — ${url} → ${response.url}`;
      } catch {
        return `${slugs.join(", ")} — unavailable from this check — ${url}`;
      }
      return null;
    }));
    for (const result of results) {
      if (!result) continue;
      flagged += 1;
      console.log(`  - ${result}`);
    }
  }
  console.log(`Links to verify manually: ${flagged}`);
}

console.log("Review unresolved correction submissions in the directory inbox before closing the monthly review.");
if (process.argv.includes("--check-links")) {
  checkLiveLinks().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}
