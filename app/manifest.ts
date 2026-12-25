import type { MetadataRoute } from "next";
import { getPortfolioContent, FALLBACK_SEO } from "@/lib/portfolio";

/** The name and icons a phone uses when someone saves the site to it. */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const content = await getPortfolioContent();
  return {
    name: content ? `${content.profile.name} — Portfolio` : FALLBACK_SEO.title,
    short_name: content?.profile.name ?? FALLBACK_SEO.title,
    description: content?.seo.description ?? FALLBACK_SEO.description,
    start_url: "/",
    display: "browser",
    background_color: "#000000",
    theme_color: "#000000",
    icons: [192, 512].map((size) => ({
      src: `/icon-${size}.png`,
      sizes: `${size}x${size}`,
      type: "image/png",
    })),
  };
}
