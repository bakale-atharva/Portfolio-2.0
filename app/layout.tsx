import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { HashHistory } from "@/components/motion/HashHistory";
import { SiteAnalytics } from "@/components/portfolio/SiteAnalytics";
import { THEME_SCRIPT } from "@/lib/consent";
import { getPortfolioContent, FALLBACK_SEO } from "@/lib/portfolio";
import "./globals.css";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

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
  return (
    <html
      lang="en"
      // Smooth scrolling is for links within a page, not for changing pages.
      data-scroll-behavior="smooth"
      className={`dark ${geist.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="bg-background text-foreground min-h-full">
        {children}
        <HashHistory />
        {/* The script it loads exists only on Vercel. */}
        {process.env.VERCEL && <SiteAnalytics />}
      </body>
    </html>
  );
}
