import type { Metadata } from "next";
import { Libre_Franklin } from "next/font/google";
import "./globals.css";
import { SiteChrome } from "@/concept-sites/tallow-reed/components/SiteChrome";

const libre = Libre_Franklin({
  subsets: ["latin"],
  weight: ["400", "600", "800"],
  variable: "--font-libre",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Tallow & Reed",
    template: "%s · Tallow & Reed",
  },
  description: "Tax papers, sorted.",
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
    <html lang="en" className={libre.variable}>
      <body>
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
