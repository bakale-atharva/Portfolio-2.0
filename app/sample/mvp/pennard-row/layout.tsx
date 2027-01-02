import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";
import { SiteChrome } from "@/concept-sites/pennard-row/components/SiteChrome";

const archivo = Archivo({
  subsets: ["latin"],
  weight: "variable",
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Pennard Row",
    template: "%s · Pennard Row",
  },
  description: "Six empty homes at Pennard Row.",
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
    <html lang="en" className={archivo.variable}>
      <body>
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
