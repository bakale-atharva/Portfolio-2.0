import type { MetadataRoute } from "next";
import { getPortfolioContent, getSeo } from "@/lib/portfolio";
import { projectPath } from "@/lib/project";

/** The content query returns published projects only, so drafts can't leak. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [seo, content] = await Promise.all([getSeo(), getPortfolioContent()]);

  return [
    { url: seo.canonicalUrl, changeFrequency: "monthly", priority: 1 },
    {
      url: new URL("/resume", seo.canonicalUrl).href,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    ...["/privacy", "/terms"].map((path) => ({
      url: new URL(path, seo.canonicalUrl).href,
      changeFrequency: "yearly" as const,
      priority: 0.2,
    })),
    ...(content?.projects ?? []).map(({ slug }) => ({
      url: new URL(projectPath(slug), seo.canonicalUrl).href,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
