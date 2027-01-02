import type { Metadata, Viewport } from "next";
import { Document } from "./Document";
import { getPortfolioContent, FALLBACK_SEO } from "@/lib/portfolio";
import "./globals.css";

/** `cover` exposes the safe-area insets that the world's controls rely on. */
export const viewport: Viewport = {
  viewportFit: "cover",
};

export async function generateMetadata(): Promise<Metadata> {
  const content = await getPortfolioContent();
  const seo = content?.seo ?? FALLBACK_SEO;
  const siteName = content
    ? `${content.profile.name} — Portfolio`
    : seo.title;

  return {
    metadataBase: new URL(seo.canonicalUrl),
    title: {
      default: seo.title,
      template: content ? `%s | ${content.profile.name}` : "%s",
    },
    description: seo.description,
    // "./" is the page being viewed. Titles and descriptions follow the page's.
    alternates: { canonical: "./" },
    openGraph: {
      url: "./",
      siteName,
      locale: "en_US",
      type: "website",
      images: [
        { url: "/opengraph-image", width: 1200, height: 630, alt: siteName },
      ],
    },
    twitter: { card: "summary_large_image" },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <Document>{children}</Document>;
}
