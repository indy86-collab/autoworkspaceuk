import { buildMetadata } from "@/lib/seo";
import { getDirectoryStats } from "@/lib/listings";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import Link from "next/link";
import { BadgeCheck, Megaphone, Handshake } from "lucide-react";

export const metadata = buildMetadata({ title: "List Your Garage & Promote Your Automotive Business", description: "Free eligible automotive workspace listings and optional sponsored placements for garage, ramp, spray booth and workshop operators.", path: "/for-businesses", index: true });
export default function ForBusinessesPage() {
  const stats = getDirectoryStats();
  return <div className="site-wrap py-8">
    <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "For businesses" }]}/>
    <section className="mt-6 rounded-2xl border border-line bg-white p-6 sm:p-10">
      <div className="max-w-3xl">
        <p className="text-sm font-semibold text-accent">For workspace operators and automotive partners</p>
        <h1 className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">Reach people looking for space to work on their vehicles.</h1>
        <p className="mt-4 max-w-2xl text-lg leading-7 text-slate-600">AutoWorkspace UK helps drivers and mechanics discover hireable ramps, bays, spray booths and workshops. Eligible businesses can be listed for free. Optional commercial promotion is separate from our editorial checks.</p>
        <div className="mt-6 flex flex-wrap gap-3"><Link href="/add-listing" className="btn-primary">Suggest a free listing</Link><Link href="/partner-enquiry" className="btn-secondary">Discuss paid promotion</Link></div>
        <p className="mt-6 text-sm font-semibold text-slate-600">{stats.locationCount} published facilities across {stats.regionCount} region labels · {stats.categoryCount} populated workspace types</p>
      </div>
    </section>
    <section className="mt-8" aria-labelledby="opportunities"><h2 id="opportunities" className="section-title">Ways to work with us</h2><div className="mt-4 grid gap-4 md:grid-cols-3">
      <article className="card flex flex-col p-6"><BadgeCheck className="h-7 w-7 text-accent" aria-hidden/><h3 className="mt-3 text-xl font-bold">Directory listing</h3><p className="mt-2 font-semibold text-accent">Free</p><p className="mt-3 flex-1 leading-7 text-slate-700">A searchable listing with recorded prices, equipment, contact information and links where supported by evidence. Suggest or correct information without paying.</p><Link className="btn-secondary mt-5" href="/add-listing">Add a listing</Link><Link className="section-link mt-3" href="/claim-listing">Claim or update an existing listing</Link></article>
      <article className="card flex flex-col p-6"><Megaphone className="h-7 w-7 text-accent" aria-hidden/><h3 className="mt-3 text-xl font-bold">Sponsored promotion</h3><p className="mt-2 font-semibold text-accent">Pricing by agreement</p><p className="mt-3 flex-1 leading-7 text-slate-700">Request a separate, clearly labelled sponsored placement on relevant directory pages. Availability, duration and fees are agreed before a campaign begins. No guaranteed bookings or ranking uplift.</p><Link className="btn-primary mt-5" href="/partner-enquiry">Request sponsorship details</Link></article>
      <article className="card flex flex-col p-6"><Handshake className="h-7 w-7 text-accent" aria-hidden/><h3 className="mt-3 text-xl font-bold">Referral partnership</h3><p className="mt-2 font-semibold text-accent">Pilot enquiries</p><p className="mt-3 flex-1 leading-7 text-slate-700">Discuss a future referral arrangement for relevant workspace enquiries or a category partnership. No referral fees or forwarding of visitor details are activated by this form.</p><Link className="btn-secondary mt-5" href="/partner-enquiry">Register interest</Link></article>
    </div></section>
    <section className="mt-10 max-w-3xl">
      <h2 className="section-title">How the directory stays independent</h2>
      <ul className="mt-4 space-y-3 leading-7 text-slate-700 list-disc pl-5"><li>Ordinary repair garages do not qualify unless external customers can hire or use workspace or equipment.</li><li>Paying for placement does not buy verification, an endorsement, or higher organic search ranking on the site.</li><li>Prices, booking access, equipment and restrictions must be supported by current evidence.</li><li>Promotions will be labelled and kept separate from organic comparisons and nearest-workspace results.</li></ul>
      <Link href="/methodology" className="section-link mt-4">Read how listings are checked</Link>
    </section>
  </div>;
}
