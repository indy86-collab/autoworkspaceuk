import { SiteDocument, siteMetadata, siteViewport } from "@/components/SiteDocument";

export const metadata = siteMetadata;
export const viewport = siteViewport;

export default function DirectoryLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteDocument>
      <script
        async
        src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9868896840591922"
        crossOrigin="anonymous"
      />
      {children}
    </SiteDocument>
  );
}
