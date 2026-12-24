import type { Metadata } from "next";
import { PortfolioPage } from "@/components/portfolio/PortfolioPage";
import { CityStill } from "@/components/world/CityStill";
import { WorldGate } from "@/components/world/WorldGate";
import type { PortfolioContent } from "@/lib/content";
import type { CityContent } from "@/lib/world/layout";

/** Trial home for Barcode City, kept away from `/` and out of search. */
export const metadata: Metadata = {
  title: "Barcode City demo",
  robots: { index: false, follow: false },
  alternates: { canonical: "/demo" },
};

/** Only what the city draws, so the payload stays small. */
function cityContent(content: PortfolioContent): CityContent {
  return {
    projects: content.projects.map(({ slug, title }) => ({ slug, title })),
    services: content.services.map(({ id, title }) => ({ id, title })),
    skillGroups: content.skillGroups,
  };
}

export default function DemoPage() {
  return (
    <PortfolioPage
      world={(content) => (
        <WorldGate content={cityContent(content)} still={<CityStill />} />
      )}
    />
  );
}
