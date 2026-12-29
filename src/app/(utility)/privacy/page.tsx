import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { formspreeFormId } from "@/lib/email";
import { breadcrumbJsonLd } from "@/lib/json-ld";
import { buildMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = buildMetadata({
  title: "Privacy",
  description:
    "What AutoWorkspace UK collects from listing, report, claim and commercial enquiry forms, why it is collected, and that submitted contact details are not published automatically.",
  path: "/privacy",
  index: true,
});

export default function PrivacyPage() {
  const formspree = Boolean(formspreeFormId());
  const formProvider = formspree
    ? { name: "Formspree", privacyUrl: "https://formspree.io/legal/privacy-policy/" }
    : { name: "FormSubmit", privacyUrl: "https://formsubmit.co/privacy.pdf" };
  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Privacy", path: "/privacy" },
  ];

  return (
    <div className="site-wrap py-8">
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Privacy" }]} />
      <article className="mt-6 max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight text-navy sm:text-4xl">Privacy</h1>
        <div className="mt-6 space-y-4 leading-7 text-slate-700">
          <p>
            {siteConfig.name} is a public directory of automotive workspace for hire. This page describes the information the site currently collects and how it is used.
          </p>
          <p>
            There is no account system. You do not sign in, and the site does not ask you to create a profile.
          </p>

          <h2 className="pt-4 text-xl font-semibold text-navy">What you may submit</h2>
          <p>
            The{" "}
            <Link href="/add-listing" className="font-semibold text-blue-700 hover:text-blue-800">
              add a listing
            </Link>
            ,{" "}
            <Link href="/report" className="font-semibold text-blue-700 hover:text-blue-800">
              report incorrect information
            </Link>
            , and{" "}
            <Link href="/claim-listing" className="font-semibold text-blue-700 hover:text-blue-800">
              claim or update a listing
            </Link>{" "}
            forms, alongside our <Link href="/partner-enquiry" className="font-semibold text-blue-700 hover:text-blue-800">commercial enquiry form</Link>, may collect a name, email address, phone number, business details, a description of workspace or a requested correction, and a URL you provide as evidence.
          </p>

          <h2 className="pt-4 text-xl font-semibold text-navy">Why we collect it</h2>
          <p>
            We collect that information so we can review a suggested listing, a correction, a claim, or a requested commercial partnership. We use commercial contact details to reply to that enquiry; submitting it does not subscribe you to marketing. {formProvider.name}{" "}
            processes the submission and forwards it to our review inbox.{" "}
            <a className="font-semibold text-blue-700 hover:underline" href={formProvider.privacyUrl}>
              {formProvider.name} privacy policy
            </a>
          </p>
          <p>
            Submissions are reviewed by a person before anything is published. Submitted contact information is not automatically added to a listing or shown on the public site. A listing is updated only if we can verify the change against published evidence or direct operator confirmation.
          </p>

          <h2 className="pt-4 text-xl font-semibold text-navy">How long we keep submissions</h2>
          <p>
            {formspree ? "Formspree stores submissions in its dashboard. " : "FormSubmit says it retains submissions for 30 days. "}
            In our inbox, we keep submissions for as long as
            needed to review them and, where relevant, to update or decline a listing or respond to a partnership request.
          </p>

          <h2 className="pt-4 text-xl font-semibold text-navy">Published directory information</h2>
          <p>
            Published listings contain business information researched from public sources: a business name, a place, contact details where they were found, prices, and equipment. They are not personal accounts. A phone number or email on a listing is the business contact that was recorded.
          </p>
          <p>
            We use Vercel Web Analytics to understand aggregated activity such as page views, browser and device type, country, and referring pages. Vercel states that Web Analytics stores anonymised data and does not use cookies. On listing pages, we count clicks on call, email, booking and operator website links. The click details contain only the public listing identifier and the type of link, not the destination. We do not send names, email addresses, phone numbers, or form contents to analytics.
          </p>
          <p>
            You can read more in Vercel&apos;s{" "}
            <a
              href="https://vercel.com/docs/analytics/privacy-policy"
              className="font-semibold text-blue-700 hover:text-blue-800"
              target="_blank"
              rel="noreferrer"
            >
              Web Analytics privacy documentation
            </a>
            .
          </p>

          <h2 className="pt-4 text-xl font-semibold text-navy">Postcode distance search</h2>
          <p>
            If you use the nearest-workspace tool, the postcode you enter is sent through our server to Postcodes.io to obtain approximate coordinates. We do not retain the visitor postcode on our application server or include it in analytics events. A full postcode entered on the homepage or browse form is transferred temporarily in the browser tab’s session storage and removed when the distance search opens (the handoff expires after one minute). Your comparison shortlist contains only public listing identifiers and is kept in the tab’s session storage until cleared or the session ends. The lookup provider may process request information under its own practices. Facility postcode coordinates may be cached to reduce repeat requests.
          </p>
          <p>Distance search, comparison and estimate events contain only workspace type, counts, public facility identifiers or the rate period. Map links lead to OpenStreetMap, which has its own privacy practices.</p>
          <h2 className="pt-4 text-xl font-semibold text-navy">Sponsored placements</h2>
          <p>AutoWorkspace UK may offer clearly labelled paid commercial placements. Paying for promotion does not change verification checks or the order of organic postcode-distance results. We do not currently sell visitor contact details or share commercial enquiries with unrelated operators.</p>
          <p>
            Links from a listing go to the facility&apos;s website, or open a phone or email app on your device.
            Those sites and providers have their own privacy practices.
          </p>
        </div>
      </article>
    </div>
  );
}
