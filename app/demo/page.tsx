import type { Metadata } from "next";
import { PortfolioPage } from "@/components/portfolio/PortfolioPage";
import { CityStill } from "@/components/world/CityStill";
import { WorldGate } from "@/components/world/WorldGate";
import { pickCityContent } from "@/lib/world/layout";

/** Trial home for the city, kept away from `/` and out of search. */
export const metadata: Metadata = {
  title: "Barcode City demo",
  robots: { index: false, follow: false },
  alternates: { canonical: "/demo" },
};

export default function DemoPage() {
  return (
    <PortfolioPage
      world={(content) => (
        <WorldGate content={pickCityContent(content)} still={<CityStill />} />
      )}
    />
  );
}
