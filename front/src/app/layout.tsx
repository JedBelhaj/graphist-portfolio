import type { Metadata } from "next";
import { preconnect, preload } from "react-dom";
import { BRAND, FONT_BODY } from "@/lib/brand";
import { getContent } from "@/lib/cms";
import Header from "@/components/Header";
import PageLoader from "@/components/PageLoader";
import ScrollCue from "@/components/ScrollCue";
import SiteFooter from "@/components/SiteFooter";
import "./globals.css";

/* Every face, not just the above-fold ones. fonts.css uses font-display:
   optional, so a face that misses its window falls back for the entire page
   view — preloading some but not others would mean headings in two fonts.
   All five together are 152KB and same-origin.

   crossOrigin is required even same-origin: fonts are fetched in CORS mode,
   and without it the browser downloads the file twice. */
const FONT_PRELOADS = [
  "/fonts/acumin-variable.woff2",
  "/fonts/vastago-600.woff2",
  "/fonts/vastago-700.woff2",
  "/fonts/vastago-900.woff2",
  "/fonts/supfonts-desmontilles-400.woff2",
];

export async function generateMetadata(): Promise<Metadata> {
  const { brand, seo } = await getContent();
  return {
    metadataBase: new URL(`https://${BRAND.domain}`),
    title: {
      default: seo.title,
      template: `%s | ${brand.short}`,
    },
    description: seo.description,
    applicationName: brand.name,
    openGraph: {
      type: "website",
      siteName: brand.name,
      title: seo.title,
      description: seo.description,
      url: "./",
    },
    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,
    },
    /* "./" resolves to each page's own path on the main domain, so Google
       lists that address and not the vercel.app copy of the same page. */
    alternates: { canonical: "./" },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { brand } = await getContent();

  /* react-dom's preload rather than a hand-written <link>: it emits the tag
     into <head> without fighting Next's own head management. */
  FONT_PRELOADS.forEach((href) =>
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" }),
  );

  /* Open the connections to Mux while the page is still loading, so the
     first video and the first still don't wait for them (a few hundred ms
     on a phone). Streams are fetched by hls.js in CORS mode, stills by
     plain <img>. */
  preconnect("https://stream.mux.com", { crossOrigin: "anonymous" });
  preconnect("https://image.mux.com");

  /* data-scroll-behavior lets Next switch off the CSS smooth scroll while it
     jumps to the top of a new page, so route changes don't glide up from the
     footer. In-page anchors still glide. */
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <PageLoader />
        <div className="min-h-full bg-white font-light text-[rgb(51,51,51)]" style={{ fontFamily: FONT_BODY }}>
          <Header brandName={brand.name} instagram={brand.instagram} facebook={brand.facebook} />
          <main id="top">{children}</main>
          <SiteFooter />
        </div>
        <ScrollCue />
      </body>
    </html>
  );
}
