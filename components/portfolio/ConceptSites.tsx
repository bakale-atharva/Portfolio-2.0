import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { CONCEPT_SITES_HOST, type ConceptSite } from "@/lib/concept-sites";

interface ConceptSitesProps {
  sites: readonly ConceptSite[];
  heading?: "h2" | "h3";
}

export function ConceptSites({
  sites,
  heading: Heading = "h2",
}: ConceptSitesProps) {
  if (sites.length === 0) return null;

  return (
    <section aria-labelledby="concept-sites-heading">
      <Heading
        id="concept-sites-heading"
        className="text-[24px] leading-8 font-semibold tracking-[-0.02em]"
      >
        Try them yourself
      </Heading>
      <p className="mt-2 text-[14.5px] leading-6 text-muted-foreground">
        Four made-up businesses. Every site works, so click anything.
      </p>

      <ul className="mt-6 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2">
        {sites.map((site) => (
          <li key={site.slug}>
            <a
              href={`${CONCEPT_SITES_HOST}/${site.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${site.name}, opens in a new tab`}
              className="group block focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <div className="relative aspect-video w-full overflow-hidden border border-rule bg-background transition-colors group-hover:border-foreground group-focus-visible:border-foreground">
                <Image
                  src={`/samples/${site.slug}.webp`}
                  alt=""
                  fill
                  sizes="(min-width: 640px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>

              <div className="mt-4 flex items-center justify-between gap-3">
                <span className="text-[18px] leading-6 font-semibold tracking-[-0.01em] underline-offset-4 group-hover:underline group-focus-visible:underline">
                  {site.name}
                </span>
                <ArrowUpRight
                  className="size-4 shrink-0"
                  aria-hidden="true"
                />
              </div>

              <p className="signal-label mt-1.5">{site.kind}</p>
              <p className="mt-2 text-[14.5px] leading-6 text-muted-foreground">
                {site.line}
              </p>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
