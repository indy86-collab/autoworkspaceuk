import { ErrorRecoveryLinks } from "@/components/ErrorRecoveryLinks";
import { SiteDocument, siteMetadata } from "@/components/SiteDocument";
import type { Metadata } from "next";

export const metadata: Metadata = {
  metadataBase: siteMetadata.metadataBase,
  title: "Page not found",
  robots: { index: false, follow: false },
};

export default function GlobalNotFound() {
  return (
    <SiteDocument>
      <div className="site-wrap py-16">
        <h1 className="text-3xl font-semibold text-navy">Page not found</h1>
        <p className="mt-3 max-w-xl leading-7 text-slate-700">
          This page may have moved, or a workspace may no longer be published. Search for another verified facility by postcode, workspace type or town.
        </p>
        <ErrorRecoveryLinks />
      </div>
    </SiteDocument>
  );
}
