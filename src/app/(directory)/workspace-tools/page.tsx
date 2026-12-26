import { WorkspaceTools } from "@/components/WorkspaceTools";
import { getToolData } from "@/lib/workspace-tool-data";
import { buildMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import Link from "next/link";

export const revalidate = 600;

export const metadata = buildMetadata({
  title: "Nearest DIY Garage Finder, Comparison & Ramp Hire Calculator",
  description: "Find automotive workspace by postcode and straight-line distance, compare published garage equipment and prices, and estimate a ramp hire session from recorded operator rates.",
  path: "/workspace-tools", index: true,
});

export default function WorkspaceToolsPage() {
  const data = getToolData();
  return (
    <div className="site-wrap py-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Workspace tools" }]} />
      <header className="mt-6 max-w-3xl">
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">Find and compare a workspace</h1>
        <p className="mt-4 leading-7 text-slate-600">Search {data.listings.length} published UK workspaces, shortlist facilities and estimate the cost of a hire session using their recorded starting prices.</p>
        <nav aria-label="Workspace tools" className="mt-5 flex flex-wrap gap-2">
          <a className="btn-secondary" href="#nearest">Nearest workspace</a>
          <a className="btn-secondary" href="#compare">Compare workspaces</a>
          <a className="btn-secondary" href="#calculator">Cost calculator</a>
        </nav>
      </header>
      <WorkspaceTools {...data} />
      <section className="mt-10 max-w-3xl">
        <h2 className="section-title">About these tools</h2>
        <p className="mt-3 leading-7 text-slate-700">Distances use UK postcode coordinates from Postcodes.io and are straight-line estimates, not journey lengths. Prices are recorded starting rates, not quotes. The directory does not include every workspace in the UK. Confirm access, the assigned lift, restrictions, total price and current availability with the operator.</p>
        <p className="mt-3 text-sm"><Link className="section-link" href="/methodology">How the directory verifies listings</Link></p>
      </section>
    </div>
  );
}
