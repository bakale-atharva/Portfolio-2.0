import type { Metadata } from "next";
import { Figtree, Gloock } from "next/font/google";
import "./globals.css";
import { SiteChrome } from "@/concept-sites/pellworth/components/SiteChrome";

const gloock = Gloock({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-gloock",
  display: "swap",
});

const figtree = Figtree({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-figtree",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Pellworth",
    template: "%s · Pellworth",
  },
  description:
    "Every treatment at Pellworth, measured in minutes in the chair and days of recovery.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${gloock.variable} ${figtree.variable}`}>
      <body>
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
