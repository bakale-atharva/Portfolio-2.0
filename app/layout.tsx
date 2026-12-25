import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { HashHistory } from "@/components/motion/HashHistory";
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
    alternates: {
      canonical: seo.canonicalUrl,
    },
    openGraph: {
      title: seo.title,
      description: seo.description,
      url: seo.canonicalUrl,
      siteName,
      locale: "en_US",
      type: "website",
      images: [
        {
          url: seo.ogImage,
          width: 1200,
          height: 630,
          alt: seo.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,
      images: [seo.ogImage],
    },
    icons: {
      icon: "/icon.svg",
    },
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
      </body>
    </html>
  );
}
