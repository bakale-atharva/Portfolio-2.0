import { cache } from "react";
import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import type { CaseStudy, PortfolioContent, SeoMetadata } from "@/lib/content";
import { siteUrl } from "@/lib/siteUrl";

/**
 * Server-side access to the portfolio content.
 *
 * Wrapped in React's `cache()` so the page, `generateMetadata`, the sitemap and
 * the OG image share a single Convex round trip per request instead of four.
 *
 * `fetchQuery` sets `cache: "no-store"` internally, which makes Next.js treat
 * every route that calls it as fully dynamic (server-rendered per request) —
 * there is no supported way to combine it with `revalidate`/ISR. Freshness
 * instead comes from Convex's own query caching plus `revalidatePath()` after
 * dashboard saves (Phase 3).
 *
 * A failed fetch resolves to `null` rather than throwing, so a Convex outage
 * or an unseeded database renders a setup notice instead of a 500.
 */

/** Used only before the database is seeded, or if Convex is unreachable. */
export const FALLBACK_SEO: SeoMetadata = {
  title: "Portfolio",
  description: "Personal portfolio.",
  canonicalUrl: siteUrl(),
  ogImage: "/og-image.png",
};

export const getPortfolioContent = cache(
  async (): Promise<PortfolioContent | null> => {
    try {
      const content = await fetchQuery(api.portfolio.getPublishedContent, {});
      if (!content) return null;
      const { seo } = content;
      return {
        ...content,
        seo: { ...seo, canonicalUrl: siteUrl(seo.canonicalUrl) },
      };
    } catch (error) {
      console.error(
        "[portfolio] Could not read content from Convex. " +
          "Is NEXT_PUBLIC_CONVEX_URL set and the deployment running?",
        error,
      );
      return null;
    }
  },
);

/**
 * `null` when there is no published case study, or when it can't be read. The
 * page falls back to its short form either way.
 */
export const getCaseStudy = cache(
  async (slug: string): Promise<CaseStudy | null> => {
    try {
      return await fetchQuery(api.caseStudies.getPublished, { slug });
    } catch (error) {
      console.error("[portfolio] Could not read the case study.", error);
      return null;
    }
  },
);

export const getSeo = cache(async (): Promise<SeoMetadata> => {
  const content = await getPortfolioContent();
  return content?.seo ?? FALLBACK_SEO;
});
