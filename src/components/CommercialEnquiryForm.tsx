import { DirectoryForm } from "@/components/forms/DirectoryForm";
import { HoneypotFields } from "@/components/forms/HoneypotFields";
import { FIELD_LIMITS } from "@/lib/directory-request";
import Link from "next/link";

export function CommercialEnquiryForm({ startedAt }: { startedAt: string }) {
  return <DirectoryForm>
    <input type="hidden" name="kind" value="commercial_enquiry" />
    <input type="hidden" name="return_to" value="/partner-enquiry" />
    <HoneypotFields startedAt={startedAt} />
    <div><label htmlFor="business" className="text-sm font-semibold">Business name</label><input id="business" name="businessName" className="field" autoComplete="organization" maxLength={FIELD_LIMITS.businessName} required /></div>
    <div><label htmlFor="website" className="text-sm font-semibold">Business website (optional)</label><input id="website" name="website" type="url" className="field" autoComplete="url" maxLength={FIELD_LIMITS.website}/></div>
    <div className="grid gap-4 sm:grid-cols-2">
      <div><label htmlFor="contact" className="text-sm font-semibold">Contact name</label><input id="contact" name="contactName" className="field" autoComplete="name" maxLength={FIELD_LIMITS.contactName} required /></div>
      <div><label htmlFor="email" className="text-sm font-semibold">Business email</label><input id="email" name="contactEmail" type="email" className="field" autoComplete="email" maxLength={FIELD_LIMITS.contactEmail} required /></div>
    </div>
    <div><label htmlFor="phone" className="text-sm font-semibold">Business phone (optional)</label><input id="phone" name="phone" type="tel" className="field" autoComplete="tel" maxLength={FIELD_LIMITS.phone}/></div>
    <div><label htmlFor="interest" className="text-sm font-semibold">What are you interested in?</label><select id="interest" name="interest" className="field" required defaultValue=""><option value="" disabled>Choose an option</option><option value="sponsored_listing">Sponsored workspace listing</option><option value="category_sponsorship">Category sponsorship</option><option value="referral_partnership">Referral partnership pilot</option><option value="other">Other commercial opportunity</option></select></div>
    <div><label htmlFor="details" className="text-sm font-semibold">Tell us about your business and goals</label><textarea id="details" name="details" className="field" rows={5} maxLength={FIELD_LIMITS.details} required placeholder="Which workspace or automotive audience are you trying to reach?" /></div>
    <label className="flex items-start gap-3 text-sm leading-6 text-slate-700"><input className="mt-1 h-4 w-4" name="contactConsent" type="checkbox" value="yes" required/><span>I agree that AutoWorkspace UK may contact me about this enquiry. See the <Link href="/privacy" className="underline text-blue-700">privacy notice</Link>.</span></label>
    <button className="btn-primary" type="submit">Request partnership details</button>
    <p className="text-sm text-slate-600">No payment or placement is agreed when you submit. We review requests and discuss suitability, pricing and terms first.</p>
  </DirectoryForm>;
}
