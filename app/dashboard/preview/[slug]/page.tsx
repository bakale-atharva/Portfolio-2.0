import type { Metadata } from "next";
import { CaseStudyPreview } from "../../_components/CaseStudyPreview";
import { OwnerGate } from "../../_components/OwnerGate";

export const metadata: Metadata = {
  title: "Private preview",
  robots: { index: false, follow: false },
};

export default async function PreviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <OwnerGate>
      <CaseStudyPreview slug={decodeURIComponent(slug)} />
    </OwnerGate>
  );
}
