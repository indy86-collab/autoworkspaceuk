import { CommercialEnquiryForm } from "@/components/CommercialEnquiryForm";
import { SubmissionError } from "@/components/forms/SubmissionConfirmation";
import { buildMetadata } from "@/lib/seo";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const metadata = buildMetadata({ title: "Commercial partnership enquiry", description: "Enquire about a sponsored workspace listing, category sponsorship or referral pilot.", path: "/partner-enquiry", index: false, follow: true });
export default async function PartnerEnquiryPage(props: PageProps<"/partner-enquiry">) {
  const search = await props.searchParams;
  return <div className="site-wrap py-8"><Link href="/for-businesses" className="section-link">For businesses</Link><h1 className="mt-4 text-3xl font-bold sm:text-4xl">Discuss a commercial partnership</h1><p className="mt-3 max-w-2xl leading-7 text-slate-600">Tell us what you offer. We can review sponsorship and referral opportunities. This is an enquiry, not a purchase.</p><div className="mt-6 max-w-2xl space-y-4">{search.received === "1" ? <div role="status" className="card space-y-3 p-6"><h2 className="section-title">Partnership enquiry received</h2><p>We will review your enquiry. No payment or commercial placement has been agreed.</p>{search.dev === "1" && <p className="text-sm text-orange-800">Development only: the submission was validated but not emailed.</p>}<Link href="/for-businesses" className="section-link">Back to business opportunities</Link></div> : <><SubmissionError code={typeof search.error === "string" ? search.error : undefined}/><CommercialEnquiryForm startedAt={new Date().toISOString()}/></>}</div></div>;
}
