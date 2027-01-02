import { Geist, Geist_Mono } from "next/font/google";
import { HashHistory } from "@/components/motion/HashHistory";
import { SiteAnalytics } from "@/components/portfolio/SiteAnalytics";
import { THEME_SCRIPT } from "@/lib/consent";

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

/** The portfolio's outer page. The concept sites have their own, so styles never mix. */
export function Document({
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
