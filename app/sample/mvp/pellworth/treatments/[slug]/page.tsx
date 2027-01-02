import type { Metadata } from "next";
import { Link } from "@/concept-sites/pellworth/lib/nav";
import { notFound } from "next/navigation";
import { TreatmentHero } from "@/concept-sites/pellworth/components/TreatmentHero";
import {
  formatPrice,
  getTreatmentBySlug,
  TREATMENTS,
} from "@/concept-sites/pellworth/lib/treatments";

export function generateStaticParams() {
  return TREATMENTS.map((treatment) => ({
    slug: treatment.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const treatment = getTreatmentBySlug(slug);
  if (!treatment) {
    return { title: "Not found" };
  }
  return {
    title: treatment.name,
    description: treatment.line,
  };
}

export default async function TreatmentDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const treatment = getTreatmentBySlug(slug);

  if (!treatment) {
    notFound();
  }

  return (
    <div className="bg-ground text-ink pb-20">
      <TreatmentHero treatment={treatment} />

      <div className="pw-gutter mt-14 md:mt-20">
        <dl className="border-t border-[var(--hairline)] m-0">
          <div className="py-6 border-b border-[var(--hairline)] grid grid-cols-1 md:grid-cols-[220px_1fr] gap-2 md:gap-8">
            <dt className="font-medium text-ink">What happens</dt>
            <dd className="m-0 pw-prose text-ink">{treatment.happens}</dd>
          </div>
          <div className="py-6 border-b border-[var(--hairline)] grid grid-cols-1 md:grid-cols-[220px_1fr] gap-2 md:gap-8">
            <dt className="font-medium text-ink">Afterwards</dt>
            <dd className="m-0 pw-prose text-ink">{treatment.afterwards}</dd>
          </div>
          <div className="py-6 border-b border-[var(--hairline)] grid grid-cols-1 md:grid-cols-[220px_1fr] gap-2 md:gap-8">
            <dt className="font-medium text-ink">Sample price</dt>
            <dd className="m-0 pw-tabular font-medium text-ink">
              {formatPrice(treatment.priceUsd)}
            </dd>
          </div>
        </dl>

        <div className="mt-10">
          <Link href={`/book?treatment=${treatment.slug}`} className="pw-btn">
            Book this
          </Link>
        </div>

        <p className="pw-prose mt-10 mb-0 text-[15px] text-ink/80">
          This is a made-up clinic, so please don&apos;t use it as medical
          advice.
        </p>
      </div>
    </div>
  );
}
