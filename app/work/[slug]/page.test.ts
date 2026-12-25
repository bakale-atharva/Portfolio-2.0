import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PortfolioContent } from "@/lib/content";
import { getPortfolioContent, getSeo } from "@/lib/portfolio";
import sitemap from "../../sitemap";
import { generateMetadata } from "./page";

vi.mock("@/lib/portfolio", () => ({
  getPortfolioContent: vi.fn(),
  getCaseStudy: vi.fn(),
  getSeo: vi.fn(),
}));

const seo = {
  title: "Site",
  description: "About the site.",
  canonicalUrl: "https://example.in",
  ogImage: "/og.png",
};
const content = {
  profile: { name: "Ada" },
  seo,
  projects: [
    { slug: "atlas", title: "Atlas", summary: "word ".repeat(100) },
    { slug: "bare", title: "Bare", summary: "" },
  ],
} as unknown as PortfolioContent;

const metadata = (slug: string) =>
  generateMetadata({ params: Promise.resolve({ slug }) });

beforeEach(() => {
  vi.mocked(getPortfolioContent).mockResolvedValue(content);
  vi.mocked(getSeo).mockResolvedValue(seo);
});

describe("project page addresses", () => {
  it("answers 404 for a project that isn't published or doesn't exist", async () => {
    await expect(metadata("secret")).rejects.toMatchObject({
      digest: expect.stringContaining("404"),
    });
  });

  it("reports an outage as an error, not as a missing page", async () => {
    vi.mocked(getPortfolioContent).mockResolvedValue(null);
    await expect(metadata("atlas")).rejects.toThrow("unavailable");
  });

  it("describes each project, even one without a summary", async () => {
    const atlas = await metadata("atlas");
    expect(atlas.alternates?.canonical).toBe("/work/atlas");
    expect(atlas.description?.length).toBeLessThanOrEqual(160);
    expect((await metadata("bare")).description).toBe(seo.description);
  });

  it("lists the public pages and published projects in the sitemap", async () => {
    expect((await sitemap()).map(({ url }) => url)).toEqual([
      "https://example.in",
      "https://example.in/resume",
      "https://example.in/privacy",
      "https://example.in/terms",
      "https://example.in/work/atlas",
      "https://example.in/work/bare",
    ]);
  });
});
